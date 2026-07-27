import { Product, MongoPipelineStage, AggregationResult } from '../types';

/**
 * Helper to get a nested field value from a document using dot notation
 * or MongoDB expression string starting with '$' (e.g. "$category", "$price")
 */
export function getFieldValue(doc: Record<string, any>, pathOrExpr: any): any {
  if (typeof pathOrExpr !== 'string') return pathOrExpr;

  let path = pathOrExpr;
  if (path.startsWith('$')) {
    path = path.slice(1);
  }

  const parts = path.split('.');
  let curr: any = doc;
  for (const part of parts) {
    if (curr === null || curr === undefined) return undefined;
    curr = curr[part];
  }
  return curr;
}

/**
 * Evaluates a single match condition against a document
 */
export function evaluateMatchCondition(doc: Record<string, any>, field: string, spec: any): boolean {
  if (field === '$and' && Array.isArray(spec)) {
    return spec.every((subSpec: Record<string, any>) =>
      Object.entries(subSpec).every(([k, v]) => evaluateMatchCondition(doc, k, v))
    );
  }

  if (field === '$or' && Array.isArray(spec)) {
    return spec.some((subSpec: Record<string, any>) =>
      Object.entries(subSpec).every(([k, v]) => evaluateMatchCondition(doc, k, v))
    );
  }

  const value = getFieldValue(doc, field);

  // Direct equality if spec is primitive or array
  if (spec === null || typeof spec !== 'object' || Array.isArray(spec)) {
    return value === spec;
  }

  // Operator object e.g. { $gte: 10, $lte: 50, $regex: "foo", $options: "i" }
  let isMatch = true;

  for (const [op, opVal] of Object.entries(spec)) {
    switch (op) {
      case '$eq':
        isMatch = isMatch && value === opVal;
        break;
      case '$ne':
        isMatch = isMatch && value !== opVal;
        break;
      case '$gt':
        isMatch = isMatch && typeof value === 'number' && value > (opVal as number);
        break;
      case '$gte':
        isMatch = isMatch && typeof value === 'number' && value >= (opVal as number);
        break;
      case '$lt':
        isMatch = isMatch && typeof value === 'number' && value < (opVal as number);
        break;
      case '$lte':
        isMatch = isMatch && typeof value === 'number' && value <= (opVal as number);
        break;
      case '$in':
        if (Array.isArray(opVal)) {
          if (Array.isArray(value)) {
            isMatch = isMatch && value.some((v) => opVal.includes(v));
          } else {
            isMatch = isMatch && opVal.includes(value);
          }
        }
        break;
      case '$nin':
        if (Array.isArray(opVal)) {
          isMatch = isMatch && !opVal.includes(value);
        }
        break;
      case '$regex': {
        const options = (spec as any).$options || 'i';
        try {
          const re = new RegExp(String(opVal), options);
          isMatch = isMatch && typeof value === 'string' && re.test(value);
        } catch {
          isMatch = false;
        }
        break;
      }
      case '$options':
        // Handled in $regex
        break;
      case '$exists':
        isMatch = isMatch && (opVal ? value !== undefined : value === undefined);
        break;
      default:
        break;
    }
  }

  return isMatch;
}

/**
 * Executes a MongoDB Aggregation Pipeline on an array of documents
 */
export function executeAggregationPipeline(
  initialDocs: Product[] | Record<string, any>[],
  pipeline: MongoPipelineStage[]
): AggregationResult {
  const startTime = performance.now();
  let currentDocs: Record<string, any>[] = JSON.parse(JSON.stringify(initialDocs));

  const stagesExecuted: Array<{
    stageIndex: number;
    stageType: string;
    stageSpec: unknown;
    outputCount: number;
  }> = [];

  for (let i = 0; i < pipeline.length; i++) {
    const stage = pipeline[i];
    const [stageType, stageSpec] = Object.entries(stage)[0] || [];

    if (!stageType) continue;

    switch (stageType) {
      case '$match': {
        const matchSpec = stageSpec as Record<string, any>;
        currentDocs = currentDocs.filter((doc) =>
          Object.entries(matchSpec).every(([field, spec]) =>
            evaluateMatchCondition(doc, field, spec)
          )
        );
        break;
      }

      case '$group': {
        const groupSpec = stageSpec as Record<string, any>;
        const groupById = groupSpec._id;

        const groups = new Map<string, { idValue: any; docs: Record<string, any>[] }>();

        for (const doc of currentDocs) {
          let groupIdValue: any = null;
          if (groupById === null || groupById === undefined) {
            groupIdValue = null;
          } else if (typeof groupById === 'string' && groupById.startsWith('$')) {
            groupIdValue = getFieldValue(doc, groupById);
          } else if (typeof groupById === 'object') {
            groupIdValue = {};
            for (const [k, v] of Object.entries(groupById)) {
              groupIdValue[k] = getFieldValue(doc, v);
            }
          } else {
            groupIdValue = groupById;
          }

          const groupKey = JSON.stringify(groupIdValue);
          if (!groups.has(groupKey)) {
            groups.set(groupKey, { idValue: groupIdValue, docs: [] });
          }
          groups.get(groupKey)!.docs.push(doc);
        }

        const aggregatedDocs: Record<string, any>[] = [];

        for (const { idValue, docs } of groups.values()) {
          const groupResult: Record<string, any> = { _id: idValue };

          for (const [accumulatorField, accSpec] of Object.entries(groupSpec)) {
            if (accumulatorField === '_id') continue;

            if (typeof accSpec === 'object' && accSpec !== null) {
              const [op, fieldExpr] = Object.entries(accSpec)[0] || [];

              if (op === '$sum') {
                if (typeof fieldExpr === 'number') {
                  groupResult[accumulatorField] = docs.length * fieldExpr;
                } else {
                  groupResult[accumulatorField] = docs.reduce((sum, d) => {
                    const val = Number(getFieldValue(d, fieldExpr)) || 0;
                    return sum + val;
                  }, 0);
                }
              } else if (op === '$avg') {
                const values = docs
                  .map((d) => Number(getFieldValue(d, fieldExpr)))
                  .filter((v) => !isNaN(v));
                groupResult[accumulatorField] =
                  values.length > 0
                    ? Number((values.reduce((a, b) => a + b, 0) / values.length).toFixed(2))
                    : 0;
              } else if (op === '$min') {
                const values = docs
                  .map((d) => Number(getFieldValue(d, fieldExpr)))
                  .filter((v) => !isNaN(v));
                groupResult[accumulatorField] = values.length > 0 ? Math.min(...values) : 0;
              } else if (op === '$max') {
                const values = docs
                  .map((d) => Number(getFieldValue(d, fieldExpr)))
                  .filter((v) => !isNaN(v));
                groupResult[accumulatorField] = values.length > 0 ? Math.max(...values) : 0;
              } else if (op === '$count') {
                groupResult[accumulatorField] = docs.length;
              } else if (op === '$push') {
                groupResult[accumulatorField] = docs.map((d) => getFieldValue(d, fieldExpr));
              }
            }
          }

          aggregatedDocs.push(groupResult);
        }

        currentDocs = aggregatedDocs;
        break;
      }

      case '$sort': {
        const sortSpec = stageSpec as Record<string, number>;
        const sortEntries = Object.entries(sortSpec);

        currentDocs.sort((a, b) => {
          for (const [field, order] of sortEntries) {
            const valA = getFieldValue(a, field);
            const valB = getFieldValue(b, field);

            if (valA < valB) return order === 1 ? -1 : 1;
            if (valA > valB) return order === 1 ? 1 : -1;
          }
          return 0;
        });
        break;
      }

      case '$project': {
        const projSpec = stageSpec as Record<string, any>;
        currentDocs = currentDocs.map((doc) => {
          const newDoc: Record<string, any> = {};
          for (const [field, spec] of Object.entries(projSpec)) {
            if (spec === 1 || spec === true) {
              newDoc[field] = getFieldValue(doc, field);
            } else if (typeof spec === 'string' && spec.startsWith('$')) {
              newDoc[field] = getFieldValue(doc, spec);
            } else if (typeof spec === 'object' && spec !== null) {
              // Expression evaluation e.g. { $multiply: ["$price", "$stock"] }
              if ('$multiply' in spec && Array.isArray(spec.$multiply)) {
                const vals = spec.$multiply.map((item: any) =>
                  typeof item === 'number' ? item : Number(getFieldValue(doc, item)) || 0
                );
                newDoc[field] = vals.reduce((a: number, b: number) => a * b, 1);
              } else if ('$concat' in spec && Array.isArray(spec.$concat)) {
                newDoc[field] = spec.$concat
                  .map((item: any) =>
                    typeof item === 'string' && item.startsWith('$')
                      ? getFieldValue(doc, item)
                      : item
                  )
                  .join('');
              }
            } else if (spec !== 0 && spec !== false) {
              newDoc[field] = spec;
            }
          }
          return newDoc;
        });
        break;
      }

      case '$addFields': {
        const addSpec = stageSpec as Record<string, any>;
        currentDocs = currentDocs.map((doc) => {
          const newDoc = { ...doc };
          for (const [field, spec] of Object.entries(addSpec)) {
            if (typeof spec === 'string' && spec.startsWith('$')) {
              newDoc[field] = getFieldValue(doc, spec);
            } else if (typeof spec === 'object' && spec !== null && '$multiply' in spec) {
              const vals = spec.$multiply.map((item: any) =>
                typeof item === 'number' ? item : Number(getFieldValue(doc, item)) || 0
              );
              newDoc[field] = vals.reduce((a: number, b: number) => a * b, 1);
            } else {
              newDoc[field] = spec;
            }
          }
          return newDoc;
        });
        break;
      }

      case '$skip': {
        const skipCount = Number(stageSpec) || 0;
        currentDocs = currentDocs.slice(skipCount);
        break;
      }

      case '$limit': {
        const limitCount = Number(stageSpec) || 0;
        currentDocs = currentDocs.slice(0, limitCount);
        break;
      }

      case '$unwind': {
        const path =
          typeof stageSpec === 'string'
            ? stageSpec
            : (stageSpec as any)?.path || '';
        const unwoundDocs: Record<string, any>[] = [];

        for (const doc of currentDocs) {
          const val = getFieldValue(doc, path);
          if (Array.isArray(val)) {
            for (const item of val) {
              const newDoc = JSON.parse(JSON.stringify(doc));
              const fieldName = path.startsWith('$') ? path.slice(1) : path;
              newDoc[fieldName] = item;
              unwoundDocs.push(newDoc);
            }
          } else if (val !== undefined && val !== null) {
            unwoundDocs.push(doc);
          }
        }
        currentDocs = unwoundDocs;
        break;
      }

      case '$bucket': {
        const bucketSpec = stageSpec as {
          groupBy: string;
          boundaries: number[];
          default?: string;
          output?: Record<string, any>;
        };

        const { groupBy, boundaries, default: defaultBucket, output } = bucketSpec;
        const bucketMap = new Map<string, Record<string, any>[]>();

        for (const doc of currentDocs) {
          const val = Number(getFieldValue(doc, groupBy));
          let matchedBucketLabel = defaultBucket || 'Other';

          for (let b = 0; b < boundaries.length - 1; b++) {
            if (val >= boundaries[b] && val < boundaries[b + 1]) {
              matchedBucketLabel = `$${boundaries[b]} - $${boundaries[b + 1]}`;
              break;
            }
          }

          if (!bucketMap.has(matchedBucketLabel)) {
            bucketMap.set(matchedBucketLabel, []);
          }
          bucketMap.get(matchedBucketLabel)!.push(doc);
        }

        const bucketDocs: Record<string, any>[] = [];
        for (const [bLabel, bDocs] of bucketMap.entries()) {
          const resDoc: Record<string, any> = { _id: bLabel, count: bDocs.length };
          if (output) {
            for (const [fName, fSpec] of Object.entries(output)) {
              if (typeof fSpec === 'object' && fSpec !== null && '$sum' in fSpec) {
                resDoc[fName] = bDocs.length;
              }
            }
          }
          bucketDocs.push(resDoc);
        }
        currentDocs = bucketDocs;
        break;
      }

      case '$count': {
        const fieldName = String(stageSpec || 'count');
        currentDocs = [{ [fieldName]: currentDocs.length }];
        break;
      }

      case '$facet': {
        const facetSpec = stageSpec as Record<string, MongoPipelineStage[]>;
        const facetResults: Record<string, any> = {};

        for (const [subName, subPipeline] of Object.entries(facetSpec)) {
          const subRes = executeAggregationPipeline(currentDocs, subPipeline);
          facetResults[subName] = subRes.results;
        }

        currentDocs = [facetResults];
        break;
      }

      default:
        break;
    }

    stagesExecuted.push({
      stageIndex: i,
      stageType,
      stageSpec,
      outputCount: currentDocs.length
    });
  }

  const endTime = performance.now();

  return {
    pipeline,
    results: currentDocs,
    resultCount: currentDocs.length,
    executionTimeMs: Number((endTime - startTime).toFixed(2)),
    stagesExecuted
  };
}

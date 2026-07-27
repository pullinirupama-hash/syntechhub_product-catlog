import React, { useState, useEffect } from 'react';
import {
  Database,
  Play,
  RotateCcw,
  Sparkles,
  BarChart3,
  Table as TableIcon,
  Code,
  CheckCircle2,
  AlertCircle,
  Clock,
  Layers,
  HelpCircle
} from 'lucide-react';
import { AGGREGATION_PRESETS } from '../data/aggregationPresets';
import { AggregationResult, MongoPipelineStage } from '../types';
import { catalogApi } from '../lib/apiClient';

export const AggregationLab: React.FC = () => {
  const [selectedPresetId, setSelectedPresetId] = useState<string>(AGGREGATION_PRESETS[0].id);
  const [pipelineJson, setPipelineJson] = useState<string>(
    JSON.stringify(AGGREGATION_PRESETS[0].pipeline, null, 2)
  );

  const [executing, setExecuting] = useState(false);
  const [aggregationResult, setAggregationResult] = useState<AggregationResult | null>(null);
  const [jsonError, setJsonError] = useState<string | null>(null);
  const [activeViewTab, setActiveViewTab] = useState<'chart' | 'table' | 'json'>('chart');

  // Load Preset
  const handleSelectPreset = (presetId: string) => {
    const found = AGGREGATION_PRESETS.find((p) => p.id === presetId);
    if (found) {
      setSelectedPresetId(presetId);
      setPipelineJson(JSON.stringify(found.pipeline, null, 2));
      setJsonError(null);
      runPipeline(found.pipeline);
    }
  };

  const runPipeline = async (pipelineToRun: MongoPipelineStage[]) => {
    setExecuting(true);
    setJsonError(null);

    const res = await catalogApi.runAggregation(pipelineToRun);
    setExecuting(false);

    if (res.success && res.data) {
      setAggregationResult(res.data);
    } else {
      setJsonError(res.error || 'Failed to execute aggregation pipeline.');
    }
  };

  const handleExecute = () => {
    try {
      const parsed = JSON.parse(pipelineJson);
      if (!Array.isArray(parsed)) {
        setJsonError('Aggregation pipeline must be a JSON array of stage objects e.g. [{ "$match": ... }, { "$group": ... }]');
        return;
      }
      runPipeline(parsed);
    } catch (err: any) {
      setJsonError(`JSON Syntax Error: ${err.message}`);
    }
  };

  const handleFormatJson = () => {
    try {
      const parsed = JSON.parse(pipelineJson);
      setPipelineJson(JSON.stringify(parsed, null, 2));
      setJsonError(null);
    } catch (err: any) {
      setJsonError(`Cannot format invalid JSON: ${err.message}`);
    }
  };

  useEffect(() => {
    runPipeline(AGGREGATION_PRESETS[0].pipeline);
  }, []);

  const activePreset = AGGREGATION_PRESETS.find((p) => p.id === selectedPresetId);

  return (
    <div className="space-y-6 pb-12">
      
      {/* Intro Header Card */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-lg">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center space-x-2">
              <Database className="w-5 h-5 text-indigo-400" />
              <h2 className="text-lg font-bold text-white">MongoDB Aggregation Pipeline Explorer</h2>
            </div>
            <p className="text-xs text-slate-400 max-w-2xl">
              Construct, test, and execute server-side MongoDB aggregation stages ($match, $group, $sort, $project, $bucket, $facet, $unwind) on your product catalog.
            </p>
          </div>

          <div className="flex items-center space-x-2">
            <button
              onClick={handleFormatJson}
              className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl text-xs font-medium border border-slate-700 transition"
            >
              Format JSON
            </button>
            <button
              onClick={handleExecute}
              disabled={executing}
              className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-medium shadow-lg flex items-center space-x-2 transition disabled:opacity-50"
            >
              <Play className="w-3.5 h-3.5 fill-white" />
              <span>{executing ? 'Executing Pipeline...' : 'Run Pipeline'}</span>
            </button>
          </div>
        </div>

        {/* Preset Chips */}
        <div className="mt-5 pt-4 border-t border-slate-800">
          <p className="text-[11px] font-medium text-slate-400 uppercase tracking-wider mb-2 flex items-center gap-1">
            <Sparkles className="w-3 h-3 text-indigo-400" /> Preset Aggregation Workflows:
          </p>
          <div className="flex overflow-x-auto space-x-2 pb-1 scrollbar-none">
            {AGGREGATION_PRESETS.map((preset) => (
              <button
                key={preset.id}
                onClick={() => handleSelectPreset(preset.id)}
                className={`px-3 py-1.5 rounded-xl text-xs font-medium transition whitespace-nowrap border ${
                  selectedPresetId === preset.id
                    ? 'bg-indigo-600/30 border-indigo-500 text-indigo-300'
                    : 'bg-slate-800/80 border-slate-700/60 text-slate-400 hover:text-white'
                }`}
              >
                {preset.title}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Editor & Pipeline Stage Breakdown split view */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        
        {/* Left: JSON Pipeline Code Editor */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-lg space-y-3 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="text-xs font-semibold text-slate-200 flex items-center space-x-1.5">
                <Code className="w-4 h-4 text-indigo-400" />
                <span>MongoDB Pipeline Definition (JSON Array)</span>
              </label>
              <span className="text-[10px] text-slate-400 font-mono">
                {activePreset?.category || 'Custom Query'}
              </span>
            </div>

            {activePreset && (
              <p className="text-xs text-indigo-300/80 bg-indigo-500/10 border border-indigo-500/20 p-2.5 rounded-xl mb-3">
                {activePreset.description}
              </p>
            )}

            <textarea
              rows={14}
              value={pipelineJson}
              onChange={(e) => {
                setPipelineJson(e.target.value);
                setJsonError(null);
              }}
              className="w-full bg-slate-950 font-mono text-xs text-emerald-400 p-4 rounded-xl border border-slate-800 focus:outline-hidden focus:ring-2 focus:ring-indigo-500 leading-relaxed"
              spellCheck={false}
            />

            {jsonError && (
              <div className="mt-3 p-3 bg-red-500/10 border border-red-500/30 rounded-xl text-red-400 text-xs flex items-start space-x-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <p className="font-mono">{jsonError}</p>
              </div>
            )}
          </div>

          <div className="text-[11px] text-slate-400 flex items-center justify-between pt-2 border-t border-slate-800">
            <span className="flex items-center gap-1">
              <HelpCircle className="w-3 h-3 text-slate-500" />
              Supports $match, $group, $sort, $project, $bucket, $facet, $unwind
            </span>
            <button
              onClick={() => {
                if (activePreset) setPipelineJson(JSON.stringify(activePreset.pipeline, null, 2));
              }}
              className="text-indigo-400 hover:underline flex items-center gap-1"
            >
              <RotateCcw className="w-3 h-3" /> Revert
            </button>
          </div>
        </div>

        {/* Right: Stage Execution Breakdown */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-lg space-y-4">
          <div className="flex items-center justify-between border-b border-slate-800 pb-3">
            <h3 className="text-xs font-semibold text-slate-200 flex items-center space-x-1.5">
              <Layers className="w-4 h-4 text-indigo-400" />
              <span>Pipeline Stage Execution Tree</span>
            </h3>
            {aggregationResult && (
              <span className="text-[11px] text-emerald-400 font-mono flex items-center gap-1 bg-emerald-500/10 px-2 py-0.5 rounded-full border border-emerald-500/20">
                <Clock className="w-3 h-3" />
                {aggregationResult.executionTimeMs} ms
              </span>
            )}
          </div>

          {aggregationResult ? (
            <div className="space-y-3">
              {aggregationResult.stagesExecuted.map((stage, idx) => (
                <div
                  key={idx}
                  className="bg-slate-950/80 border border-slate-800 rounded-xl p-3 text-xs space-y-2"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono font-bold text-indigo-400 bg-indigo-500/10 px-2 py-0.5 rounded-md border border-indigo-500/20">
                      Stage {stage.stageIndex}: {stage.stageType}
                    </span>
                    <span className="text-slate-400 text-[11px]">
                      Output documents: <strong className="text-white">{stage.outputCount}</strong>
                    </span>
                  </div>

                  <pre className="text-[10px] font-mono text-slate-300 bg-slate-900 p-2 rounded-lg border border-slate-800/80 overflow-x-auto">
                    {JSON.stringify(stage.stageSpec, null, 2)}
                  </pre>
                </div>
              ))}

              <div className="p-3 bg-emerald-500/10 border border-emerald-500/20 rounded-xl text-xs text-emerald-300 flex items-center justify-between">
                <span className="flex items-center space-x-1.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                  <span>Aggregation Pipeline Completed Successfully</span>
                </span>
                <span className="font-bold font-mono">
                  {aggregationResult.resultCount} document(s) returned
                </span>
              </div>
            </div>
          ) : (
            <div className="py-12 text-center text-slate-500 text-xs">
              Click "Run Pipeline" to execute aggregation.
            </div>
          )}
        </div>
      </div>

      {/* Aggregation Results Panel */}
      {aggregationResult && (
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-lg space-y-4">
          
          {/* Output View Tabs */}
          <div className="flex items-center justify-between border-b border-slate-800 pb-3">
            <div className="flex items-center space-x-2">
              <h3 className="text-sm font-bold text-white">Pipeline Output Results</h3>
              <span className="text-xs text-slate-400">
                ({aggregationResult.resultCount} items)
              </span>
            </div>

            <div className="flex items-center space-x-1 bg-slate-800 p-1 rounded-xl border border-slate-700/80 text-xs">
              <button
                onClick={() => setActiveViewTab('chart')}
                className={`px-3 py-1 rounded-lg font-medium transition flex items-center space-x-1.5 ${
                  activeViewTab === 'chart'
                    ? 'bg-indigo-600 text-white shadow-xs'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <BarChart3 className="w-3.5 h-3.5" />
                <span>Visual Chart</span>
              </button>

              <button
                onClick={() => setActiveViewTab('table')}
                className={`px-3 py-1 rounded-lg font-medium transition flex items-center space-x-1.5 ${
                  activeViewTab === 'table'
                    ? 'bg-indigo-600 text-white shadow-xs'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <TableIcon className="w-3.5 h-3.5" />
                <span>Tabular View</span>
              </button>

              <button
                onClick={() => setActiveViewTab('json')}
                className={`px-3 py-1 rounded-lg font-medium transition flex items-center space-x-1.5 ${
                  activeViewTab === 'json'
                    ? 'bg-indigo-600 text-white shadow-xs'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <Code className="w-3.5 h-3.5" />
                <span>Raw JSON</span>
              </button>
            </div>
          </div>

          {/* TAB 1: VISUAL CHART VIEW */}
          {activeViewTab === 'chart' && (
            <div className="space-y-4 pt-2">
              {aggregationResult.results.length === 0 ? (
                <p className="text-xs text-slate-400 text-center py-8">
                  No documents produced by pipeline to render in chart.
                </p>
              ) : (
                <div className="space-y-3">
                  <p className="text-xs text-slate-400">
                    Calculated Bar Metrics generated from aggregation pipeline results:
                  </p>
                  
                  <div className="space-y-3 max-w-3xl">
                    {aggregationResult.results.map((item: any, idx) => {
                      const label =
                        item.category || item._id || item.name || item.sku || `Item ${idx + 1}`;
                      const numericVal =
                        item.totalStock ||
                        item.totalProducts ||
                        item.count ||
                        item.price ||
                        item.rating ||
                        1;

                      // Calculate percentage bar width
                      const maxVal = Math.max(
                        ...aggregationResult.results.map(
                          (r: any) =>
                            r.totalStock ||
                            r.totalProducts ||
                            r.count ||
                            r.price ||
                            r.rating ||
                            1
                        )
                      );
                      const barWidthPercent = Math.min(
                        100,
                        Math.max(8, Math.round((numericVal / (maxVal || 1)) * 100))
                      );

                      return (
                        <div key={idx} className="space-y-1 text-xs">
                          <div className="flex justify-between text-slate-300 font-medium">
                            <span>{String(label)}</span>
                            <span className="font-mono text-indigo-400">
                              {typeof numericVal === 'number' ? numericVal.toLocaleString() : numericVal}
                            </span>
                          </div>
                          <div className="h-3 w-full bg-slate-800 rounded-full overflow-hidden">
                            <div
                              className="h-full bg-gradient-to-r from-indigo-500 to-blue-400 rounded-full transition-all duration-500"
                              style={{ width: `${barWidthPercent}%` }}
                            ></div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* TAB 2: TABULAR VIEW */}
          {activeViewTab === 'table' && (
            <div className="overflow-x-auto">
              {aggregationResult.results.length === 0 ? (
                <p className="text-xs text-slate-400 text-center py-8">No results to display.</p>
              ) : (
                <table className="w-full text-left text-xs text-slate-300 border border-slate-800 rounded-xl overflow-hidden">
                  <thead className="bg-slate-950 text-slate-400 uppercase text-[10px] tracking-wider">
                    <tr>
                      {Object.keys(aggregationResult.results[0] || {}).map((k) => (
                        <th key={k} className="p-3 border-b border-slate-800 font-mono">
                          {k}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/80 bg-slate-900">
                    {aggregationResult.results.map((row: any, rIdx) => (
                      <tr key={rIdx} className="hover:bg-slate-800/50 font-mono text-[11px]">
                        {Object.keys(row).map((k) => (
                          <td key={k} className="p-3">
                            {typeof row[k] === 'object'
                              ? JSON.stringify(row[k])
                              : String(row[k])}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          )}

          {/* TAB 3: RAW JSON VIEW */}
          {activeViewTab === 'json' && (
            <pre className="bg-slate-950 p-4 rounded-xl text-xs font-mono text-emerald-400 border border-slate-800 overflow-x-auto max-h-96">
              {JSON.stringify(aggregationResult.results, null, 2)}
            </pre>
          )}
        </div>
      )}
    </div>
  );
};

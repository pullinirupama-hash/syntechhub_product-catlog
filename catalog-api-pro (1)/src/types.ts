export type ProductCategory =
  | 'Electronics'
  | 'Audio & Wearables'
  | 'Home & Smart Living'
  | 'Fitness & Outdoor'
  | 'Office Essentials'
  | 'Accessories';

export interface ProductAttribute {
  key: string;
  value: string;
}

export interface Product {
  id: string;
  sku: string;
  name: string;
  description: string;
  category: ProductCategory;
  price: number;
  originalPrice?: number;
  stock: number;
  rating: number;
  reviewCount: number;
  tags: string[];
  imageUrl: string;
  isFeatured: boolean;
  attributes: ProductAttribute[];
  createdAt: string;
  updatedAt: string;
}

export interface PaginationMeta {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPrevPage: boolean;
}

export interface ApiResponse<T> {
  success: boolean;
  message?: string;
  data: T;
  pagination?: PaginationMeta;
  error?: string;
  validationErrors?: Array<{ path: string; message: string }>;
  executionTimeMs?: number;
  filtersApplied?: Record<string, unknown>;
}

export interface ProductQueryParams {
  search?: string;
  category?: string;
  minPrice?: number;
  maxPrice?: number;
  inStockOnly?: boolean;
  isFeatured?: boolean;
  sortBy?: 'price' | 'name' | 'rating' | 'stock' | 'createdAt';
  sortOrder?: 'asc' | 'desc';
  page?: number;
  limit?: number;
}

export interface CreateProductInput {
  sku?: string;
  name: string;
  description: string;
  category: ProductCategory;
  price: number;
  originalPrice?: number;
  stock: number;
  tags?: string[];
  imageUrl?: string;
  isFeatured?: boolean;
  attributes?: ProductAttribute[];
}

export interface UserRole {
  role: 'admin' | 'editor' | 'viewer';
  name: string;
  token: string;
}

export interface ApiLog {
  id: string;
  timestamp: string;
  method: string;
  path: string;
  statusCode: number;
  responseTimeMs: number;
  ip: string;
  role: string;
  queryParams?: Record<string, unknown>;
  errorMessage?: string;
}

export type MongoStageType =
  | '$match'
  | '$group'
  | '$sort'
  | '$project'
  | '$skip'
  | '$limit'
  | '$unwind'
  | '$bucket'
  | '$facet'
  | '$addFields'
  | '$count';

export interface MongoPipelineStage {
  [stageName: string]: Record<string, unknown> | unknown;
}

export interface AggregationResult {
  pipeline: MongoPipelineStage[];
  results: unknown[];
  resultCount: number;
  executionTimeMs: number;
  stagesExecuted: Array<{
    stageIndex: number;
    stageType: string;
    stageSpec: unknown;
    outputCount: number;
  }>;
}

export interface AggregationPreset {
  id: string;
  title: string;
  description: string;
  category: string;
  pipeline: MongoPipelineStage[];
}

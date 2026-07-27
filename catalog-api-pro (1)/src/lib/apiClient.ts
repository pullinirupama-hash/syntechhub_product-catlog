import {
  Product,
  ApiResponse,
  ProductQueryParams,
  CreateProductInput,
  MongoPipelineStage,
  AggregationResult,
  UserRole,
  ApiLog
} from '../types';

let currentAuthToken = 'token_admin_secret_key'; // Default to admin for smooth management demo

export function setAuthToken(token: string) {
  currentAuthToken = token;
}

export function getAuthToken(): string {
  return currentAuthToken;
}

async function request<T>(
  url: string,
  options: RequestInit = {}
): Promise<ApiResponse<T>> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string> || {})
  };

  if (currentAuthToken) {
    headers['Authorization'] = `Bearer ${currentAuthToken}`;
  }

  try {
    const res = await fetch(url, { ...options, headers });
    const json = await res.json();
    return json;
  } catch (err: any) {
    return {
      success: false,
      error: err.message || 'Network error occurred while contacting API',
      data: null as unknown as T
    };
  }
}

export const catalogApi = {
  // Authentication
  login: async (role: 'admin' | 'editor' | 'viewer'): Promise<ApiResponse<UserRole>> => {
    const res = await request<UserRole>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ role })
    });
    if (res.success && res.data?.token) {
      setAuthToken(res.data.token);
    }
    return res;
  },

  // Products CRUD & Search
  getProducts: async (params: ProductQueryParams = {}): Promise<ApiResponse<Product[]>> => {
    const query = new URLSearchParams();
    if (params.search) query.set('search', params.search);
    if (params.category) query.set('category', params.category);
    if (params.minPrice !== undefined) query.set('minPrice', String(params.minPrice));
    if (params.maxPrice !== undefined) query.set('maxPrice', String(params.maxPrice));
    if (params.inStockOnly) query.set('inStockOnly', 'true');
    if (params.isFeatured) query.set('isFeatured', 'true');
    if (params.sortBy) query.set('sortBy', params.sortBy);
    if (params.sortOrder) query.set('sortOrder', params.sortOrder);
    if (params.page) query.set('page', String(params.page));
    if (params.limit) query.set('limit', String(params.limit));

    const url = `/api/products?${query.toString()}`;
    return request<Product[]>(url);
  },

  getProductById: async (id: string): Promise<ApiResponse<Product>> => {
    return request<Product>(`/api/products/${id}`);
  },

  createProduct: async (input: CreateProductInput): Promise<ApiResponse<Product>> => {
    return request<Product>('/api/products', {
      method: 'POST',
      body: JSON.stringify(input)
    });
  },

  updateProduct: async (
    id: string,
    input: Partial<CreateProductInput>
  ): Promise<ApiResponse<Product>> => {
    return request<Product>(`/api/products/${id}`, {
      method: 'PUT',
      body: JSON.stringify(input)
    });
  },

  deleteProduct: async (id: string): Promise<ApiResponse<{ id: string }>> => {
    return request<{ id: string }>(`/api/products/${id}`, {
      method: 'DELETE'
    });
  },

  // MongoDB Aggregation
  runAggregation: async (
    pipeline: MongoPipelineStage[]
  ): Promise<ApiResponse<AggregationResult>> => {
    return request<AggregationResult>('/api/products/aggregate', {
      method: 'POST',
      body: JSON.stringify({ pipeline })
    });
  },

  // Categories Breakdown
  getCategories: async (): Promise<
    ApiResponse<
      Array<{ category: string; count: number; totalStock: number; avgPrice: number }>
    >
  > => {
    return request('/api/categories');
  },

  // Store Summary Stats
  getStats: async (): Promise<
    ApiResponse<{
      totalProducts: number;
      totalStock: number;
      avgPrice: number;
      totalInventoryValue: number;
      outOfStockCount: number;
      lowStockCount: number;
      topRatedCount: number;
    }>
  > => {
    return request('/api/stats/summary');
  },

  // API Request Logs
  getLogs: async (): Promise<ApiResponse<ApiLog[]>> => {
    return request<ApiLog[]>('/api/logs');
  }
};

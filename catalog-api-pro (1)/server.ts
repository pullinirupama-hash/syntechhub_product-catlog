import express, { Request, Response, NextFunction } from 'express';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import { z } from 'zod';
import { SEED_PRODUCTS } from './src/data/seedProducts';
import { Product, ProductCategory, CreateProductInput, ApiLog, UserRole } from './src/types';
import { executeAggregationPipeline } from './src/lib/mongoAggregation';

const app = express();
const PORT = 3000;

// In-Memory Database initialized with seed data
let productsStore: Product[] = [...SEED_PRODUCTS];
const apiLogs: ApiLog[] = [];

// Parse JSON bodies
app.use(express.json({ limit: '1mb' }));

// Request Logger & Security Headers Middleware
app.use((req: Request, res: Response, next: NextFunction) => {
  const startTime = performance.now();

  // Set Security & Rate Limit Headers
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'SAMEORIGIN');
  res.setHeader('X-XSS-Protection', '1; mode=block');
  res.setHeader('X-RateLimit-Limit', '100');
  res.setHeader('X-RateLimit-Remaining', '98');

  // Capture response finish
  res.on('finish', () => {
    const duration = Number((performance.now() - startTime).toFixed(2));
    const authHeader = req.headers.authorization || '';
    let role = 'Unauthenticated';

    if (authHeader.includes('admin-jwt')) role = 'Admin';
    else if (authHeader.includes('editor-jwt')) role = 'Editor';
    else if (authHeader.includes('viewer-jwt')) role = 'Viewer';

    const logItem: ApiLog = {
      id: `log_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`,
      timestamp: new Date().toISOString(),
      method: req.method,
      path: req.path,
      statusCode: res.statusCode,
      responseTimeMs: duration,
      ip: req.ip || '127.0.0.1',
      role,
      queryParams: Object.keys(req.query).length > 0 ? (req.query as Record<string, unknown>) : undefined
    };

    apiLogs.unshift(logItem);
    if (apiLogs.length > 100) apiLogs.pop(); // Keep last 100 logs
  });

  next();
});

// Zod Validation Schemas
const ProductCategoryEnum = z.enum([
  'Electronics',
  'Audio & Wearables',
  'Home & Smart Living',
  'Fitness & Outdoor',
  'Office Essentials',
  'Accessories'
]);

const QueryParamsSchema = z.object({
  search: z.string().max(100, 'Search query too long').optional(),
  category: z.string().optional(),
  minPrice: z.coerce.number().min(0, 'minPrice must be non-negative').optional(),
  maxPrice: z.coerce.number().min(0, 'maxPrice must be non-negative').optional(),
  inStockOnly: z.enum(['true', 'false']).optional(),
  isFeatured: z.enum(['true', 'false']).optional(),
  sortBy: z.enum(['price', 'name', 'rating', 'stock', 'createdAt']).optional(),
  sortOrder: z.enum(['asc', 'desc']).optional(),
  page: z.coerce.number().int().min(1, 'Page must be >= 1').default(1),
  limit: z.coerce.number().int().min(1).max(100, 'Limit max is 100').default(10)
});

const CreateProductSchema = z.object({
  name: z.string().min(3, 'Name must be at least 3 characters').max(100, 'Name max 100 characters'),
  description: z.string().min(5, 'Description must be at least 5 characters'),
  category: ProductCategoryEnum,
  price: z.number().positive('Price must be greater than 0'),
  originalPrice: z.number().positive('Original price must be positive').optional(),
  stock: z.number().int().min(0, 'Stock cannot be negative'),
  sku: z.string().optional(),
  tags: z.array(z.string()).optional().default([]),
  imageUrl: z.string().url('Must be a valid URL').optional().or(z.string()),
  isFeatured: z.boolean().optional().default(false),
  attributes: z.array(z.object({ key: z.string(), value: z.string() })).optional().default([])
});

const UpdateProductSchema = CreateProductSchema.partial();

const AggregatePipelineSchema = z.object({
  pipeline: z.array(z.record(z.string(), z.unknown())).min(1, 'Pipeline must contain at least one stage')
});

// Authentication Guard Middleware
const requireAuth = (allowedRoles: ('admin' | 'editor')[]) => {
  return (req: Request, res: Response, next: NextFunction) => {
    const authHeader = req.headers.authorization;
    const apiKey = req.headers['x-api-key'];

    let userRole: 'admin' | 'editor' | 'viewer' | null = null;

    if (authHeader && authHeader.startsWith('Bearer ')) {
      const token = authHeader.split(' ')[1];
      if (token === 'token_admin_secret_key' || token.includes('admin')) userRole = 'admin';
      else if (token === 'token_editor_secret_key' || token.includes('editor')) userRole = 'editor';
      else if (token === 'token_viewer_secret_key' || token.includes('viewer')) userRole = 'viewer';
    } else if (apiKey === 'api_key_admin_secret') {
      userRole = 'admin';
    }

    if (!userRole) {
      return res.status(401).json({
        success: false,
        error: 'Unauthorized: Missing or invalid Authorization Bearer token or X-API-Key header.',
        message: 'Pass header "Authorization: Bearer token_admin_secret_key" to authenticate.'
      });
    }

    if (!allowedRoles.includes(userRole as any)) {
      return res.status(403).json({
        success: false,
        error: `Forbidden: User role "${userRole}" lacks write permissions for this endpoint. Required roles: ${allowedRoles.join(', ')}.`
      });
    }

    (req as any).user = { role: userRole };
    next();
  };
};

// ==========================================
// API REST ROUTES
// ==========================================

// 1. Authentication Endpoint
app.post('/api/auth/login', (req: Request, res: Response) => {
  const { role } = req.body;
  const roleType = (role || 'viewer').toLowerCase();

  let token = 'token_viewer_secret_key';
  let name = 'Guest Viewer';

  if (roleType === 'admin') {
    token = 'token_admin_secret_key';
    name = 'System Administrator';
  } else if (roleType === 'editor') {
    token = 'token_editor_secret_key';
    name = 'Catalog Editor';
  }

  return res.json({
    success: true,
    data: {
      role: roleType,
      name,
      token
    } as UserRole,
    message: `Authenticated successfully as ${name}. Use Bearer ${token} in headers.`
  });
});

// 2. GET /api/products - Search, Filter, Pagination
app.get('/api/products', (req: Request, res: Response) => {
  const startTime = performance.now();
  const parseResult = QueryParamsSchema.safeParse(req.query);

  if (!parseResult.success) {
    const formattedErrors = parseResult.error.issues.map((issue) => ({
      path: issue.path.join('.'),
      message: issue.message
    }));
    return res.status(400).json({
      success: false,
      error: 'Invalid Query Parameters',
      validationErrors: formattedErrors
    });
  }

  const {
    search,
    category,
    minPrice,
    maxPrice,
    inStockOnly,
    isFeatured,
    sortBy = 'createdAt',
    sortOrder = 'desc',
    page,
    limit
  } = parseResult.data;

  let filtered = [...productsStore];

  // Search filter (name, description, tags, sku)
  if (search && search.trim() !== '') {
    const query = search.toLowerCase().trim();
    filtered = filtered.filter(
      (p) =>
        p.name.toLowerCase().includes(query) ||
        p.description.toLowerCase().includes(query) ||
        p.category.toLowerCase().includes(query) ||
        p.sku.toLowerCase().includes(query) ||
        p.tags.some((t) => t.toLowerCase().includes(query))
    );
  }

  // Category filter
  if (category && category !== 'All') {
    filtered = filtered.filter((p) => p.category.toLowerCase() === category.toLowerCase());
  }

  // Price range filter
  if (minPrice !== undefined) {
    filtered = filtered.filter((p) => p.price >= minPrice);
  }
  if (maxPrice !== undefined) {
    filtered = filtered.filter((p) => p.price <= maxPrice);
  }

  // Stock filter
  if (inStockOnly === 'true') {
    filtered = filtered.filter((p) => p.stock > 0);
  }

  // Featured filter
  if (isFeatured === 'true') {
    filtered = filtered.filter((p) => p.isFeatured);
  }

  // Sorting
  filtered.sort((a, b) => {
    let valA = (a as any)[sortBy];
    let valB = (b as any)[sortBy];

    if (typeof valA === 'string') {
      valA = valA.toLowerCase();
      valB = (valB || '').toLowerCase();
    }

    if (valA < valB) return sortOrder === 'asc' ? -1 : 1;
    if (valA > valB) return sortOrder === 'asc' ? 1 : -1;
    return 0;
  });

  // Pagination calculation
  const total = filtered.length;
  const totalPages = Math.ceil(total / limit) || 1;
  const safePage = Math.min(page, totalPages);
  const startIndex = (safePage - 1) * limit;
  const paginatedData = filtered.slice(startIndex, startIndex + limit);

  const duration = Number((performance.now() - startTime).toFixed(2));

  return res.json({
    success: true,
    data: paginatedData,
    pagination: {
      total,
      page: safePage,
      limit,
      totalPages,
      hasNextPage: safePage < totalPages,
      hasPrevPage: safePage > 1
    },
    filtersApplied: {
      search: search || null,
      category: category || null,
      minPrice: minPrice ?? null,
      maxPrice: maxPrice ?? null,
      inStockOnly: inStockOnly === 'true',
      sortBy,
      sortOrder
    },
    executionTimeMs: duration
  });
});

// 3. GET /api/products/:id - Single Product
app.get('/api/products/:id', (req: Request, res: Response) => {
  const product = productsStore.find((p) => p.id === req.params.id);
  if (!product) {
    return res.status(404).json({
      success: false,
      error: `Product with ID '${req.params.id}' not found.`
    });
  }
  return res.json({ success: true, data: product });
});

// 4. POST /api/products - Secured Product Creation
app.post('/api/products', requireAuth(['admin', 'editor']), (req: Request, res: Response) => {
  const parseResult = CreateProductSchema.safeParse(req.body);

  if (!parseResult.success) {
    const formattedErrors = parseResult.error.issues.map((issue) => ({
      path: issue.path.join('.'),
      message: issue.message
    }));
    return res.status(400).json({
      success: false,
      error: 'Validation Failed for Product Creation',
      validationErrors: formattedErrors
    });
  }

  const payload = parseResult.data;
  const newProduct: Product = {
    id: `prod_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
    sku: payload.sku || `SKU-${Date.now().toString().slice(-6)}`,
    name: payload.name.trim(),
    description: payload.description.trim(),
    category: payload.category,
    price: Number(payload.price.toFixed(2)),
    originalPrice: payload.originalPrice ? Number(payload.originalPrice.toFixed(2)) : undefined,
    stock: payload.stock,
    rating: 5.0,
    reviewCount: 0,
    tags: payload.tags || [],
    imageUrl:
      payload.imageUrl ||
      'https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=800&q=80',
    isFeatured: payload.isFeatured || false,
    attributes: payload.attributes || [],
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };

  productsStore.unshift(newProduct);

  return res.status(201).json({
    success: true,
    message: 'Product created successfully',
    data: newProduct
  });
});

// 5. PUT /api/products/:id - Secured Product Update
app.put('/api/products/:id', requireAuth(['admin', 'editor']), (req: Request, res: Response) => {
  const index = productsStore.findIndex((p) => p.id === req.params.id);
  if (index === -1) {
    return res.status(404).json({
      success: false,
      error: `Product with ID '${req.params.id}' not found.`
    });
  }

  const parseResult = UpdateProductSchema.safeParse(req.body);
  if (!parseResult.success) {
    const formattedErrors = parseResult.error.issues.map((issue) => ({
      path: issue.path.join('.'),
      message: issue.message
    }));
    return res.status(400).json({
      success: false,
      error: 'Validation Failed for Product Update',
      validationErrors: formattedErrors
    });
  }

  const existing = productsStore[index];
  const updates = parseResult.data;

  const updatedProduct: Product = {
    ...existing,
    ...updates,
    updatedAt: new Date().toISOString()
  };

  productsStore[index] = updatedProduct;

  return res.json({
    success: true,
    message: 'Product updated successfully',
    data: updatedProduct
  });
});

// 6. DELETE /api/products/:id - Secured Delete Product
app.delete('/api/products/:id', requireAuth(['admin']), (req: Request, res: Response) => {
  const index = productsStore.findIndex((p) => p.id === req.params.id);
  if (index === -1) {
    return res.status(404).json({
      success: false,
      error: `Product with ID '${req.params.id}' not found.`
    });
  }

  const deleted = productsStore.splice(index, 1)[0];
  return res.json({
    success: true,
    message: `Product '${deleted.name}' deleted successfully`,
    data: { id: deleted.id }
  });
});

// 7. POST /api/products/aggregate - MongoDB Aggregation Pipeline Engine Endpoint
app.post('/api/products/aggregate', (req: Request, res: Response) => {
  const parseResult = AggregatePipelineSchema.safeParse(req.body);

  if (!parseResult.success) {
    return res.status(400).json({
      success: false,
      error: 'Invalid MongoDB Aggregation Pipeline format. Payload must be { "pipeline": [...] }'
    });
  }

  try {
    const aggregationResult = executeAggregationPipeline(
      productsStore,
      parseResult.data.pipeline as any
    );

    return res.json({
      success: true,
      data: aggregationResult
    });
  } catch (err: any) {
    return res.status(500).json({
      success: false,
      error: `Aggregation Pipeline Execution Error: ${err.message || 'Syntax Error'}`
    });
  }
});

// 8. GET /api/categories - Product counts by category via MongoDB Aggregation
app.get('/api/categories', (req: Request, res: Response) => {
  const pipeline = [
    {
      $group: {
        _id: '$category',
        count: { $sum: 1 },
        totalStock: { $sum: '$stock' },
        avgPrice: { $avg: '$price' }
      }
    },
    { $sort: { count: -1 } }
  ];

  const result = executeAggregationPipeline(productsStore, pipeline);

  return res.json({
    success: true,
    data: result.results.map((r: any) => ({
      category: r._id,
      count: r.count,
      totalStock: r.totalStock,
      avgPrice: r.avgPrice
    }))
  });
});

// 9. GET /api/stats/summary - Catalog high-level statistics
app.get('/api/stats/summary', (req: Request, res: Response) => {
  const pipeline = [
    {
      $facet: {
        totalMetrics: [
          {
            $group: {
              _id: null,
              totalProducts: { $count: {} },
              totalStock: { $sum: '$stock' },
              avgPrice: { $avg: '$price' },
              totalInventoryValue: { $sum: { $multiply: ['$price', '$stock'] } }
            }
          }
        ],
        outOfStock: [
          { $match: { stock: 0 } },
          { $count: 'outOfStockCount' }
        ],
        lowStock: [
          { $match: { stock: { $gt: 0, $lt: 20 } } },
          { $count: 'lowStockCount' }
        ],
        topRatedCount: [
          { $match: { rating: { $gte: 4.7 } } },
          { $count: 'topRatedCount' }
        ]
      }
    }
  ];

  const result = executeAggregationPipeline(productsStore, pipeline);
  const facetData = result.results[0] as any;

  const totalMetrics = facetData?.totalMetrics[0] || {
    totalProducts: 0,
    totalStock: 0,
    avgPrice: 0,
    totalInventoryValue: 0
  };

  return res.json({
    success: true,
    data: {
      totalProducts: totalMetrics.totalProducts,
      totalStock: totalMetrics.totalStock,
      avgPrice: Number((totalMetrics.avgPrice || 0).toFixed(2)),
      totalInventoryValue: Number((totalMetrics.totalInventoryValue || 0).toFixed(2)),
      outOfStockCount: facetData?.outOfStock[0]?.outOfStockCount || 0,
      lowStockCount: facetData?.lowStock[0]?.lowStockCount || 0,
      topRatedCount: facetData?.topRatedCount[0]?.topRatedCount || 0
    }
  });
});

// 10. GET /api/logs - Server API Request Logs
app.get('/api/logs', (req: Request, res: Response) => {
  return res.json({
    success: true,
    data: apiLogs
  });
});

// 11. GET /api/docs - API Documentation Schema
app.get('/api/docs', (req: Request, res: Response) => {
  return res.json({
    title: 'Product Catalog Management RESTful API',
    version: '1.0.0',
    endpoints: [
      {
        method: 'GET',
        path: '/api/products',
        description: 'Get paginated products list with search and filtering',
        queryParams: ['search', 'category', 'minPrice', 'maxPrice', 'inStockOnly', 'sortBy', 'sortOrder', 'page', 'limit']
      },
      {
        method: 'GET',
        path: '/api/products/:id',
        description: 'Get a single product by ID'
      },
      {
        method: 'POST',
        path: '/api/products',
        description: 'Create a new product (Requires Bearer Token - Admin or Editor)',
        security: 'Bearer Token (admin/editor)'
      },
      {
        method: 'PUT',
        path: '/api/products/:id',
        description: 'Update existing product (Requires Bearer Token - Admin or Editor)',
        security: 'Bearer Token (admin/editor)'
      },
      {
        method: 'DELETE',
        path: '/api/products/:id',
        description: 'Delete product by ID (Requires Bearer Token - Admin)',
        security: 'Bearer Token (admin)'
      },
      {
        method: 'POST',
        path: '/api/products/aggregate',
        description: 'Execute MongoDB Aggregation Pipeline ($match, $group, $sort, $project, $bucket, $facet, etc.)'
      },
      {
        method: 'GET',
        path: '/api/categories',
        description: 'Get product count and stock breakdown by category'
      },
      {
        method: 'GET',
        path: '/api/stats/summary',
        description: 'Get aggregated store catalog statistics'
      },
      {
        method: 'POST',
        path: '/api/auth/login',
        description: 'Authenticate user role (admin, editor, viewer) to receive token'
      }
    ]
  });
});

// Vite Middleware for Development / Static serving for Production
async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa'
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req: Request, res: Response) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`🚀 Product Catalog API Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();

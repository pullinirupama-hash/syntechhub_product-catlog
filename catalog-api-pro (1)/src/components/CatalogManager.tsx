import React, { useState, useEffect } from 'react';
import {
  Search,
  SlidersHorizontal,
  Plus,
  Grid,
  List,
  Edit3,
  Trash2,
  Eye,
  Star,
  Tag,
  ChevronLeft,
  ChevronRight,
  PackageCheck,
  AlertTriangle,
  RefreshCw,
  Sparkles,
  Info,
  DollarSign
} from 'lucide-react';
import { Product, ProductCategory, ProductQueryParams, PaginationMeta, UserRole } from '../types';
import { catalogApi } from '../lib/apiClient';
import { ProductModal } from './ProductModal';

interface CatalogManagerProps {
  userRole: UserRole;
  onStatsUpdated?: () => void;
}

const CATEGORIES: Array<'All' | ProductCategory> = [
  'All',
  'Electronics',
  'Audio & Wearables',
  'Home & Smart Living',
  'Fitness & Outdoor',
  'Office Essentials',
  'Accessories'
];

export const CatalogManager: React.FC<CatalogManagerProps> = ({ userRole, onStatsUpdated }) => {
  const [products, setProducts] = useState<Product[]>([]);
  const [pagination, setPagination] = useState<PaginationMeta>({
    total: 0,
    page: 1,
    limit: 10,
    totalPages: 1,
    hasNextPage: false,
    hasPrevPage: false
  });

  // Filters State
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<'All' | ProductCategory>('All');
  const [minPrice, setMinPrice] = useState<number | ''>('');
  const [maxPrice, setMaxPrice] = useState<number | ''>('');
  const [inStockOnly, setInStockOnly] = useState(false);
  const [sortBy, setSortBy] = useState<'price' | 'name' | 'rating' | 'stock' | 'createdAt'>('createdAt');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [viewMode, setViewMode] = useState<'grid' | 'table'>('grid');

  // Stats State
  const [stats, setStats] = useState<{
    totalProducts: number;
    totalStock: number;
    avgPrice: number;
    totalInventoryValue: number;
    outOfStockCount: number;
    lowStockCount: number;
  }>({
    totalProducts: 0,
    totalStock: 0,
    avgPrice: 0,
    totalInventoryValue: 0,
    outOfStockCount: 0,
    lowStockCount: 0
  });

  // Loading & Notification State
  const [loading, setLoading] = useState(false);
  const [notification, setNotification] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  // Modals
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState<'create' | 'edit'>('create');
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [inspectProduct, setInspectProduct] = useState<Product | null>(null);

  // Fetch Products & Stats
  const fetchProducts = async () => {
    setLoading(true);
    const params: ProductQueryParams = {
      search: search.trim() || undefined,
      category: selectedCategory !== 'All' ? selectedCategory : undefined,
      minPrice: minPrice !== '' ? Number(minPrice) : undefined,
      maxPrice: maxPrice !== '' ? Number(maxPrice) : undefined,
      inStockOnly,
      sortBy,
      sortOrder,
      page,
      limit
    };

    const res = await catalogApi.getProducts(params);
    setLoading(false);

    if (res.success && res.data) {
      setProducts(res.data);
      if (res.pagination) {
        setPagination(res.pagination);
      }
    } else {
      showNotification('error', res.error || 'Failed to fetch catalog products');
    }
  };

  const fetchStats = async () => {
    const res = await catalogApi.getStats();
    if (res.success && res.data) {
      setStats(res.data);
      if (onStatsUpdated) onStatsUpdated();
    }
  };

  useEffect(() => {
    fetchProducts();
  }, [search, selectedCategory, minPrice, maxPrice, inStockOnly, sortBy, sortOrder, page, limit]);

  useEffect(() => {
    fetchStats();
  }, []);

  const showNotification = (type: 'success' | 'error', message: string) => {
    setNotification({ type, message });
    setTimeout(() => setNotification(null), 4000);
  };

  const handleCreateProduct = async (data: any) => {
    const res = await catalogApi.createProduct(data);
    if (res.success) {
      showNotification('success', `Product "${res.data.name}" created successfully!`);
      fetchProducts();
      fetchStats();
      return { success: true };
    } else {
      return {
        success: false,
        error: res.error,
        validationErrors: res.validationErrors
      };
    }
  };

  const handleUpdateProduct = async (data: any) => {
    if (!selectedProduct) return { success: false, error: 'No product selected' };
    const res = await catalogApi.updateProduct(selectedProduct.id, data);
    if (res.success) {
      showNotification('success', `Product "${res.data.name}" updated successfully!`);
      fetchProducts();
      fetchStats();
      return { success: true };
    } else {
      return {
        success: false,
        error: res.error,
        validationErrors: res.validationErrors
      };
    }
  };

  const handleDeleteProduct = async (product: Product) => {
    if (userRole.role !== 'admin') {
      showNotification('error', 'Forbidden: Delete requires "Admin" role privileges.');
      return;
    }

    if (confirm(`Are you sure you want to delete "${product.name}"?`)) {
      const res = await catalogApi.deleteProduct(product.id);
      if (res.success) {
        showNotification('success', `Product "${product.name}" deleted successfully.`);
        fetchProducts();
        fetchStats();
      } else {
        showNotification('error', res.error || 'Failed to delete product');
      }
    }
  };

  const openCreateModal = () => {
    if (userRole.role === 'viewer') {
      showNotification('error', 'Forbidden: Creating products requires Admin or Editor role.');
      return;
    }
    setSelectedProduct(null);
    setModalMode('create');
    setIsModalOpen(true);
  };

  const openEditModal = (product: Product) => {
    if (userRole.role === 'viewer') {
      showNotification('error', 'Forbidden: Editing products requires Admin or Editor role.');
      return;
    }
    setSelectedProduct(product);
    setModalMode('edit');
    setIsModalOpen(true);
  };

  const handleResetFilters = () => {
    setSearch('');
    setSelectedCategory('All');
    setMinPrice('');
    setMaxPrice('');
    setInStockOnly(false);
    setSortBy('createdAt');
    setSortOrder('desc');
    setPage(1);
  };

  return (
    <div className="space-y-6 pb-12">
      
      {/* Toast Notification Banner */}
      {notification && (
        <div
          className={`fixed top-16 right-6 z-50 px-4 py-3 rounded-xl shadow-xl text-xs font-medium border flex items-center space-x-2 animate-bounce ${
            notification.type === 'success'
              ? 'bg-emerald-950 border-emerald-500/50 text-emerald-300'
              : 'bg-red-950 border-red-500/50 text-red-300'
          }`}
        >
          {notification.type === 'success' ? (
            <PackageCheck className="w-4 h-4 text-emerald-400" />
          ) : (
            <AlertTriangle className="w-4 h-4 text-red-400" />
          )}
          <span>{notification.message}</span>
        </div>
      )}

      {/* Catalog KPI Metrics Bar */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <div className="bg-slate-900 border border-slate-800 p-4 rounded-2xl flex items-center space-x-3">
          <div className="p-3 bg-indigo-500/10 text-indigo-400 rounded-xl">
            <PackageCheck className="w-5 h-5" />
          </div>
          <div>
            <p className="text-[11px] font-medium text-slate-400 uppercase tracking-wider">
              Total Products
            </p>
            <p className="text-xl font-extrabold text-white">{stats.totalProducts}</p>
          </div>
        </div>

        <div className="bg-slate-900 border border-slate-800 p-4 rounded-2xl flex items-center space-x-3">
          <div className="p-3 bg-blue-500/10 text-blue-400 rounded-xl">
            <DollarSign className="w-5 h-5" />
          </div>
          <div>
            <p className="text-[11px] font-medium text-slate-400 uppercase tracking-wider">
              Inventory Value
            </p>
            <p className="text-xl font-extrabold text-white">
              ${stats.totalInventoryValue.toLocaleString()}
            </p>
          </div>
        </div>

        <div className="bg-slate-900 border border-slate-800 p-4 rounded-2xl flex items-center space-x-3">
          <div className="p-3 bg-emerald-500/10 text-emerald-400 rounded-xl">
            <Sparkles className="w-5 h-5" />
          </div>
          <div>
            <p className="text-[11px] font-medium text-slate-400 uppercase tracking-wider">
              Avg Price
            </p>
            <p className="text-xl font-extrabold text-white">${stats.avgPrice}</p>
          </div>
        </div>

        <div className="bg-slate-900 border border-slate-800 p-4 rounded-2xl flex items-center space-x-3">
          <div className="p-3 bg-amber-500/10 text-amber-400 rounded-xl">
            <AlertTriangle className="w-5 h-5" />
          </div>
          <div>
            <p className="text-[11px] font-medium text-slate-400 uppercase tracking-wider">
              Low / Out Stock
            </p>
            <p className="text-xl font-extrabold text-white">
              {stats.lowStockCount}{' '}
              <span className="text-xs font-normal text-amber-400">
                ({stats.outOfStockCount} zero stock)
              </span>
            </p>
          </div>
        </div>
      </div>

      {/* Main Filter & Action Controls Box */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-lg space-y-4">
        
        {/* Top Search & Primary Action Row */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          
          {/* Search Input Field */}
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search catalog by name, description, SKU, tags..."
              className="w-full pl-10 pr-4 py-2 bg-slate-800 border border-slate-700/80 rounded-xl text-xs text-white placeholder-slate-400 focus:outline-hidden focus:ring-2 focus:ring-indigo-500 transition"
            />
            {search && (
              <button
                onClick={() => setSearch('')}
                className="absolute right-3 top-2.5 text-xs text-slate-400 hover:text-white"
              >
                Clear
              </button>
            )}
          </div>

          {/* Action Buttons & View Toggles */}
          <div className="flex items-center space-x-2">
            <button
              onClick={handleResetFilters}
              className="px-3 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl text-xs font-medium border border-slate-700 flex items-center space-x-1.5 transition"
              title="Reset all search filters"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Reset</span>
            </button>

            <div className="flex items-center bg-slate-800 rounded-xl p-1 border border-slate-700/80">
              <button
                onClick={() => setViewMode('grid')}
                className={`p-1.5 rounded-lg transition ${
                  viewMode === 'grid'
                    ? 'bg-indigo-600 text-white'
                    : 'text-slate-400 hover:text-white'
                }`}
                title="Grid View"
              >
                <Grid className="w-4 h-4" />
              </button>
              <button
                onClick={() => setViewMode('table')}
                className={`p-1.5 rounded-lg transition ${
                  viewMode === 'table'
                    ? 'bg-indigo-600 text-white'
                    : 'text-slate-400 hover:text-white'
                }`}
                title="Table View"
              >
                <List className="w-4 h-4" />
              </button>
            </div>

            <button
              onClick={openCreateModal}
              className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-medium shadow-md flex items-center space-x-1.5 transition"
            >
              <Plus className="w-4 h-4" />
              <span>Add Product</span>
            </button>
          </div>
        </div>

        {/* Category Chips Bar */}
        <div className="flex overflow-x-auto space-x-1.5 pt-1 pb-1 scrollbar-none">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              onClick={() => {
                setSelectedCategory(cat);
                setPage(1);
              }}
              className={`px-3 py-1.5 rounded-xl text-xs font-medium transition whitespace-nowrap border ${
                selectedCategory === cat
                  ? 'bg-indigo-600 border-indigo-500 text-white shadow-sm'
                  : 'bg-slate-800/80 border-slate-700/60 text-slate-300 hover:bg-slate-700/60 hover:text-white'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        {/* Extended Filter Controls (Price, Stock, Sorting) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3 pt-2 border-t border-slate-800/80 text-xs text-slate-300">
          
          {/* Price Range */}
          <div className="flex items-center space-x-2">
            <span className="text-slate-400 shrink-0 font-medium">Price Range:</span>
            <input
              type="number"
              placeholder="Min $"
              value={minPrice}
              onChange={(e) => {
                setMinPrice(e.target.value === '' ? '' : parseFloat(e.target.value));
                setPage(1);
              }}
              className="w-full px-2.5 py-1.5 bg-slate-800 border border-slate-700 rounded-lg text-xs text-white"
            />
            <span className="text-slate-500">-</span>
            <input
              type="number"
              placeholder="Max $"
              value={maxPrice}
              onChange={(e) => {
                setMaxPrice(e.target.value === '' ? '' : parseFloat(e.target.value));
                setPage(1);
              }}
              className="w-full px-2.5 py-1.5 bg-slate-800 border border-slate-700 rounded-lg text-xs text-white"
            />
          </div>

          {/* In Stock Toggle */}
          <div className="flex items-center space-x-2">
            <label className="flex items-center space-x-2 cursor-pointer">
              <input
                type="checkbox"
                checked={inStockOnly}
                onChange={(e) => {
                  setInStockOnly(e.target.checked);
                  setPage(1);
                }}
                className="rounded bg-slate-800 border-slate-700 text-indigo-600 focus:ring-indigo-500"
              />
              <span className="text-slate-300 font-medium">In Stock Only</span>
            </label>
          </div>

          {/* Sort By Field */}
          <div className="flex items-center space-x-2">
            <span className="text-slate-400 shrink-0 font-medium">Sort By:</span>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as any)}
              className="w-full px-2.5 py-1.5 bg-slate-800 border border-slate-700 rounded-lg text-xs text-white"
            >
              <option value="createdAt">Date Created</option>
              <option value="price">Price</option>
              <option value="name">Product Name</option>
              <option value="rating">Rating</option>
              <option value="stock">Stock Quantity</option>
            </select>
          </div>

          {/* Sort Order */}
          <div className="flex items-center space-x-2">
            <span className="text-slate-400 shrink-0 font-medium">Order:</span>
            <select
              value={sortOrder}
              onChange={(e) => setSortOrder(e.target.value as any)}
              className="w-full px-2.5 py-1.5 bg-slate-800 border border-slate-700 rounded-lg text-xs text-white"
            >
              <option value="desc">Descending (High to Low)</option>
              <option value="asc">Ascending (Low to High)</option>
            </select>
          </div>
        </div>
      </div>

      {/* Catalog Display Section */}
      {loading ? (
        <div className="py-16 text-center text-slate-400 space-y-3">
          <RefreshCw className="w-8 h-8 animate-spin mx-auto text-indigo-400" />
          <p className="text-xs">Querying catalog database via REST API...</p>
        </div>
      ) : products.length === 0 ? (
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-12 text-center text-slate-400 space-y-3">
          <SlidersHorizontal className="w-10 h-10 mx-auto text-slate-600" />
          <h3 className="text-sm font-semibold text-slate-200">No matching products found</h3>
          <p className="text-xs text-slate-500 max-w-sm mx-auto">
            Try adjusting your search query, price ranges, or selected category filters.
          </p>
          <button
            onClick={handleResetFilters}
            className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-medium transition"
          >
            Clear All Filters
          </button>
        </div>
      ) : viewMode === 'grid' ? (
        /* GRID VIEW */
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {products.map((product) => (
            <div
              key={product.id}
              className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden hover:border-slate-700 transition shadow-lg flex flex-col group"
            >
              {/* Product Thumbnail Banner */}
              <div className="relative h-44 bg-slate-800 overflow-hidden">
                <img
                  src={product.imageUrl}
                  alt={product.name}
                  className="w-full h-full object-cover group-hover:scale-105 transition duration-300"
                />
                <div className="absolute top-2 left-2 flex flex-col space-y-1">
                  <span className="bg-slate-950/80 backdrop-blur-xs text-indigo-300 text-[10px] font-mono font-semibold px-2 py-0.5 rounded-md border border-indigo-500/30">
                    {product.sku}
                  </span>
                  {product.isFeatured && (
                    <span className="bg-amber-500 text-slate-950 text-[10px] font-bold px-2 py-0.5 rounded-md flex items-center gap-1 shadow-md">
                      <Sparkles className="w-3 h-3 fill-slate-950" /> Featured
                    </span>
                  )}
                </div>

                <div className="absolute top-2 right-2">
                  <span
                    className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border ${
                      product.stock > 20
                        ? 'bg-emerald-950/80 text-emerald-400 border-emerald-500/30'
                        : product.stock > 0
                        ? 'bg-amber-950/80 text-amber-400 border-amber-500/30'
                        : 'bg-red-950/80 text-red-400 border-red-500/30'
                    }`}
                  >
                    {product.stock > 0 ? `${product.stock} in stock` : 'Out of Stock'}
                  </span>
                </div>
              </div>

              {/* Card Body */}
              <div className="p-4 flex-1 flex flex-col justify-between space-y-3">
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-[11px] text-indigo-400 font-medium">
                    <span>{product.category}</span>
                    <span className="flex items-center text-amber-400 gap-0.5 font-bold">
                      <Star className="w-3 h-3 fill-amber-400" />
                      {product.rating} ({product.reviewCount})
                    </span>
                  </div>

                  <h3 className="text-sm font-bold text-slate-100 line-clamp-1 group-hover:text-indigo-400 transition">
                    {product.name}
                  </h3>

                  <p className="text-xs text-slate-400 line-clamp-2 leading-relaxed">
                    {product.description}
                  </p>
                </div>

                {/* Price & Tags */}
                <div className="space-y-2 pt-2 border-t border-slate-800">
                  <div className="flex items-baseline justify-between">
                    <div className="flex items-baseline space-x-2">
                      <span className="text-lg font-extrabold text-white">
                        ${product.price.toFixed(2)}
                      </span>
                      {product.originalPrice && (
                        <span className="text-xs text-slate-500 line-through">
                          ${product.originalPrice.toFixed(2)}
                        </span>
                      )}
                    </div>
                    {product.tags && product.tags.length > 0 && (
                      <span className="text-[10px] text-slate-400 bg-slate-800 px-2 py-0.5 rounded-md flex items-center gap-1">
                        <Tag className="w-2.5 h-2.5" /> #{product.tags[0]}
                      </span>
                    )}
                  </div>

                  {/* Card Quick Action Bar */}
                  <div className="flex items-center justify-between pt-1 text-xs">
                    <button
                      onClick={() => setInspectProduct(product)}
                      className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 flex items-center space-x-1 text-[11px]"
                      title="View Raw JSON & Product Specs"
                    >
                      <Eye className="w-3 h-3" />
                      <span>Inspect</span>
                    </button>

                    <div className="flex items-center space-x-1">
                      <button
                        onClick={() => openEditModal(product)}
                        className="p-1.5 text-slate-400 hover:text-indigo-400 hover:bg-slate-800 rounded-lg transition"
                        title="Edit Product"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => handleDeleteProduct(product)}
                        className="p-1.5 text-slate-400 hover:text-red-400 hover:bg-slate-800 rounded-lg transition"
                        title="Delete Product"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        /* TABLE VIEW */
        <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-lg">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-300">
              <thead className="bg-slate-950 text-slate-400 text-[11px] uppercase tracking-wider border-b border-slate-800">
                <tr>
                  <th className="p-3">Product</th>
                  <th className="p-3">SKU</th>
                  <th className="p-3">Category</th>
                  <th className="p-3">Price</th>
                  <th className="p-3">Stock</th>
                  <th className="p-3">Rating</th>
                  <th className="p-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {products.map((product) => (
                  <tr key={product.id} className="hover:bg-slate-800/40 transition">
                    <td className="p-3">
                      <div className="flex items-center space-x-3">
                        <img
                          src={product.imageUrl}
                          alt={product.name}
                          className="w-9 h-9 rounded-lg object-cover bg-slate-800 shrink-0"
                        />
                        <div>
                          <p className="font-semibold text-white line-clamp-1">{product.name}</p>
                          <p className="text-[10px] text-slate-400 line-clamp-1">
                            {product.description}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="p-3 font-mono text-[11px] text-indigo-300">{product.sku}</td>
                    <td className="p-3">
                      <span className="bg-slate-800 text-slate-300 px-2 py-0.5 rounded-md text-[11px]">
                        {product.category}
                      </span>
                    </td>
                    <td className="p-3 font-semibold text-white">${product.price.toFixed(2)}</td>
                    <td className="p-3">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-medium ${
                          product.stock > 20
                            ? 'bg-emerald-950 text-emerald-400'
                            : product.stock > 0
                            ? 'bg-amber-950 text-amber-400'
                            : 'bg-red-950 text-red-400'
                        }`}
                      >
                        {product.stock} units
                      </span>
                    </td>
                    <td className="p-3 font-medium text-amber-400 flex items-center gap-1">
                      <Star className="w-3 h-3 fill-amber-400" />
                      {product.rating}
                    </td>
                    <td className="p-3 text-right">
                      <div className="flex items-center justify-end space-x-1">
                        <button
                          onClick={() => setInspectProduct(product)}
                          className="p-1.5 text-slate-400 hover:text-white rounded-md hover:bg-slate-800"
                          title="Inspect JSON"
                        >
                          <Eye className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => openEditModal(product)}
                          className="p-1.5 text-slate-400 hover:text-indigo-400 rounded-md hover:bg-slate-800"
                          title="Edit"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => handleDeleteProduct(product)}
                          className="p-1.5 text-slate-400 hover:text-red-400 rounded-md hover:bg-slate-800"
                          title="Delete"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Pagination Controls Footer */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-300">
        
        {/* Page size selector */}
        <div className="flex items-center space-x-2">
          <span className="text-slate-400">Rows per page:</span>
          <select
            value={limit}
            onChange={(e) => {
              setLimit(Number(e.target.value));
              setPage(1);
            }}
            className="bg-slate-800 border border-slate-700 text-white px-2 py-1 rounded-lg text-xs"
          >
            <option value={5}>5</option>
            <option value={10}>10</option>
            <option value={20}>20</option>
            <option value={50}>50</option>
          </select>
          <span className="text-slate-400 ml-2">
            Showing{' '}
            <span className="text-white font-semibold">
              {pagination.total > 0 ? (pagination.page - 1) * pagination.limit + 1 : 0}
            </span>{' '}
            -{' '}
            <span className="text-white font-semibold">
              {Math.min(pagination.page * pagination.limit, pagination.total)}
            </span>{' '}
            of <span className="text-white font-semibold">{pagination.total}</span> products
          </span>
        </div>

        {/* Page Number Buttons */}
        <div className="flex items-center space-x-1">
          <button
            disabled={!pagination.hasPrevPage}
            onClick={() => setPage(page - 1)}
            className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-40 disabled:cursor-not-allowed text-slate-300"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>

          {Array.from({ length: pagination.totalPages }, (_, i) => i + 1).map((pNum) => (
            <button
              key={pNum}
              onClick={() => setPage(pNum)}
              className={`px-3 py-1 rounded-lg font-medium text-xs transition ${
                page === pNum
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'bg-slate-800/80 text-slate-400 hover:text-white'
              }`}
            >
              {pNum}
            </button>
          ))}

          <button
            disabled={!pagination.hasNextPage}
            onClick={() => setPage(page + 1)}
            className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-40 disabled:cursor-not-allowed text-slate-300"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* CRUD Product Modal */}
      <ProductModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSubmit={modalMode === 'create' ? handleCreateProduct : handleUpdateProduct}
        initialProduct={selectedProduct}
        mode={modalMode}
      />

      {/* Product JSON & Details Drawer */}
      {inspectProduct && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-xs p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-xl w-full p-6 text-slate-100 shadow-2xl relative space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center space-x-2">
                <Info className="w-5 h-5 text-indigo-400" />
                <h3 className="font-bold text-base">Product Schema Inspector</h3>
              </div>
              <button
                onClick={() => setInspectProduct(null)}
                className="text-slate-400 hover:text-white text-xs px-2 py-1 bg-slate-800 rounded-lg"
              >
                Close
              </button>
            </div>

            <div className="space-y-2 text-xs">
              <p className="text-slate-400">
                Raw JSON representation stored in database and returned via REST endpoint:
              </p>
              <pre className="bg-slate-950 p-4 rounded-xl text-[11px] font-mono text-emerald-400 border border-slate-800 overflow-x-auto max-h-80">
                {JSON.stringify(inspectProduct, null, 2)}
              </pre>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

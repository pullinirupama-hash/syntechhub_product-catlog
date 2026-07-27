import React, { useState, useEffect } from 'react';
import { X, Plus, Trash2, AlertCircle, Sparkles, Image as ImageIcon } from 'lucide-react';
import { Product, ProductCategory, CreateProductInput } from '../types';

interface ProductModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (data: CreateProductInput) => Promise<{ success: boolean; error?: string; validationErrors?: Array<{ path: string; message: string }> }>;
  initialProduct?: Product | null;
  mode: 'create' | 'edit';
}

const CATEGORIES: ProductCategory[] = [
  'Electronics',
  'Audio & Wearables',
  'Home & Smart Living',
  'Fitness & Outdoor',
  'Office Essentials',
  'Accessories'
];

const PRESET_IMAGES = [
  { label: 'Audio', url: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=800&q=80' },
  { label: 'Display', url: 'https://images.unsplash.com/photo-1527443224154-c4a3942d3acf?auto=format&fit=crop&w=800&q=80' },
  { label: 'Smartwatch', url: 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=800&q=80' },
  { label: 'Camera', url: 'https://images.unsplash.com/photo-1516035069371-29a1b244cc32?auto=format&fit=crop&w=800&q=80' },
  { label: 'Keyboard', url: 'https://images.unsplash.com/photo-1587829741301-dc798b83add3?auto=format&fit=crop&w=800&q=80' },
  { label: 'Backpack', url: 'https://images.unsplash.com/photo-1553062407-98eeb64c6a62?auto=format&fit=crop&w=800&q=80' }
];

export const ProductModal: React.FC<ProductModalProps> = ({
  isOpen,
  onClose,
  onSubmit,
  initialProduct,
  mode
}) => {
  const [name, setName] = useState('');
  const [sku, setSku] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<ProductCategory>('Electronics');
  const [price, setPrice] = useState<number | ''>(99.99);
  const [originalPrice, setOriginalPrice] = useState<number | ''>('');
  const [stock, setStock] = useState<number | ''>(25);
  const [imageUrl, setImageUrl] = useState('');
  const [isFeatured, setIsFeatured] = useState(false);
  const [tagInput, setTagInput] = useState('');
  const [tags, setTags] = useState<string[]>([]);
  const [attributes, setAttributes] = useState<Array<{ key: string; value: string }>>([
    { key: 'Brand', value: 'ApexTech' }
  ]);

  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const [validationErrors, setValidationErrors] = useState<Array<{ path: string; message: string }>>([]);

  useEffect(() => {
    if (initialProduct && mode === 'edit') {
      setName(initialProduct.name);
      setSku(initialProduct.sku);
      setDescription(initialProduct.description);
      setCategory(initialProduct.category);
      setPrice(initialProduct.price);
      setOriginalPrice(initialProduct.originalPrice || '');
      setStock(initialProduct.stock);
      setImageUrl(initialProduct.imageUrl);
      setIsFeatured(initialProduct.isFeatured);
      setTags(initialProduct.tags || []);
      setAttributes(initialProduct.attributes || []);
    } else {
      setName('');
      setSku(`SKU-${Math.floor(100000 + Math.random() * 900000)}`);
      setDescription('');
      setCategory('Electronics');
      setPrice(99.99);
      setOriginalPrice('');
      setStock(25);
      setImageUrl(PRESET_IMAGES[0].url);
      setIsFeatured(false);
      setTags(['new-arrival', 'premium']);
      setAttributes([{ key: 'Warranty', value: '1 Year' }]);
    }
    setServerError(null);
    setValidationErrors([]);
  }, [initialProduct, mode, isOpen]);

  if (!isOpen) return null;

  const handleAddTag = () => {
    if (tagInput.trim() && !tags.includes(tagInput.trim().toLowerCase())) {
      setTags([...tags, tagInput.trim().toLowerCase()]);
      setTagInput('');
    }
  };

  const handleRemoveTag = (tagToRemove: string) => {
    setTags(tags.filter((t) => t !== tagToRemove));
  };

  const handleAddAttribute = () => {
    setAttributes([...attributes, { key: '', value: '' }]);
  };

  const handleRemoveAttribute = (index: number) => {
    setAttributes(attributes.filter((_, i) => i !== index));
  };

  const handleAttributeChange = (index: number, field: 'key' | 'value', val: string) => {
    const updated = [...attributes];
    updated[index][field] = val;
    setAttributes(updated);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setServerError(null);
    setValidationErrors([]);

    const payload: CreateProductInput = {
      sku,
      name,
      description,
      category,
      price: Number(price) || 0,
      originalPrice: originalPrice !== '' ? Number(originalPrice) : undefined,
      stock: Number(stock) || 0,
      imageUrl,
      isFeatured,
      tags,
      attributes: attributes.filter((a) => a.key.trim() !== '' && a.value.trim() !== '')
    };

    const res = await onSubmit(payload);
    setSubmitting(false);

    if (res.success) {
      onClose();
    } else {
      if (res.error) setServerError(res.error);
      if (res.validationErrors) setValidationErrors(res.validationErrors);
    }
  };

  const getFieldError = (fieldName: string) => {
    return validationErrors.find((v) => v.path === fieldName)?.message;
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-xs p-4 overflow-y-auto">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-2xl w-full text-slate-100 shadow-2xl my-8 overflow-hidden">
        
        {/* Modal Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800 bg-slate-900/80">
          <div className="flex items-center space-x-2">
            <Sparkles className="w-5 h-5 text-indigo-400" />
            <h2 className="text-lg font-bold">
              {mode === 'create' ? 'Create New Product' : 'Edit Product Information'}
            </h2>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4 max-h-[80vh] overflow-y-auto">
          
          {/* Server / Validation General Error Banner */}
          {serverError && (
            <div className="p-3 bg-red-500/10 border border-red-500/30 rounded-xl text-red-400 text-xs flex items-start space-x-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold">API Validation / Permission Error:</p>
                <p className="mt-0.5">{serverError}</p>
              </div>
            </div>
          )}

          {/* Product Name & SKU */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-300 mb-1">
                Product Name <span className="text-red-400">*</span>
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g., Wireless ANC Headphones"
                className={`w-full px-3 py-2 rounded-xl bg-slate-800 border text-xs text-white focus:outline-hidden focus:ring-2 ${
                  getFieldError('name')
                    ? 'border-red-500 focus:ring-red-500/50'
                    : 'border-slate-700 focus:ring-indigo-500'
                }`}
              />
              {getFieldError('name') && (
                <p className="text-[11px] text-red-400 mt-1">{getFieldError('name')}</p>
              )}
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                SKU Identifier
              </label>
              <input
                type="text"
                value={sku}
                onChange={(e) => setSku(e.target.value)}
                placeholder="AUDIO-001"
                className="w-full px-3 py-2 rounded-xl bg-slate-800 border border-slate-700 text-xs text-slate-300 font-mono focus:outline-hidden focus:ring-2 focus:ring-indigo-500"
              />
            </div>
          </div>

          {/* Description */}
          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1">
              Description <span className="text-red-400">*</span>
            </label>
            <textarea
              required
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Detailed product features and specifications..."
              className={`w-full px-3 py-2 rounded-xl bg-slate-800 border text-xs text-white focus:outline-hidden focus:ring-2 ${
                getFieldError('description')
                  ? 'border-red-500 focus:ring-red-500/50'
                  : 'border-slate-700 focus:ring-indigo-500'
              }`}
            />
            {getFieldError('description') && (
              <p className="text-[11px] text-red-400 mt-1">{getFieldError('description')}</p>
            )}
          </div>

          {/* Category, Price, Original Price, Stock */}
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                Category <span className="text-red-400">*</span>
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as ProductCategory)}
                className="w-full px-3 py-2 rounded-xl bg-slate-800 border border-slate-700 text-xs text-white focus:outline-hidden focus:ring-2 focus:ring-indigo-500"
              >
                {CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                Price ($) <span className="text-red-400">*</span>
              </label>
              <input
                type="number"
                step="0.01"
                min="0.01"
                required
                value={price}
                onChange={(e) => setPrice(e.target.value === '' ? '' : parseFloat(e.target.value))}
                className={`w-full px-3 py-2 rounded-xl bg-slate-800 border text-xs text-white focus:outline-hidden focus:ring-2 ${
                  getFieldError('price')
                    ? 'border-red-500 focus:ring-red-500/50'
                    : 'border-slate-700 focus:ring-indigo-500'
                }`}
              />
              {getFieldError('price') && (
                <p className="text-[11px] text-red-400 mt-1">{getFieldError('price')}</p>
              )}
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                Original Price ($)
              </label>
              <input
                type="number"
                step="0.01"
                min="0"
                value={originalPrice}
                onChange={(e) =>
                  setOriginalPrice(e.target.value === '' ? '' : parseFloat(e.target.value))
                }
                placeholder="e.g. 129.99"
                className="w-full px-3 py-2 rounded-xl bg-slate-800 border border-slate-700 text-xs text-slate-300 focus:outline-hidden focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                Stock Inventory <span className="text-red-400">*</span>
              </label>
              <input
                type="number"
                min="0"
                required
                value={stock}
                onChange={(e) => setStock(e.target.value === '' ? '' : parseInt(e.target.value))}
                className={`w-full px-3 py-2 rounded-xl bg-slate-800 border text-xs text-white focus:outline-hidden focus:ring-2 ${
                  getFieldError('stock')
                    ? 'border-red-500 focus:ring-red-500/50'
                    : 'border-slate-700 focus:ring-indigo-500'
                }`}
              />
              {getFieldError('stock') && (
                <p className="text-[11px] text-red-400 mt-1">{getFieldError('stock')}</p>
              )}
            </div>
          </div>

          {/* Image Selection & URL */}
          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1 flex items-center justify-between">
              <span>Image URL</span>
              <span className="text-[11px] text-slate-400">Select preset or enter URL</span>
            </label>
            <div className="flex space-x-2">
              <input
                type="url"
                value={imageUrl}
                onChange={(e) => setImageUrl(e.target.value)}
                placeholder="https://images.unsplash.com/..."
                className="flex-1 px-3 py-2 rounded-xl bg-slate-800 border border-slate-700 text-xs text-white focus:outline-hidden focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            {/* Image Presets */}
            <div className="flex items-center space-x-2 mt-2 overflow-x-auto pb-1">
              <span className="text-[10px] text-slate-400 flex items-center gap-1 shrink-0">
                <ImageIcon className="w-3 h-3" /> Quick Presets:
              </span>
              {PRESET_IMAGES.map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => setImageUrl(preset.url)}
                  className={`px-2 py-0.5 rounded-lg text-[10px] border transition whitespace-nowrap ${
                    imageUrl === preset.url
                      ? 'bg-indigo-600/30 border-indigo-500 text-indigo-300'
                      : 'bg-slate-800 border-slate-700 text-slate-400 hover:text-white'
                  }`}
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>

          {/* Featured Checkbox */}
          <div className="flex items-center space-x-2 bg-slate-800/40 p-3 rounded-xl border border-slate-800">
            <input
              type="checkbox"
              id="isFeatured"
              checked={isFeatured}
              onChange={(e) => setIsFeatured(e.target.checked)}
              className="w-4 h-4 rounded text-indigo-600 focus:ring-indigo-500 bg-slate-900 border-slate-700"
            />
            <label htmlFor="isFeatured" className="text-xs text-slate-200 cursor-pointer font-medium">
              Mark as Featured Product (Highlights product on catalog dashboard)
            </label>
          </div>

          {/* Tags */}
          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1">Tags</label>
            <div className="flex space-x-2">
              <input
                type="text"
                value={tagInput}
                onChange={(e) => setTagInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddTag();
                  }
                }}
                placeholder="Type tag and press enter or click Add"
                className="flex-1 px-3 py-1.5 rounded-xl bg-slate-800 border border-slate-700 text-xs text-white focus:outline-hidden"
              />
              <button
                type="button"
                onClick={handleAddTag}
                className="px-3 py-1.5 bg-slate-800 border border-slate-700 hover:bg-slate-700 text-xs rounded-xl text-slate-200"
              >
                Add Tag
              </button>
            </div>
            {tags.length > 0 && (
              <div className="flex flex-wrap gap-1.5 mt-2">
                {tags.map((tag) => (
                  <span
                    key={tag}
                    className="bg-indigo-500/10 border border-indigo-500/20 text-indigo-300 text-[11px] px-2 py-0.5 rounded-lg flex items-center space-x-1"
                  >
                    <span>#{tag}</span>
                    <button
                      type="button"
                      onClick={() => handleRemoveTag(tag)}
                      className="hover:text-red-400"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                ))}
              </div>
            )}
          </div>

          {/* Specifications / Attributes */}
          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-xs font-medium text-slate-300">
                Custom Specs & Attributes
              </label>
              <button
                type="button"
                onClick={handleAddAttribute}
                className="text-xs text-indigo-400 hover:text-indigo-300 flex items-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" /> Add Attribute
              </button>
            </div>

            <div className="space-y-2">
              {attributes.map((attr, idx) => (
                <div key={idx} className="flex items-center space-x-2">
                  <input
                    type="text"
                    value={attr.key}
                    onChange={(e) => handleAttributeChange(idx, 'key', e.target.value)}
                    placeholder="Key (e.g. Battery)"
                    className="w-1/3 px-3 py-1.5 rounded-xl bg-slate-800 border border-slate-700 text-xs text-white"
                  />
                  <input
                    type="text"
                    value={attr.value}
                    onChange={(e) => handleAttributeChange(idx, 'value', e.target.value)}
                    placeholder="Value (e.g. 20 hours)"
                    className="flex-1 px-3 py-1.5 rounded-xl bg-slate-800 border border-slate-700 text-xs text-white"
                  />
                  <button
                    type="button"
                    onClick={() => handleRemoveAttribute(idx)}
                    className="p-1.5 text-slate-500 hover:text-red-400"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* Form Actions */}
          <div className="flex items-center justify-end space-x-3 pt-4 border-t border-slate-800">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-medium text-slate-300 transition"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-xs font-medium text-white shadow-lg transition flex items-center space-x-2"
            >
              {submitting ? (
                <span>Validating & Saving...</span>
              ) : (
                <span>{mode === 'create' ? 'Create Product' : 'Save Changes'}</span>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

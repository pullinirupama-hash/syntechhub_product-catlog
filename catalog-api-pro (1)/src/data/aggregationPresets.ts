import { AggregationPreset } from '../types';

export const AGGREGATION_PRESETS: AggregationPreset[] = [
  {
    id: 'category_revenue',
    title: 'Category Revenue & Stock Breakdown',
    category: 'Analytics',
    description: 'Groups products by category, computes total stock, total inventory value, average price, and product count.',
    pipeline: [
      {
        $group: {
          _id: '$category',
          totalProducts: { $count: {} },
          totalStock: { $sum: '$stock' },
          avgPrice: { $avg: '$price' },
          minPrice: { $min: '$price' },
          maxPrice: { $max: '$price' }
        }
      },
      {
        $sort: { totalProducts: -1 }
      },
      {
        $project: {
          category: '$_id',
          totalProducts: 1,
          totalStock: 1,
          avgPrice: 1,
          minPrice: 1,
          maxPrice: 1
        }
      }
    ]
  },
  {
    id: 'price_buckets',
    title: 'Price Range Histogram ($bucket)',
    category: 'Distribution',
    description: 'Buckets products into price ranges ($0-50, $50-150, $150-300, $300-1000) to inspect price distribution.',
    pipeline: [
      {
        $bucket: {
          groupBy: '$price',
          boundaries: [0, 50, 150, 300, 1000],
          default: 'Premium ($1000+)',
          output: {
            count: { $sum: 1 }
          }
        }
      }
    ]
  },
  {
    id: 'low_stock_alert',
    title: 'Low Stock Alert ($match & $sort)',
    category: 'Inventory',
    description: 'Filters products with stock less than 20 items, sorted by stock ascending.',
    pipeline: [
      {
        $match: {
          stock: { $lt: 20 }
        }
      },
      {
        $sort: { stock: 1 }
      },
      {
        $project: {
          name: 1,
          category: 1,
          price: 1,
          stock: 1,
          sku: 1
        }
      }
    ]
  },
  {
    id: 'category_facets',
    title: 'Multi-Facet Catalog Search ($facet)',
    category: 'Advanced',
    description: 'Executes parallel sub-pipelines to retrieve category breakdown, top rated items, and price stats in a single query.',
    pipeline: [
      {
        $facet: {
          categoriesCount: [
            { $group: { _id: '$category', count: { $sum: 1 } } },
            { $sort: { count: -1 } }
          ],
          topRatedItems: [
            { $match: { rating: { $gte: 4.7 } } },
            { $sort: { rating: -1 } },
            { $limit: 4 },
            { $project: { name: 1, category: 1, price: 1, rating: 1 } }
          ],
          priceStats: [
            {
              $group: {
                _id: null,
                avgPrice: { $avg: '$price' },
                minPrice: { $min: '$price' },
                maxPrice: { $max: '$price' }
              }
            }
          ]
        }
      }
    ]
  },
  {
    id: 'tag_frequency',
    title: 'Tag Unwind & Popularity ($unwind)',
    category: 'SEO & Tags',
    description: 'Unwinds product tags array and calculates the most frequently used tags across all products.',
    pipeline: [
      {
        $unwind: '$tags'
      },
      {
        $group: {
          _id: '$tags',
          productCount: { $sum: 1 },
          avgRating: { $avg: '$rating' }
        }
      },
      {
        $sort: { productCount: -1 }
      },
      {
        $limit: 10
      }
    ]
  }
];

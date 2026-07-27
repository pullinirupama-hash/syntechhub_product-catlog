import React, { useState } from 'react';
import {
  Terminal,
  Send,
  Copy,
  Check,
  Code,
  ShieldCheck,
  Sparkles,
  HelpCircle,
  FileText
} from 'lucide-react';
import { getAuthToken } from '../lib/apiClient';

interface EndpointPreset {
  method: 'GET' | 'POST' | 'PUT' | 'DELETE';
  url: string;
  title: string;
  description: string;
  body?: string;
}

const API_PRESETS: EndpointPreset[] = [
  {
    method: 'GET',
    url: '/api/products?page=1&limit=5&category=Electronics&sortBy=price&sortOrder=asc',
    title: 'GET /api/products (Paginated & Filtered)',
    description: 'Fetch catalog with pagination, category filter, and sorting.'
  },
  {
    method: 'GET',
    url: '/api/products/prod_101',
    title: 'GET /api/products/:id',
    description: 'Fetch single product details by ID.'
  },
  {
    method: 'POST',
    url: '/api/products',
    title: 'POST /api/products (Secured Creation)',
    description: 'Create new product in catalog. Requires Admin or Editor token.',
    body: JSON.stringify(
      {
        sku: 'NEW-AUDIO-808',
        name: 'AeroPulse True Wireless Earbuds',
        description: 'Noise canceling wireless earbuds with studio sound and 24h battery.',
        category: 'Audio & Wearables',
        price: 89.99,
        originalPrice: 109.99,
        stock: 30,
        tags: ['wireless', 'earbuds', 'audio'],
        imageUrl:
          'https://images.unsplash.com/photo-1590658268037-6bf12165a8df?auto=format&fit=crop&w=800&q=80',
        isFeatured: true
      },
      null,
      2
    )
  },
  {
    method: 'POST',
    url: '/api/products/aggregate',
    title: 'POST /api/products/aggregate (MongoDB Pipeline)',
    description: 'Execute MongoDB aggregation pipeline ($group total stock and products by category).',
    body: JSON.stringify(
      {
        pipeline: [
          {
            $group: {
              _id: '$category',
              totalProducts: { $count: {} },
              totalStock: { $sum: '$stock' },
              avgPrice: { $avg: '$price' }
            }
          },
          { $sort: { totalProducts: -1 } }
        ]
      },
      null,
      2
    )
  },
  {
    method: 'GET',
    url: '/api/categories',
    title: 'GET /api/categories',
    description: 'Fetch category stock summary using MongoDB $group pipeline.'
  },
  {
    method: 'GET',
    url: '/api/stats/summary',
    title: 'GET /api/stats/summary',
    description: 'Fetch high-level catalog statistics calculated via $facet.'
  },
  {
    method: 'POST',
    url: '/api/auth/login',
    title: 'POST /api/auth/login',
    description: 'Authenticate user role to obtain Bearer Token.',
    body: JSON.stringify({ role: 'admin' }, null, 2)
  }
];

export const ApiPlayground: React.FC = () => {
  const [method, setMethod] = useState<'GET' | 'POST' | 'PUT' | 'DELETE'>('GET');
  const [url, setUrl] = useState('/api/products?page=1&limit=5');
  const [requestBody, setRequestBody] = useState('');
  const [authToken, setAuthTokenState] = useState(getAuthToken());

  const [loading, setLoading] = useState(false);
  const [responseStatus, setResponseStatus] = useState<number | null>(null);
  const [responseTime, setResponseTime] = useState<number | null>(null);
  const [responseHeaders, setResponseHeaders] = useState<Record<string, string>>({});
  const [responseBody, setResponseBody] = useState<string>('');
  const [copiedCurl, setCopiedCurl] = useState(false);

  const handleSelectPreset = (preset: EndpointPreset) => {
    setMethod(preset.method);
    setUrl(preset.url);
    setRequestBody(preset.body || '');
  };

  const handleSendRequest = async () => {
    setLoading(true);
    setResponseStatus(null);
    setResponseTime(null);
    setResponseBody('');

    const startTime = performance.now();
    const headers: Record<string, string> = {
      'Content-Type': 'application/json'
    };

    if (authToken) {
      headers['Authorization'] = `Bearer ${authToken}`;
    }

    try {
      const fetchOptions: RequestInit = {
        method,
        headers
      };

      if ((method === 'POST' || method === 'PUT') && requestBody.trim()) {
        fetchOptions.body = requestBody;
      }

      const res = await fetch(url, fetchOptions);
      const duration = Number((performance.now() - startTime).toFixed(2));

      setResponseStatus(res.status);
      setResponseTime(duration);

      const resHeadersObj: Record<string, string> = {};
      res.headers.forEach((val, key) => {
        resHeadersObj[key] = val;
      });
      setResponseHeaders(resHeadersObj);

      const json = await res.json();
      setResponseBody(JSON.stringify(json, null, 2));
    } catch (err: any) {
      setResponseStatus(500);
      setResponseBody(
        JSON.stringify(
          {
            success: false,
            error: err.message || 'Failed to make API request'
          },
          null,
          2
        )
      );
    } finally {
      setLoading(false);
    }
  };

  const generateCurl = () => {
    let curl = `curl -X ${method} "${window.location.origin}${url}" \\\n  -H "Content-Type: application/json"`;
    if (authToken) {
      curl += ` \\\n  -H "Authorization: Bearer ${authToken}"`;
    }
    if ((method === 'POST' || method === 'PUT') && requestBody) {
      const singleLineBody = requestBody.replace(/\n/g, ' ');
      curl += ` \\\n  -d '${singleLineBody}'`;
    }
    return curl;
  };

  const handleCopyCurl = () => {
    navigator.clipboard.writeText(generateCurl());
    setCopiedCurl(true);
    setTimeout(() => setCopiedCurl(false), 2000);
  };

  return (
    <div className="space-y-6 pb-12">
      
      {/* Overview Card */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-lg space-y-3">
        <div className="flex items-center space-x-2">
          <Terminal className="w-5 h-5 text-indigo-400" />
          <h2 className="text-lg font-bold text-white">Interactive REST API Playground</h2>
        </div>
        <p className="text-xs text-slate-400 max-w-3xl">
          Test product catalog endpoints directly with query params, headers, authentication tokens, and request payloads. Generate live cURL commands and inspect full JSON response schemas.
        </p>

        {/* Preset Endpoints Bar */}
        <div className="pt-3 border-t border-slate-800">
          <span className="text-[11px] font-medium text-slate-400 uppercase tracking-wider block mb-2">
            Quick Preset Endpoints:
          </span>
          <div className="flex overflow-x-auto space-x-2 pb-1 scrollbar-none">
            {API_PRESETS.map((p, idx) => (
              <button
                key={idx}
                onClick={() => handleSelectPreset(p)}
                className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded-xl text-xs font-medium text-slate-300 whitespace-nowrap flex items-center space-x-2 transition"
              >
                <span
                  className={`text-[10px] font-bold font-mono px-1.5 py-0.2 rounded ${
                    p.method === 'GET'
                      ? 'bg-emerald-500/20 text-emerald-300'
                      : p.method === 'POST'
                      ? 'bg-blue-500/20 text-blue-300'
                      : p.method === 'PUT'
                      ? 'bg-amber-500/20 text-amber-300'
                      : 'bg-red-500/20 text-red-300'
                  }`}
                >
                  {p.method}
                </span>
                <span>{p.title}</span>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Main Request Builder Panel */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-lg space-y-4">
        
        {/* Method & URL Input Bar */}
        <div className="flex flex-col sm:flex-row items-stretch gap-2">
          <select
            value={method}
            onChange={(e) => setMethod(e.target.value as any)}
            className="bg-slate-800 border border-slate-700 text-white font-bold text-xs px-3 py-2.5 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-indigo-500"
          >
            <option value="GET">GET</option>
            <option value="POST">POST</option>
            <option value="PUT">PUT</option>
            <option value="DELETE">DELETE</option>
          </select>

          <input
            type="text"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder="/api/products?page=1&limit=10"
            className="flex-1 bg-slate-950 font-mono text-xs text-emerald-400 px-4 py-2.5 border border-slate-800 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-indigo-500"
          />

          <button
            onClick={handleSendRequest}
            disabled={loading}
            className="px-6 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold rounded-xl shadow-lg flex items-center justify-center space-x-2 transition disabled:opacity-50"
          >
            <Send className="w-4 h-4" />
            <span>{loading ? 'Sending...' : 'Send Request'}</span>
          </button>
        </div>

        {/* Auth Header Config */}
        <div className="bg-slate-950 p-3 rounded-xl border border-slate-800/80 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
          <div className="flex items-center space-x-2 text-slate-300">
            <ShieldCheck className="w-4 h-4 text-indigo-400" />
            <span className="font-semibold">Authorization Bearer Token:</span>
          </div>
          <input
            type="text"
            value={authToken}
            onChange={(e) => setAuthTokenState(e.target.value)}
            placeholder="token_admin_secret_key"
            className="bg-slate-900 border border-slate-800 rounded-lg px-3 py-1 font-mono text-xs text-indigo-300 flex-1 max-w-md focus:outline-hidden"
          />
        </div>

        {/* Request Body JSON Editor (for POST / PUT) */}
        {(method === 'POST' || method === 'PUT') && (
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-300 flex items-center space-x-1.5">
              <Code className="w-4 h-4 text-indigo-400" />
              <span>JSON Request Payload</span>
            </label>
            <textarea
              rows={8}
              value={requestBody}
              onChange={(e) => setRequestBody(e.target.value)}
              placeholder='{\n  "name": "Product Name",\n  "price": 99.99\n}'
              className="w-full bg-slate-950 font-mono text-xs text-slate-200 p-4 rounded-xl border border-slate-800 focus:outline-hidden focus:ring-2 focus:ring-indigo-500"
            />
          </div>
        )}
      </div>

      {/* Response Display Section */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-lg space-y-4">
        
        {/* Response Header Status */}
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <div className="flex items-center space-x-3">
            <h3 className="text-sm font-bold text-white">API Response Output</h3>
            {responseStatus && (
              <span
                className={`px-2.5 py-0.5 rounded-full font-mono text-xs font-bold border ${
                  responseStatus >= 200 && responseStatus < 300
                    ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30'
                    : responseStatus === 400
                    ? 'bg-amber-500/20 text-amber-400 border-amber-500/30'
                    : 'bg-red-500/20 text-red-400 border-red-500/30'
                }`}
              >
                HTTP {responseStatus}
              </span>
            )}
            {responseTime !== null && (
              <span className="text-xs text-slate-400 font-mono">
                Duration: <strong className="text-emerald-400">{responseTime} ms</strong>
              </span>
            )}
          </div>

          <button
            onClick={handleCopyCurl}
            className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl text-xs font-medium border border-slate-700 flex items-center space-x-1.5 transition"
            title="Copy cURL command to clipboard"
          >
            {copiedCurl ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-400" />
                <span className="text-emerald-400">cURL Copied</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" />
                <span>Copy cURL</span>
              </>
            )}
          </button>
        </div>

        {/* Response Body Pre Code block */}
        {responseBody ? (
          <pre className="bg-slate-950 p-4 rounded-xl text-xs font-mono text-emerald-400 border border-slate-800 overflow-x-auto max-h-96">
            {responseBody}
          </pre>
        ) : (
          <div className="py-12 text-center text-slate-500 text-xs">
            Send a request to see HTTP response body & headers.
          </div>
        )}
      </div>
    </div>
  );
};

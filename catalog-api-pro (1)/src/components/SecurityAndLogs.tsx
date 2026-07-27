import React, { useState, useEffect } from 'react';
import {
  ShieldCheck,
  Activity,
  Key,
  CheckCircle2,
  XCircle,
  Clock,
  RefreshCw,
  Search,
  Lock,
  FileJson,
  AlertTriangle,
  Server
} from 'lucide-react';
import { ApiLog, UserRole } from '../types';
import { catalogApi } from '../lib/apiClient';

interface SecurityAndLogsProps {
  userRole: UserRole;
  onRoleChange: (role: 'admin' | 'editor' | 'viewer') => void;
}

export const SecurityAndLogs: React.FC<SecurityAndLogsProps> = ({ userRole, onRoleChange }) => {
  const [logs, setLogs] = useState<ApiLog[]>([]);
  const [loadingLogs, setLoadingLogs] = useState(false);
  const [logSearch, setLogSearch] = useState('');

  const fetchLogs = async () => {
    setLoadingLogs(true);
    const res = await catalogApi.getLogs();
    setLoadingLogs(false);
    if (res.success && res.data) {
      setLogs(res.data);
    }
  };

  useEffect(() => {
    fetchLogs();
    const interval = setInterval(fetchLogs, 4000);
    return () => clearInterval(interval);
  }, []);

  const filteredLogs = logs.filter(
    (l) =>
      l.path.toLowerCase().includes(logSearch.toLowerCase()) ||
      l.method.toLowerCase().includes(logSearch.toLowerCase()) ||
      l.role.toLowerCase().includes(logSearch.toLowerCase()) ||
      String(l.statusCode).includes(logSearch)
  );

  return (
    <div className="space-y-6 pb-12">
      
      {/* Intro Security Header */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-lg space-y-2">
        <div className="flex items-center space-x-2">
          <ShieldCheck className="w-5 h-5 text-indigo-400" />
          <h2 className="text-lg font-bold text-white">API Security, Input Validation & Request Logs</h2>
        </div>
        <p className="text-xs text-slate-400 max-w-3xl">
          Overview of security features, Zod input validation schemas, role-based access control, rate limiting, and real-time HTTP server access logs.
        </p>
      </div>

      {/* Security Pillars Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        
        {/* 1. Input Validation */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-lg space-y-2">
          <div className="flex items-center space-x-2 text-emerald-400">
            <FileJson className="w-5 h-5" />
            <h3 className="font-bold text-sm text-white">Zod Input Validation</h3>
          </div>
          <p className="text-xs text-slate-400 leading-relaxed">
            All input query params and POST/PUT request bodies are validated strictly with Zod schemas. Invalid types, negative prices, or missing fields immediately return 400 Bad Request with field error paths.
          </p>
        </div>

        {/* 2. Authentication & Roles */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-lg space-y-2">
          <div className="flex items-center space-x-2 text-indigo-400">
            <Lock className="w-5 h-5" />
            <h3 className="font-bold text-sm text-white">Bearer Auth & Roles</h3>
          </div>
          <p className="text-xs text-slate-400 leading-relaxed">
            API routes enforce authentication via <code className="text-indigo-300">Authorization: Bearer</code> headers. <strong className="text-white">Admin</strong> can create, update, delete; <strong className="text-white">Editor</strong> can create/update; <strong className="text-white">Viewer</strong> is read-only.
          </p>
        </div>

        {/* 3. Rate Limiting & Headers */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-lg space-y-2">
          <div className="flex items-center space-x-2 text-blue-400">
            <Server className="w-5 h-5" />
            <h3 className="font-bold text-sm text-white">Security Headers & Limits</h3>
          </div>
          <p className="text-xs text-slate-400 leading-relaxed">
            Server emits security headers (<code className="text-blue-300">X-Content-Type-Options</code>, <code className="text-blue-300">X-Frame-Options</code>, <code className="text-blue-300">X-RateLimit-Limit</code>) and sanitizes search strings against XSS attacks.
          </p>
        </div>
      </div>

      {/* Role Testing Console */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-lg space-y-4">
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <div className="flex items-center space-x-2">
            <Key className="w-5 h-5 text-indigo-400" />
            <h3 className="font-bold text-sm text-white">Active Role & Authorization Token Simulator</h3>
          </div>
          <span className="text-xs font-mono text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-full border border-emerald-500/20">
            Current: {userRole.name} ({userRole.role})
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          
          {/* Admin Role Button */}
          <button
            onClick={() => onRoleChange('admin')}
            className={`p-4 rounded-xl border text-left transition flex flex-col justify-between ${
              userRole.role === 'admin'
                ? 'bg-indigo-600/20 border-indigo-500 text-white'
                : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-white'
            }`}
          >
            <div>
              <div className="flex items-center justify-between">
                <span className="font-bold text-sm">System Admin</span>
                <span className="text-[10px] font-mono bg-indigo-500/20 text-indigo-300 px-1.5 py-0.5 rounded">
                  FULL ACCESS
                </span>
              </div>
              <p className="text-xs mt-1 text-slate-400">
                Full CRUD permissions including DELETE endpoint execution.
              </p>
            </div>
            <code className="text-[10px] font-mono text-indigo-300 mt-3 block">
              Bearer token_admin_secret_key
            </code>
          </button>

          {/* Editor Role Button */}
          <button
            onClick={() => onRoleChange('editor')}
            className={`p-4 rounded-xl border text-left transition flex flex-col justify-between ${
              userRole.role === 'editor'
                ? 'bg-blue-600/20 border-blue-500 text-white'
                : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-white'
            }`}
          >
            <div>
              <div className="flex items-center justify-between">
                <span className="font-bold text-sm">Catalog Editor</span>
                <span className="text-[10px] font-mono bg-blue-500/20 text-blue-300 px-1.5 py-0.5 rounded">
                  CREATE & EDIT
                </span>
              </div>
              <p className="text-xs mt-1 text-slate-400">
                Can add and edit products. Delete requests will return 403 Forbidden.
              </p>
            </div>
            <code className="text-[10px] font-mono text-blue-300 mt-3 block">
              Bearer token_editor_secret_key
            </code>
          </button>

          {/* Viewer Role Button */}
          <button
            onClick={() => onRoleChange('viewer')}
            className={`p-4 rounded-xl border text-left transition flex flex-col justify-between ${
              userRole.role === 'viewer'
                ? 'bg-slate-800 border-slate-600 text-white'
                : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-white'
            }`}
          >
            <div>
              <div className="flex items-center justify-between">
                <span className="font-bold text-sm">Guest Viewer</span>
                <span className="text-[10px] font-mono bg-slate-800 text-slate-300 px-1.5 py-0.5 rounded">
                  READ ONLY
                </span>
              </div>
              <p className="text-xs mt-1 text-slate-400">
                Read-only access. Write operations (POST/PUT/DELETE) return 401/403 errors.
              </p>
            </div>
            <code className="text-[10px] font-mono text-slate-400 mt-3 block">
              Bearer token_viewer_secret_key
            </code>
          </button>
        </div>
      </div>

      {/* Live Server Access Logs */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-lg space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-3">
          <div className="flex items-center space-x-2">
            <Activity className="w-5 h-5 text-indigo-400" />
            <h3 className="font-bold text-sm text-white">Live Server HTTP Access Logs</h3>
            <span className="text-xs text-slate-400">({logs.length} logged requests)</span>
          </div>

          <div className="flex items-center space-x-2">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5" />
              <input
                type="text"
                value={logSearch}
                onChange={(e) => setLogSearch(e.target.value)}
                placeholder="Filter logs by status, route, role..."
                className="pl-8 pr-3 py-1.5 bg-slate-800 border border-slate-700 text-xs text-white rounded-xl focus:outline-hidden"
              />
            </div>

            <button
              onClick={fetchLogs}
              className="p-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl text-xs border border-slate-700 transition"
              title="Refresh Logs"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loadingLogs ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </div>

        {/* Logs Table */}
        <div className="overflow-x-auto rounded-xl border border-slate-800">
          <table className="w-full text-left text-xs text-slate-300">
            <thead className="bg-slate-950 text-slate-400 uppercase text-[10px] tracking-wider border-b border-slate-800">
              <tr>
                <th className="p-3">Time</th>
                <th className="p-3">Method</th>
                <th className="p-3">Path</th>
                <th className="p-3">Status</th>
                <th className="p-3">Latency</th>
                <th className="p-3">Role</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60 bg-slate-900/60 font-mono text-[11px]">
              {filteredLogs.length === 0 ? (
                <tr>
                  <td colSpan={6} className="p-8 text-center text-slate-500 font-sans">
                    No API request logs captured yet. Interact with the catalog or send requests in API Tester!
                  </td>
                </tr>
              ) : (
                filteredLogs.map((log) => (
                  <tr key={log.id} className="hover:bg-slate-800/40 transition">
                    <td className="p-3 text-slate-400">
                      {new Date(log.timestamp).toLocaleTimeString()}
                    </td>
                    <td className="p-3 font-bold">
                      <span
                        className={`px-1.5 py-0.5 rounded text-[10px] ${
                          log.method === 'GET'
                            ? 'bg-emerald-500/20 text-emerald-400'
                            : log.method === 'POST'
                            ? 'bg-blue-500/20 text-blue-400'
                            : log.method === 'PUT'
                            ? 'bg-amber-500/20 text-amber-400'
                            : 'bg-red-500/20 text-red-400'
                        }`}
                      >
                        {log.method}
                      </span>
                    </td>
                    <td className="p-3 text-slate-200">{log.path}</td>
                    <td className="p-3">
                      <span
                        className={`font-bold ${
                          log.statusCode >= 200 && log.statusCode < 300
                            ? 'text-emerald-400'
                            : log.statusCode === 400
                            ? 'text-amber-400'
                            : 'text-red-400'
                        }`}
                      >
                        {log.statusCode}
                      </span>
                    </td>
                    <td className="p-3 text-slate-400">{log.responseTimeMs} ms</td>
                    <td className="p-3 text-indigo-300 font-sans">{log.role}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

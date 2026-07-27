import React from 'react';
import {
  Package,
  Database,
  Terminal,
  ShieldCheck,
  User,
  Activity,
  Layers
} from 'lucide-react';
import { UserRole } from '../types';

interface HeaderProps {
  activeTab: 'catalog' | 'aggregation' | 'playground' | 'security';
  setActiveTab: (tab: 'catalog' | 'aggregation' | 'playground' | 'security') => void;
  userRole: UserRole;
  onRoleChange: (role: 'admin' | 'editor' | 'viewer') => void;
  totalProductsCount?: number;
}

export const Header: React.FC<HeaderProps> = ({
  activeTab,
  setActiveTab,
  userRole,
  onRoleChange,
  totalProductsCount = 0
}) => {
  return (
    <header className="bg-slate-900 border-b border-slate-800 text-white sticky top-0 z-40 shadow-md">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between py-3 gap-3">
          
          {/* Brand & App Title */}
          <div className="flex items-center space-x-3">
            <div className="bg-gradient-to-tr from-indigo-600 to-blue-500 p-2.5 rounded-xl text-white shadow-inner">
              <Package className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <h1 className="text-lg font-bold tracking-tight text-slate-100">
                  CatalogAPI Engine
                </h1>
                <span className="bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs px-2 py-0.5 rounded-full font-mono flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
                  REST v1.0
                </span>
              </div>
              <p className="text-xs text-slate-400">
                Product Catalog • Search • Pagination • MongoDB Aggregation • Validation
              </p>
            </div>
          </div>

          {/* Role Auth Selector */}
          <div className="flex items-center space-x-2 bg-slate-800/80 p-1.5 rounded-lg border border-slate-700/60 text-xs">
            <div className="flex items-center space-x-1 px-2 text-slate-400">
              <User className="w-3.5 h-3.5" />
              <span className="font-medium hidden sm:inline">API Role:</span>
            </div>
            <button
              onClick={() => onRoleChange('admin')}
              className={`px-2.5 py-1 rounded-md font-medium transition-all ${
                userRole.role === 'admin'
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'text-slate-300 hover:text-white hover:bg-slate-700/50'
              }`}
              title="Admin role: Full READ, CREATE, UPDATE, DELETE permissions"
            >
              Admin
            </button>
            <button
              onClick={() => onRoleChange('editor')}
              className={`px-2.5 py-1 rounded-md font-medium transition-all ${
                userRole.role === 'editor'
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'text-slate-300 hover:text-white hover:bg-slate-700/50'
              }`}
              title="Editor role: READ, CREATE, UPDATE permissions"
            >
              Editor
            </button>
            <button
              onClick={() => onRoleChange('viewer')}
              className={`px-2.5 py-1 rounded-md font-medium transition-all ${
                userRole.role === 'viewer'
                  ? 'bg-slate-600 text-white shadow-sm'
                  : 'text-slate-300 hover:text-white hover:bg-slate-700/50'
              }`}
              title="Viewer role: READ-ONLY permissions"
            >
              Viewer
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="flex overflow-x-auto space-x-1 border-t border-slate-800/80 pt-2 pb-1 scrollbar-none">
          <button
            onClick={() => setActiveTab('catalog')}
            className={`flex items-center space-x-2 px-3.5 py-2 rounded-lg text-xs sm:text-sm font-medium transition-colors whitespace-nowrap ${
              activeTab === 'catalog'
                ? 'bg-indigo-600/20 text-indigo-400 border border-indigo-500/30'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
            }`}
          >
            <Layers className="w-4 h-4" />
            <span>Product Catalog</span>
            <span className="ml-1 px-1.5 py-0.2 rounded-full text-[10px] bg-slate-800 text-slate-300 font-mono">
              {totalProductsCount}
            </span>
          </button>

          <button
            onClick={() => setActiveTab('aggregation')}
            className={`flex items-center space-x-2 px-3.5 py-2 rounded-lg text-xs sm:text-sm font-medium transition-colors whitespace-nowrap ${
              activeTab === 'aggregation'
                ? 'bg-indigo-600/20 text-indigo-400 border border-indigo-500/30'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
            }`}
          >
            <Database className="w-4 h-4" />
            <span>MongoDB Aggregation Lab</span>
          </button>

          <button
            onClick={() => setActiveTab('playground')}
            className={`flex items-center space-x-2 px-3.5 py-2 rounded-lg text-xs sm:text-sm font-medium transition-colors whitespace-nowrap ${
              activeTab === 'playground'
                ? 'bg-indigo-600/20 text-indigo-400 border border-indigo-500/30'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
            }`}
          >
            <Terminal className="w-4 h-4" />
            <span>REST API Tester</span>
          </button>

          <button
            onClick={() => setActiveTab('security')}
            className={`flex items-center space-x-2 px-3.5 py-2 rounded-lg text-xs sm:text-sm font-medium transition-colors whitespace-nowrap ${
              activeTab === 'security'
                ? 'bg-indigo-600/20 text-indigo-400 border border-indigo-500/30'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
            }`}
          >
            <ShieldCheck className="w-4 h-4" />
            <span>Security & API Logs</span>
            <span className="flex h-2 w-2 relative">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-indigo-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-indigo-500"></span>
            </span>
          </button>
        </div>
      </div>
    </header>
  );
};

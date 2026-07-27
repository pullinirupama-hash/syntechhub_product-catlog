import React, { useState, useEffect } from 'react';
import { Header } from './components/Header';
import { CatalogManager } from './components/CatalogManager';
import { AggregationLab } from './components/AggregationLab';
import { ApiPlayground } from './components/ApiPlayground';
import { SecurityAndLogs } from './components/SecurityAndLogs';
import { UserRole } from './types';
import { catalogApi, setAuthToken } from './lib/apiClient';

export default function App() {
  const [activeTab, setActiveTab] = useState<'catalog' | 'aggregation' | 'playground' | 'security'>(
    'catalog'
  );

  const [userRole, setUserRole] = useState<UserRole>({
    role: 'admin',
    name: 'System Administrator',
    token: 'token_admin_secret_key'
  });

  const [totalProducts, setTotalProducts] = useState<number>(0);

  const handleRoleChange = async (roleType: 'admin' | 'editor' | 'viewer') => {
    const res = await catalogApi.login(roleType);
    if (res.success && res.data) {
      setUserRole(res.data);
      setAuthToken(res.data.token);
    }
  };

  const refreshTotalCount = async () => {
    const res = await catalogApi.getStats();
    if (res.success && res.data) {
      setTotalProducts(res.data.totalProducts);
    }
  };

  useEffect(() => {
    refreshTotalCount();
  }, []);

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 font-sans selection:bg-indigo-500 selection:text-white flex flex-col">
      {/* Top Application Navigation */}
      <Header
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        userRole={userRole}
        onRoleChange={handleRoleChange}
        totalProductsCount={totalProducts}
      />

      {/* Main Workspace Body */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 pt-6">
        {activeTab === 'catalog' && (
          <CatalogManager userRole={userRole} onStatsUpdated={refreshTotalCount} />
        )}

        {activeTab === 'aggregation' && <AggregationLab />}

        {activeTab === 'playground' && <ApiPlayground />}

        {activeTab === 'security' && (
          <SecurityAndLogs userRole={userRole} onRoleChange={handleRoleChange} />
        )}
      </main>

      {/* Application Footer */}
      <footer className="bg-slate-900 border-t border-slate-800 text-slate-400 py-6 text-xs text-center mt-auto">
        <div className="max-w-7xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-3">
          <p>
            CatalogAPI Management & MongoDB Aggregation Engine • Built with Express, React & Tailwind CSS
          </p>
          <div className="flex items-center space-x-4 font-mono text-[11px] text-slate-400">
            <span>REST API v1.0</span>
            <span>•</span>
            <span>MongoDB Pipeline Engine</span>
            <span>•</span>
            <span>Zod Validation</span>
          </div>
        </div>
      </footer>
    </div>
  );
}

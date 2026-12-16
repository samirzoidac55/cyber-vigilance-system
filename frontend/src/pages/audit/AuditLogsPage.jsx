import { useState, useEffect, useCallback } from 'react';
import { ClipboardList, Search, ChevronLeft, ChevronRight, RefreshCw } from 'lucide-react';
import api from '../../services/api.js';
import { formatDate } from '../../utils/helpers.js';
import EmptyState from '../../components/common/EmptyState.jsx';
import { SkeletonRow } from '../../components/common/LoadingSpinner.jsx';

const ACTION_COLORS = {
  CREATE: 'bg-green-500/20 text-green-400',
  UPDATE: 'bg-violet-500/20 text-violet-400',
  DELETE: 'bg-red-500/20 text-red-400',
  LOGIN: 'bg-purple-500/20 text-purple-400',
  LOGOUT: 'bg-gray-500/20 text-gray-400',
  ASSIGN: 'bg-cyan-500/20 text-cyan-400',
  STATUS_CHANGE: 'bg-yellow-500/20 text-yellow-400',
  EXPORT: 'bg-orange-500/20 text-orange-400',
};

const ACTIONS = ['CREATE', 'UPDATE', 'DELETE', 'LOGIN', 'LOGOUT', 'ASSIGN', 'STATUS_CHANGE', 'EXPORT'];

export default function AuditLogsPage() {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0, limit: 20 });
  const [filters, setFilters] = useState({ action: '', userId: '', dateFrom: '', dateTo: '', search: '' });

  const fetchLogs = useCallback(async (page = 1) => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ page, limit: pagination.limit });
      if (filters.action) params.append('action', filters.action);
      if (filters.userId) params.append('userId', filters.userId);
      if (filters.dateFrom) params.append('dateFrom', filters.dateFrom);
      if (filters.dateTo) params.append('dateTo', filters.dateTo);
      if (filters.search) params.append('search', filters.search);
      const res = await api.get(`/audit?${params}`);
      setLogs(res.data.data || []);
      if (res.data.meta) setPagination(p => ({ ...p, ...res.data.meta, page }));
    } catch {}
    finally { setLoading(false); }
  }, [filters, pagination.limit]);

  useEffect(() => { fetchLogs(1); }, [filters]);

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-xl font-bold text-white">Journaux d'Audit</h1>
          <p className="text-sm text-gray-400 mt-0.5">{pagination.total} entrée(s) au total</p>
        </div>
        <button onClick={() => fetchLogs(pagination.page)} className="rounded-lg border border-gray-700/60 p-2 text-gray-400 hover:text-white transition-colors">
          <RefreshCw className="h-4 w-4" />
        </button>
      </div>

      {/* Filters */}
      <div className="rounded-xl border border-gray-700/60 bg-gray-800 p-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <div className="relative lg:col-span-2">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-500" />
            <input
              type="text"
              placeholder="Rechercher..."
              value={filters.search}
              onChange={e => setFilters(p => ({ ...p, search: e.target.value }))}
              className="w-full rounded-lg border border-gray-700/60 bg-gray-900 pl-9 pr-3 py-2 text-sm text-white placeholder-gray-600 focus:border-violet-500 focus:outline-none"
            />
          </div>
          <select
            value={filters.action}
            onChange={e => setFilters(p => ({ ...p, action: e.target.value }))}
            className="rounded-lg border border-gray-700/60 bg-gray-900 px-3 py-2 text-sm text-gray-300 focus:border-violet-500 focus:outline-none"
          >
            <option value="">Toutes les actions</option>
            {ACTIONS.map(a => <option key={a} value={a}>{a}</option>)}
          </select>
          <input
            type="date"
            value={filters.dateFrom}
            onChange={e => setFilters(p => ({ ...p, dateFrom: e.target.value }))}
            className="rounded-lg border border-gray-700/60 bg-gray-900 px-3 py-2 text-sm text-gray-300 focus:border-violet-500 focus:outline-none"
            placeholder="De"
          />
          <input
            type="date"
            value={filters.dateTo}
            onChange={e => setFilters(p => ({ ...p, dateTo: e.target.value }))}
            className="rounded-lg border border-gray-700/60 bg-gray-900 px-3 py-2 text-sm text-gray-300 focus:border-violet-500 focus:outline-none"
            placeholder="À"
          />
        </div>
        {(filters.action || filters.dateFrom || filters.dateTo || filters.search) && (
          <button
            onClick={() => setFilters({ action: '', userId: '', dateFrom: '', dateTo: '', search: '' })}
            className="mt-3 text-xs text-gray-500 hover:text-white transition-colors"
          >
            Réinitialiser les filtres ×
          </button>
        )}
      </div>

      {/* Table */}
      <div className="rounded-xl border border-gray-700/60 bg-gray-800 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-gray-700/60 bg-gray-700/50">
                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Horodatage</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Utilisateur</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Action</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider hidden md:table-cell">Cible</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider hidden lg:table-cell">Détails</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider hidden xl:table-cell">IP</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                Array.from({ length: 10 }).map((_, i) => (
                  <tr key={i} className="border-b border-gray-700/60/50">
                    <td colSpan={6}><SkeletonRow /></td>
                  </tr>
                ))
              ) : logs.length === 0 ? (
                <tr>
                  <td colSpan={6}>
                    <EmptyState title="Aucun journal" icon={ClipboardList} description="Aucune entrée de journal ne correspond aux critères." />
                  </td>
                </tr>
              ) : (
                logs.map((log, i) => (
                  <tr key={log._id || i} className="border-b border-gray-700/60/50 hover:bg-gray-700/40 transition-colors">
                    <td className="px-4 py-3 text-xs text-gray-400 whitespace-nowrap font-mono">
                      {formatDate(log.createdAt || log.timestamp)}
                    </td>
                    <td className="px-4 py-3">
                      <p className="text-sm text-gray-200">{log.user?.name || log.userName || '—'}</p>
                      <p className="text-xs text-gray-500">{log.user?.email || log.userEmail || ''}</p>
                    </td>
                    <td className="px-4 py-3">
                      <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${
                        ACTION_COLORS[log.action] || 'bg-gray-500/20 text-gray-400'
                      }`}>
                        {log.action}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-400 hidden md:table-cell">
                      {log.targetType ? (
                        <span>
                          <span className="text-gray-500 text-xs">{log.targetType}</span>
                          {log.targetId && <span className="ml-1 font-mono text-xs text-gray-600">{log.targetId.slice(-8)}</span>}
                        </span>
                      ) : '—'}
                    </td>
                    <td className="px-4 py-3 text-xs text-gray-500 max-w-xs truncate hidden lg:table-cell">
                      {log.details || log.description || '—'}
                    </td>
                    <td className="px-4 py-3 text-xs text-gray-500 font-mono hidden xl:table-cell">
                      {log.ipAddress || log.ip || '—'}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        {pagination.totalPages > 1 && (
          <div className="flex items-center justify-between border-t border-gray-700/60 px-4 py-3">
            <p className="text-xs text-gray-500">Page {pagination.page} sur {pagination.totalPages} — {pagination.total} entrées</p>
            <div className="flex gap-2">
              <button onClick={() => fetchLogs(pagination.page - 1)} disabled={pagination.page <= 1} className="flex items-center gap-1 rounded-lg border border-gray-700/60 px-3 py-1.5 text-sm text-gray-400 hover:text-white disabled:opacity-40 transition-colors">
                <ChevronLeft className="h-4 w-4" /> Précédent
              </button>
              <button onClick={() => fetchLogs(pagination.page + 1)} disabled={pagination.page >= pagination.totalPages} className="flex items-center gap-1 rounded-lg border border-gray-700/60 px-3 py-1.5 text-sm text-gray-400 hover:text-white disabled:opacity-40 transition-colors">
                Suivant <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

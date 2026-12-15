import { useState, useEffect, useCallback, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Search, Filter, Plus, Download, Trash2, Eye, UserCheck,
  RefreshCw, ChevronLeft, ChevronRight, AlertTriangle,
} from 'lucide-react';
import api from '../../services/api.js';
import { useSocket } from '../../context/SocketContext.jsx';
import SeverityBadge from '../../components/common/SeverityBadge.jsx';
import StatusBadge from '../../components/common/StatusBadge.jsx';
import { SkeletonRow } from '../../components/common/LoadingSpinner.jsx';
import EmptyState from '../../components/common/EmptyState.jsx';
import { formatDate, SEVERITY_LABELS, STATUS_LABELS } from '../../utils/helpers.js';

const SEVERITIES = ['CRITICAL', 'HIGH', 'MEDIUM', 'LOW', 'INFORMATIONAL'];
const STATUSES = ['NEW', 'IN_PROGRESS', 'RESOLVED', 'FALSE_POSITIVE'];
const CATEGORIES = ['INTRUSION', 'MALWARE', 'PHISHING', 'DDoS', 'ANOMALIE', 'EXFILTRATION', 'VULNERABILITY', 'AUTRE'];

export default function AlertsPage() {
  const [alerts, setAlerts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [pagination, setPagination] = useState({ page: 1, limit: 15, total: 0, totalPages: 1 });
  const [filters, setFilters] = useState({ severity: '', status: '', category: '', search: '', dateFrom: '', dateTo: '' });
  const [selected, setSelected] = useState([]);
  const [bulkStatus, setBulkStatus] = useState('');
  const [bulkLoading, setBulkLoading] = useState(false);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [newAlertIds, setNewAlertIds] = useState(new Set());
  const [analysts, setAnalysts] = useState([]);
  const { socket } = useSocket();
  const navigate = useNavigate();
  const tableRef = useRef(null);

  const fetchAlerts = useCallback(async (page = 1) => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ page, limit: pagination.limit });
      if (filters.severity) params.append('severity', filters.severity);
      if (filters.status) params.append('status', filters.status);
      if (filters.category) params.append('category', filters.category);
      if (filters.search) params.append('search', filters.search);
      if (filters.dateFrom) params.append('dateFrom', filters.dateFrom);
      if (filters.dateTo) params.append('dateTo', filters.dateTo);
      const res = await api.get(`/alerts?${params}`);
      setAlerts(res.data.data || []);
      if (res.data.meta) setPagination((p) => ({ ...p, ...res.data.meta, page }));
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [filters, pagination.limit]);

  const fetchAnalysts = useCallback(async () => {
    try {
      const res = await api.get('/users?role=SOC_ANALYST&limit=50');
      setAnalysts(res.data.data || []);
    } catch {}
  }, []);

  useEffect(() => { fetchAlerts(1); fetchAnalysts(); }, [filters]);

  useEffect(() => {
    if (!socket) return;
    const handleNewAlert = (data) => {
      setAlerts((prev) => {
        const alert = data.alert || data;
        setNewAlertIds((ids) => new Set([...ids, alert._id]));
        setTimeout(() => setNewAlertIds((ids) => { const n = new Set(ids); n.delete(alert._id); return n; }), 3000);
        return [alert, ...prev.slice(0, pagination.limit - 1)];
      });
    };
    socket.on('new_alert', handleNewAlert);
    return () => socket.off('new_alert', handleNewAlert);
  }, [socket, pagination.limit]);

  const handleFilterChange = (key, value) => {
    setFilters((prev) => ({ ...prev, [key]: value }));
  };

  const handleSelectAll = (e) => {
    setSelected(e.target.checked ? alerts.map((a) => a._id) : []);
  };

  const handleSelect = (id) => {
    setSelected((prev) => prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]);
  };

  const handleBulkUpdate = async () => {
    if (!bulkStatus || selected.length === 0) return;
    setBulkLoading(true);
    try {
      await api.patch('/alerts/bulk-status', { ids: selected, status: bulkStatus });
      setSelected([]);
      setBulkStatus('');
      fetchAlerts(pagination.page);
    } catch (err) {
      console.error(err);
    } finally {
      setBulkLoading(false);
    }
  };

  const handleDelete = async (id, e) => {
    e.stopPropagation();
    if (!confirm('Supprimer cette alerte ?')) return;
    try {
      await api.delete(`/alerts/${id}`);
      setAlerts((prev) => prev.filter((a) => a._id !== id));
    } catch (err) {
      console.error(err);
    }
  };

  const handleExportCSV = async () => {
    try {
      const res = await api.get('/alerts/export/csv', { responseType: 'blob' });
      const url = URL.createObjectURL(res.data);
      const a = document.createElement('a');
      a.href = url;
      a.download = `alertes_${new Date().toISOString().split('T')[0]}.csv`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="p-6 space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white">Alertes de Sécurité</h1>
          <p className="text-sm text-gray-400 mt-0.5">
            {pagination.total} alerte{pagination.total > 1 ? 's' : ''} au total
          </p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => fetchAlerts(pagination.page)}
            className="flex items-center gap-2 rounded-lg border border-[#243044] bg-[#111827] px-3 py-2 text-sm text-gray-400 hover:text-white transition-colors"
          >
            <RefreshCw className="h-4 w-4" />
          </button>
          <button
            onClick={handleExportCSV}
            className="flex items-center gap-2 rounded-lg border border-[#243044] bg-[#111827] px-3 py-2 text-sm text-gray-400 hover:text-white transition-colors"
          >
            <Download className="h-4 w-4" />
            <span className="hidden sm:inline">Exporter CSV</span>
          </button>
          <button
            onClick={() => setShowCreateModal(true)}
            className="flex items-center gap-2 rounded-lg bg-[#3B82F6] px-4 py-2 text-sm font-semibold text-white hover:bg-blue-500 transition-colors"
          >
            <Plus className="h-4 w-4" />
            <span className="hidden sm:inline">Créer une alerte</span>
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="rounded-xl border border-[#243044] bg-[#111827] p-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-6">
          <div className="relative xl:col-span-2">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-500" />
            <input
              type="text"
              placeholder="Rechercher..."
              value={filters.search}
              onChange={(e) => handleFilterChange('search', e.target.value)}
              className="w-full rounded-lg border border-[#243044] bg-[#080D16] pl-9 pr-3 py-2 text-sm text-white placeholder-gray-600 focus:border-[#3B82F6] focus:outline-none"
            />
          </div>
          <select
            value={filters.severity}
            onChange={(e) => handleFilterChange('severity', e.target.value)}
            className="rounded-lg border border-[#243044] bg-[#080D16] px-3 py-2 text-sm text-gray-300 focus:border-[#3B82F6] focus:outline-none"
          >
            <option value="">Toutes sévérités</option>
            {SEVERITIES.map((s) => <option key={s} value={s}>{SEVERITY_LABELS[s]}</option>)}
          </select>
          <select
            value={filters.status}
            onChange={(e) => handleFilterChange('status', e.target.value)}
            className="rounded-lg border border-[#243044] bg-[#080D16] px-3 py-2 text-sm text-gray-300 focus:border-[#3B82F6] focus:outline-none"
          >
            <option value="">Tous statuts</option>
            {STATUSES.map((s) => <option key={s} value={s}>{STATUS_LABELS[s]}</option>)}
          </select>
          <select
            value={filters.category}
            onChange={(e) => handleFilterChange('category', e.target.value)}
            className="rounded-lg border border-[#243044] bg-[#080D16] px-3 py-2 text-sm text-gray-300 focus:border-[#3B82F6] focus:outline-none"
          >
            <option value="">Toutes catégories</option>
            {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
          <input
            type="date"
            value={filters.dateFrom}
            onChange={(e) => handleFilterChange('dateFrom', e.target.value)}
            className="rounded-lg border border-[#243044] bg-[#080D16] px-3 py-2 text-sm text-gray-300 focus:border-[#3B82F6] focus:outline-none"
          />
        </div>
      </div>

      {/* Bulk actions */}
      {selected.length > 0 && (
        <div className="flex items-center gap-3 rounded-lg border border-blue-500/30 bg-blue-500/10 px-4 py-3">
          <span className="text-sm text-blue-400 font-medium">{selected.length} sélectionné(s)</span>
          <select
            value={bulkStatus}
            onChange={(e) => setBulkStatus(e.target.value)}
            className="rounded-lg border border-[#243044] bg-[#111827] px-3 py-1.5 text-sm text-gray-300 focus:border-[#3B82F6] focus:outline-none"
          >
            <option value="">Changer statut...</option>
            {STATUSES.map((s) => <option key={s} value={s}>{STATUS_LABELS[s]}</option>)}
          </select>
          <button
            onClick={handleBulkUpdate}
            disabled={!bulkStatus || bulkLoading}
            className="rounded-lg bg-blue-500/20 px-3 py-1.5 text-sm text-blue-400 hover:bg-blue-500/30 disabled:opacity-50 transition-colors"
          >
            {bulkLoading ? 'Application...' : 'Appliquer'}
          </button>
          <button
            onClick={() => setSelected([])}
            className="ml-auto text-xs text-gray-500 hover:text-gray-300 transition-colors"
          >
            Annuler
          </button>
        </div>
      )}

      {/* Table */}
      <div className="rounded-xl border border-[#243044] bg-[#111827] overflow-hidden" ref={tableRef}>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-[#243044] bg-[#0D1321]">
                <th className="px-4 py-3">
                  <input
                    type="checkbox"
                    checked={selected.length === alerts.length && alerts.length > 0}
                    onChange={handleSelectAll}
                    className="rounded border-[#243044] bg-[#080D16] accent-blue-500"
                  />
                </th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Sévérité</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Titre</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider hidden md:table-cell">Catégorie</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider hidden lg:table-cell">Hôte</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider hidden xl:table-cell">Source IP</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Statut</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider hidden lg:table-cell">Date</th>
                <th className="px-4 py-3 text-right text-xs font-semibold text-gray-500 uppercase tracking-wider">Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                Array.from({ length: 8 }).map((_, i) => (
                  <tr key={i} className="border-b border-[#243044]/50">
                    <td colSpan={9}><SkeletonRow /></td>
                  </tr>
                ))
              ) : alerts.length === 0 ? (
                <tr>
                  <td colSpan={9}>
                    <EmptyState
                      title="Aucune alerte trouvée"
                      description="Aucune alerte ne correspond à vos critères de recherche."
                      icon={AlertTriangle}
                    />
                  </td>
                </tr>
              ) : (
                alerts.map((alert) => (
                  <tr
                    key={alert._id}
                    onClick={() => navigate(`/alerts/${alert._id}`)}
                    className={`border-b border-[#243044]/50 hover:bg-[#1F2937] cursor-pointer transition-colors ${
                      newAlertIds.has(alert._id) ? 'alert-new-row' : ''
                    }`}
                  >
                    <td className="px-4 py-3" onClick={(e) => e.stopPropagation()}>
                      <input
                        type="checkbox"
                        checked={selected.includes(alert._id)}
                        onChange={() => handleSelect(alert._id)}
                        className="rounded border-[#243044] bg-[#080D16] accent-blue-500"
                      />
                    </td>
                    <td className="px-4 py-3">
                      <SeverityBadge severity={alert.severity} />
                    </td>
                    <td className="px-4 py-3">
                      <p className="text-sm font-medium text-gray-200 max-w-[200px] truncate">{alert.title}</p>
                    </td>
                    <td className="px-4 py-3 hidden md:table-cell">
                      <span className="rounded-full bg-[#1F2937] px-2 py-0.5 text-xs text-gray-400">
                        {alert.category || '—'}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-xs text-gray-400 font-mono hidden lg:table-cell">
                      {alert.hostname || '—'}
                    </td>
                    <td className="px-4 py-3 text-xs text-gray-400 font-mono hidden xl:table-cell">
                      {alert.sourceIp || '—'}
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge status={alert.status} />
                    </td>
                    <td className="px-4 py-3 text-xs text-gray-500 hidden lg:table-cell">
                      {formatDate(alert.createdAt)}
                    </td>
                    <td className="px-4 py-3" onClick={(e) => e.stopPropagation()}>
                      <div className="flex items-center justify-end gap-1">
                        <button
                          onClick={() => navigate(`/alerts/${alert._id}`)}
                          className="p-1.5 rounded-lg text-gray-500 hover:text-blue-400 hover:bg-blue-500/10 transition-colors"
                          title="Voir"
                        >
                          <Eye className="h-4 w-4" />
                        </button>
                        <button
                          onClick={(e) => handleDelete(alert._id, e)}
                          className="p-1.5 rounded-lg text-gray-500 hover:text-red-400 hover:bg-red-500/10 transition-colors"
                          title="Supprimer"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {pagination.totalPages > 1 && (
          <div className="flex items-center justify-between border-t border-[#243044] px-4 py-3">
            <p className="text-xs text-gray-500">
              Page {pagination.page} sur {pagination.totalPages} — {pagination.total} résultats
            </p>
            <div className="flex gap-2">
              <button
                onClick={() => fetchAlerts(pagination.page - 1)}
                disabled={pagination.page <= 1}
                className="flex items-center gap-1 rounded-lg border border-[#243044] px-3 py-1.5 text-sm text-gray-400 hover:text-white disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
              >
                <ChevronLeft className="h-4 w-4" />
                Précédent
              </button>
              <button
                onClick={() => fetchAlerts(pagination.page + 1)}
                disabled={pagination.page >= pagination.totalPages}
                className="flex items-center gap-1 rounded-lg border border-[#243044] px-3 py-1.5 text-sm text-gray-400 hover:text-white disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
              >
                Suivant
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Create Alert Modal */}
      {showCreateModal && (
        <CreateAlertModal
          onClose={() => setShowCreateModal(false)}
          onCreated={() => { setShowCreateModal(false); fetchAlerts(1); }}
        />
      )}
    </div>
  );
}

function CreateAlertModal({ onClose, onCreated }) {
  const [form, setForm] = useState({
    title: '', description: '', severity: 'MEDIUM', category: 'AUTRE',
    sourceIp: '', destinationIp: '', hostname: '', username: '',
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.title) { setError('Le titre est requis.'); return; }
    setLoading(true);
    try {
      await api.post('/alerts', form);
      onCreated();
    } catch (err) {
      setError(err.response?.data?.message || 'Erreur lors de la création.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
      <div className="w-full max-w-lg rounded-2xl border border-[#243044] bg-[#111827] shadow-2xl">
        <div className="flex items-center justify-between p-5 border-b border-[#243044]">
          <h2 className="text-lg font-semibold text-white">Créer une Alerte</h2>
          <button onClick={onClose} className="text-gray-500 hover:text-white transition-colors text-xl leading-none">&times;</button>
        </div>
        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          {error && <div className="rounded-lg bg-red-500/10 border border-red-500/30 px-3 py-2 text-sm text-red-400">{error}</div>}
          <div>
            <label className="block text-xs font-medium text-gray-400 mb-1.5">Titre *</label>
            <input
              value={form.title}
              onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
              className="w-full rounded-lg border border-[#243044] bg-[#080D16] px-3 py-2 text-sm text-white focus:border-[#3B82F6] focus:outline-none"
              placeholder="Titre de l'alerte"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-400 mb-1.5">Description</label>
            <textarea
              value={form.description}
              onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
              rows={3}
              className="w-full rounded-lg border border-[#243044] bg-[#080D16] px-3 py-2 text-sm text-white focus:border-[#3B82F6] focus:outline-none resize-none"
              placeholder="Description détaillée..."
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-gray-400 mb-1.5">Sévérité</label>
              <select
                value={form.severity}
                onChange={(e) => setForm((p) => ({ ...p, severity: e.target.value }))}
                className="w-full rounded-lg border border-[#243044] bg-[#080D16] px-3 py-2 text-sm text-white focus:border-[#3B82F6] focus:outline-none"
              >
                {['CRITICAL', 'HIGH', 'MEDIUM', 'LOW', 'INFORMATIONAL'].map((s) => (
                  <option key={s} value={s}>{SEVERITY_LABELS[s]}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-400 mb-1.5">Catégorie</label>
              <select
                value={form.category}
                onChange={(e) => setForm((p) => ({ ...p, category: e.target.value }))}
                className="w-full rounded-lg border border-[#243044] bg-[#080D16] px-3 py-2 text-sm text-white focus:border-[#3B82F6] focus:outline-none"
              >
                {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-gray-400 mb-1.5">IP Source</label>
              <input
                value={form.sourceIp}
                onChange={(e) => setForm((p) => ({ ...p, sourceIp: e.target.value }))}
                className="w-full rounded-lg border border-[#243044] bg-[#080D16] px-3 py-2 text-sm text-white font-mono focus:border-[#3B82F6] focus:outline-none"
                placeholder="192.168.1.1"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-400 mb-1.5">Hôte</label>
              <input
                value={form.hostname}
                onChange={(e) => setForm((p) => ({ ...p, hostname: e.target.value }))}
                className="w-full rounded-lg border border-[#243044] bg-[#080D16] px-3 py-2 text-sm text-white font-mono focus:border-[#3B82F6] focus:outline-none"
                placeholder="srv-web-01"
              />
            </div>
          </div>
          <div className="flex gap-3 pt-2">
            <button type="button" onClick={onClose} className="flex-1 rounded-lg border border-[#243044] py-2 text-sm text-gray-400 hover:text-white transition-colors">
              Annuler
            </button>
            <button
              type="submit"
              disabled={loading}
              className="flex-1 rounded-lg bg-[#3B82F6] py-2 text-sm font-semibold text-white hover:bg-blue-500 disabled:opacity-60 transition-colors"
            >
              {loading ? 'Création...' : 'Créer l\'alerte'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

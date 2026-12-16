import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Flame, Plus, Search, ChevronLeft, ChevronRight, AlertTriangle,
  RefreshCw, Clock,
} from 'lucide-react';
import api from '../../services/api.js';
import SeverityBadge from '../../components/common/SeverityBadge.jsx';
import StatusBadge from '../../components/common/StatusBadge.jsx';
import { formatDate, SEVERITY_LABELS, STATUS_LABELS, PRIORITY_COLORS } from '../../utils/helpers.js';
import EmptyState from '../../components/common/EmptyState.jsx';
import { SkeletonRow } from '../../components/common/LoadingSpinner.jsx';

const STATUSES = ['NEW', 'INVESTIGATING', 'CONTAINED', 'RESOLVED', 'CLOSED'];
const SEVERITIES = ['CRITICAL', 'HIGH', 'MEDIUM', 'LOW'];
const PRIORITIES = ['P1', 'P2', 'P3', 'P4'];

export default function IncidentsPage() {
  const [incidents, setIncidents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [pagination, setPagination] = useState({ page: 1, limit: 15, total: 0, totalPages: 1 });
  const [filters, setFilters] = useState({ status: '', severity: '', priority: '', search: '' });
  const [stats, setStats] = useState({});
  const [showCreateModal, setShowCreateModal] = useState(false);
  const navigate = useNavigate();

  const fetchIncidents = useCallback(async (page = 1) => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ page, limit: pagination.limit });
      if (filters.status) params.append('status', filters.status);
      if (filters.severity) params.append('severity', filters.severity);
      if (filters.priority) params.append('priority', filters.priority);
      if (filters.search) params.append('search', filters.search);
      const res = await api.get(`/incidents?${params}`);
      setIncidents(res.data.data || []);
      if (res.data.meta) setPagination(p => ({ ...p, ...res.data.meta, page }));
      if (res.data.stats) setStats(res.data.stats);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [filters, pagination.limit]);

  useEffect(() => { fetchIncidents(1); }, [filters]);

  const getSlaColor = (incident) => {
    if (!incident.slaDeadline) return 'text-gray-500';
    const diff = new Date(incident.slaDeadline) - Date.now();
    if (diff < 0) return 'text-red-400';
    if (diff < 2 * 3600000) return 'text-yellow-400';
    return 'text-green-400';
  };

  const getSlaText = (incident) => {
    if (!incident.slaDeadline) return '—';
    const diff = new Date(incident.slaDeadline) - Date.now();
    if (diff < 0) return 'Expiré';
    const h = Math.floor(diff / 3600000);
    const m = Math.floor((diff % 3600000) / 60000);
    if (h > 24) return `${Math.floor(h / 24)}j restants`;
    return `${h}h ${m}m`;
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-xl font-bold text-white">Incidents</h1>
          <p className="text-sm text-gray-400 mt-0.5">{pagination.total} incident(s) au total</p>
        </div>
        <div className="flex gap-2">
          <button onClick={() => fetchIncidents(pagination.page)} className="rounded-lg border border-gray-700/60 p-2 text-gray-400 hover:text-white transition-colors">
            <RefreshCw className="h-4 w-4" />
          </button>
          <button
            onClick={() => setShowCreateModal(true)}
            className="flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-violet-500 transition-colors"
          >
            <Plus className="h-4 w-4" />
            Créer un incident
          </button>
        </div>
      </div>

      {/* Stats Row */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          { label: 'Total', value: pagination.total, color: 'text-white' },
          { label: 'Nouveaux', value: stats.NEW || 0, color: 'text-violet-400' },
          { label: 'En investigation', value: stats.INVESTIGATING || 0, color: 'text-yellow-400' },
          { label: 'Résolus', value: stats.RESOLVED || 0, color: 'text-green-400' },
        ].map((s) => (
          <div key={s.label} className="rounded-xl border border-gray-700/60 bg-gray-800 p-4">
            <p className="text-xs text-gray-500">{s.label}</p>
            <p className={`text-2xl font-bold mt-1 ${s.color}`}>{s.value}</p>
          </div>
        ))}
      </div>

      {/* Filters */}
      <div className="rounded-xl border border-gray-700/60 bg-gray-800 p-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="relative sm:col-span-2 lg:col-span-1">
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
            value={filters.status}
            onChange={e => setFilters(p => ({ ...p, status: e.target.value }))}
            className="rounded-lg border border-gray-700/60 bg-gray-900 px-3 py-2 text-sm text-gray-300 focus:border-violet-500 focus:outline-none"
          >
            <option value="">Tous statuts</option>
            {STATUSES.map(s => <option key={s} value={s}>{STATUS_LABELS[s] || s}</option>)}
          </select>
          <select
            value={filters.severity}
            onChange={e => setFilters(p => ({ ...p, severity: e.target.value }))}
            className="rounded-lg border border-gray-700/60 bg-gray-900 px-3 py-2 text-sm text-gray-300 focus:border-violet-500 focus:outline-none"
          >
            <option value="">Toutes sévérités</option>
            {SEVERITIES.map(s => <option key={s} value={s}>{SEVERITY_LABELS[s]}</option>)}
          </select>
          <select
            value={filters.priority}
            onChange={e => setFilters(p => ({ ...p, priority: e.target.value }))}
            className="rounded-lg border border-gray-700/60 bg-gray-900 px-3 py-2 text-sm text-gray-300 focus:border-violet-500 focus:outline-none"
          >
            <option value="">Toutes priorités</option>
            {PRIORITIES.map(p => <option key={p} value={p}>{p}</option>)}
          </select>
        </div>
      </div>

      {/* Table */}
      <div className="rounded-xl border border-gray-700/60 bg-gray-800 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-gray-700/60 bg-gray-700/50">
                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Réf.</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Titre</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider hidden md:table-cell">Sévérité</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider hidden md:table-cell">Priorité</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Statut</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider hidden lg:table-cell">Assigné à</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider hidden lg:table-cell">SLA</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider hidden xl:table-cell">Date</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                Array.from({ length: 8 }).map((_, i) => (
                  <tr key={i} className="border-b border-gray-700/60/50">
                    <td colSpan={8}><SkeletonRow /></td>
                  </tr>
                ))
              ) : incidents.length === 0 ? (
                <tr>
                  <td colSpan={8}>
                    <EmptyState title="Aucun incident" description="Aucun incident ne correspond à vos critères." icon={Flame} />
                  </td>
                </tr>
              ) : (
                incidents.map(incident => (
                  <tr
                    key={incident._id}
                    onClick={() => navigate(`/incidents/${incident._id}`)}
                    className="border-b border-gray-700/60/50 hover:bg-gray-700/40 cursor-pointer transition-colors"
                  >
                    <td className="px-4 py-3 text-xs text-violet-400 font-mono font-medium">
                      {incident.reference || `INC-${incident._id?.slice(-6).toUpperCase()}`}
                    </td>
                    <td className="px-4 py-3 max-w-xs">
                      <p className="text-sm font-medium text-gray-200 truncate">{incident.title}</p>
                    </td>
                    <td className="px-4 py-3 hidden md:table-cell">
                      <SeverityBadge severity={incident.severity} />
                    </td>
                    <td className="px-4 py-3 hidden md:table-cell">
                      {incident.priority ? (
                        <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${PRIORITY_COLORS[incident.priority]?.bg || 'bg-gray-500/20'} ${PRIORITY_COLORS[incident.priority]?.text || 'text-gray-400'}`}>
                          {incident.priority}
                        </span>
                      ) : '—'}
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge status={incident.status} />
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-400 hidden lg:table-cell">
                      {incident.assignedTo?.name || <span className="text-gray-600">Non assigné</span>}
                    </td>
                    <td className={`px-4 py-3 text-xs font-medium hidden lg:table-cell ${getSlaColor(incident)}`}>
                      <span className="flex items-center gap-1">
                        <Clock className="h-3 w-3" />
                        {getSlaText(incident)}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-xs text-gray-500 hidden xl:table-cell">
                      {formatDate(incident.createdAt)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {pagination.totalPages > 1 && (
          <div className="flex items-center justify-between border-t border-gray-700/60 px-4 py-3">
            <p className="text-xs text-gray-500">Page {pagination.page} sur {pagination.totalPages}</p>
            <div className="flex gap-2">
              <button
                onClick={() => fetchIncidents(pagination.page - 1)}
                disabled={pagination.page <= 1}
                className="flex items-center gap-1 rounded-lg border border-gray-700/60 px-3 py-1.5 text-sm text-gray-400 hover:text-white disabled:opacity-40 transition-colors"
              >
                <ChevronLeft className="h-4 w-4" /> Précédent
              </button>
              <button
                onClick={() => fetchIncidents(pagination.page + 1)}
                disabled={pagination.page >= pagination.totalPages}
                className="flex items-center gap-1 rounded-lg border border-gray-700/60 px-3 py-1.5 text-sm text-gray-400 hover:text-white disabled:opacity-40 transition-colors"
              >
                Suivant <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}
      </div>

      {showCreateModal && (
        <CreateIncidentModal
          onClose={() => setShowCreateModal(false)}
          onCreated={() => { setShowCreateModal(false); fetchIncidents(1); }}
        />
      )}
    </div>
  );
}

function CreateIncidentModal({ onClose, onCreated }) {
  const [form, setForm] = useState({ title: '', description: '', severity: 'MEDIUM', priority: 'P3' });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.title) { setError('Le titre est requis.'); return; }
    setLoading(true);
    try {
      await api.post('/incidents', form);
      onCreated();
    } catch (err) {
      setError(err.response?.data?.message || 'Erreur lors de la création.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
      <div className="w-full max-w-md rounded-2xl border border-gray-700/60 bg-gray-800 shadow-2xl">
        <div className="flex items-center justify-between p-5 border-b border-gray-700/60">
          <h2 className="text-lg font-semibold text-white">Créer un Incident</h2>
          <button onClick={onClose} className="text-gray-500 hover:text-white text-xl leading-none">&times;</button>
        </div>
        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          {error && <div className="rounded-lg bg-red-500/10 border border-red-500/30 px-3 py-2 text-sm text-red-400">{error}</div>}
          <div>
            <label className="block text-xs font-medium text-gray-400 mb-1.5">Titre *</label>
            <input
              value={form.title}
              onChange={e => setForm(p => ({ ...p, title: e.target.value }))}
              className="w-full rounded-lg border border-gray-700/60 bg-gray-900 px-3 py-2 text-sm text-white focus:border-violet-500 focus:outline-none"
              placeholder="Titre de l'incident"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-400 mb-1.5">Description</label>
            <textarea
              value={form.description}
              onChange={e => setForm(p => ({ ...p, description: e.target.value }))}
              rows={3}
              className="w-full rounded-lg border border-gray-700/60 bg-gray-900 px-3 py-2 text-sm text-white focus:border-violet-500 focus:outline-none resize-none"
              placeholder="Description de l'incident..."
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-gray-400 mb-1.5">Sévérité</label>
              <select
                value={form.severity}
                onChange={e => setForm(p => ({ ...p, severity: e.target.value }))}
                className="w-full rounded-lg border border-gray-700/60 bg-gray-900 px-3 py-2 text-sm text-white focus:border-violet-500 focus:outline-none"
              >
                {SEVERITIES.map(s => <option key={s} value={s}>{SEVERITY_LABELS[s]}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-400 mb-1.5">Priorité</label>
              <select
                value={form.priority}
                onChange={e => setForm(p => ({ ...p, priority: e.target.value }))}
                className="w-full rounded-lg border border-gray-700/60 bg-gray-900 px-3 py-2 text-sm text-white focus:border-violet-500 focus:outline-none"
              >
                {PRIORITIES.map(p => <option key={p} value={p}>{p}</option>)}
              </select>
            </div>
          </div>
          <div className="flex gap-3 pt-2">
            <button type="button" onClick={onClose} className="flex-1 rounded-lg border border-gray-700/60 py-2 text-sm text-gray-400 hover:text-white transition-colors">
              Annuler
            </button>
            <button type="submit" disabled={loading} className="flex-1 rounded-lg bg-blue-600 py-2 text-sm font-semibold text-white hover:bg-violet-500 disabled:opacity-60 transition-colors">
              {loading ? 'Création...' : 'Créer'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

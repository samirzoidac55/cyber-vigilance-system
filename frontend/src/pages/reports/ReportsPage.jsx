import { useState, useEffect, useCallback } from 'react';
import { FileText, Download, RefreshCw, Calendar, Flame, ChevronLeft, ChevronRight } from 'lucide-react';
import api from '../../services/api.js';
import { formatDate, timeAgo } from '../../utils/helpers.js';

const REPORT_TYPES = [
  { id: 'daily', label: 'Quotidien' },
  { id: 'weekly', label: 'Hebdomadaire' },
  { id: 'incident', label: 'Incident' },
  { id: 'analyst', label: 'Activité Analyste' },
];

export default function ReportsPage() {
  const [activeTab, setActiveTab] = useState('daily');
  const [generating, setGenerating] = useState(false);
  const [pastReports, setPastReports] = useState([]);
  const [loadingReports, setLoadingReports] = useState(true);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1 });
  const [incidents, setIncidents] = useState([]);
  const [form, setForm] = useState({
    date: new Date().toISOString().split('T')[0],
    weekStart: new Date(Date.now() - 7 * 86400000).toISOString().split('T')[0],
    weekEnd: new Date().toISOString().split('T')[0],
    incidentId: '',
  });
  const [error, setError] = useState('');

  const fetchReports = useCallback(async (page = 1) => {
    setLoadingReports(true);
    try {
      const res = await api.get(`/reports?page=${page}&limit=10`);
      setPastReports(res.data.data || []);
      if (res.data.meta) setPagination(p => ({ ...p, ...res.data.meta, page }));
    } catch {}
    finally { setLoadingReports(false); }
  }, []);

  useEffect(() => {
    fetchReports();
    api.get('/incidents?limit=50&status=RESOLVED').then(r => setIncidents(r.data.data || [])).catch(() => {});
  }, [fetchReports]);

  const handleGenerate = async () => {
    setGenerating(true);
    setError('');
    try {
      const payload = { type: activeTab };
      if (activeTab === 'daily') payload.date = form.date;
      if (activeTab === 'weekly') { payload.startDate = form.weekStart; payload.endDate = form.weekEnd; }
      if (activeTab === 'incident') payload.incidentId = form.incidentId;

      const res = await api.post('/reports/generate', payload, { responseType: 'blob' });
      const contentType = res.headers['content-type'] || '';
      const isJson = contentType.includes('application/json');

      if (isJson) {
        const text = await res.data.text();
        const json = JSON.parse(text);
        setError(json.error?.message || 'Erreur lors de la génération du rapport.');
        return;
      }

      const url = URL.createObjectURL(res.data);
      const a = document.createElement('a');
      a.href = url;
      const ext = contentType.includes('pdf') ? 'pdf' : 'json';
      a.download = `rapport_${activeTab}_${new Date().toISOString().split('T')[0]}.${ext}`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      await fetchReports();
    } catch (err) {
      setError(err.response?.data?.message || 'Erreur lors de la génération du rapport.');
    } finally {
      setGenerating(false);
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
    } catch {}
  };

  const handleDownloadReport = async (report) => {
    try {
      const res = await api.get(`/reports/${report._id}/download`, { responseType: 'blob' });
      const url = URL.createObjectURL(res.data);
      const a = document.createElement('a');
      a.href = url;
      a.download = `rapport_${report._id}.pdf`;
      a.click();
      URL.revokeObjectURL(url);
    } catch {}
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-xl font-bold text-white">Rapports</h1>
          <p className="text-sm text-gray-400 mt-0.5">Génération et export de rapports de sécurité</p>
        </div>
        <button
          onClick={handleExportCSV}
          className="flex items-center gap-2 rounded-lg border border-gray-700/60 bg-gray-800 px-4 py-2 text-sm text-gray-400 hover:text-white transition-colors"
        >
          <Download className="h-4 w-4" /> Exporter CSV Alertes
        </button>
      </div>

      {/* Report generator */}
      <div className="rounded-xl border border-gray-700/60 bg-gray-800 p-5">
        <h3 className="text-sm font-semibold text-gray-300 mb-4">Générer un rapport</h3>

        {/* Tabs */}
        <div className="flex gap-2 mb-5">
          {REPORT_TYPES.map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`rounded-lg px-4 py-2 text-sm font-medium transition-colors ${
                activeTab === tab.id
                  ? 'bg-blue-600 text-white'
                  : 'border border-gray-700/60 text-gray-400 hover:text-white'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Form fields */}
        <div className="space-y-4">
          {activeTab === 'daily' && (
            <div>
              <label className="block text-xs font-medium text-gray-400 mb-1.5">
                <Calendar className="h-3.5 w-3.5 inline mr-1" /> Date du rapport
              </label>
              <input
                type="date"
                value={form.date}
                onChange={e => setForm(p => ({ ...p, date: e.target.value }))}
                className="rounded-lg border border-gray-700/60 bg-gray-900 px-3 py-2 text-sm text-white focus:border-violet-500 focus:outline-none"
              />
            </div>
          )}

          {activeTab === 'weekly' && (
            <div className="flex items-center gap-3 flex-wrap">
              <div>
                <label className="block text-xs font-medium text-gray-400 mb-1.5">Début de semaine</label>
                <input
                  type="date"
                  value={form.weekStart}
                  onChange={e => setForm(p => ({ ...p, weekStart: e.target.value }))}
                  className="rounded-lg border border-gray-700/60 bg-gray-900 px-3 py-2 text-sm text-white focus:border-violet-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-400 mb-1.5">Fin de semaine</label>
                <input
                  type="date"
                  value={form.weekEnd}
                  onChange={e => setForm(p => ({ ...p, weekEnd: e.target.value }))}
                  className="rounded-lg border border-gray-700/60 bg-gray-900 px-3 py-2 text-sm text-white focus:border-violet-500 focus:outline-none"
                />
              </div>
            </div>
          )}

          {activeTab === 'incident' && (
            <div>
              <label className="block text-xs font-medium text-gray-400 mb-1.5">
                <Flame className="h-3.5 w-3.5 inline mr-1" /> Sélectionner un incident
              </label>
              <select
                value={form.incidentId}
                onChange={e => setForm(p => ({ ...p, incidentId: e.target.value }))}
                className="w-full max-w-md rounded-lg border border-gray-700/60 bg-gray-900 px-3 py-2 text-sm text-white focus:border-violet-500 focus:outline-none"
              >
                <option value="">Choisir un incident...</option>
                {incidents.map(inc => (
                  <option key={inc._id} value={inc._id}>
                    {inc.reference || `INC-${inc._id.slice(-6).toUpperCase()}`} — {inc.title}
                  </option>
                ))}
              </select>
            </div>
          )}

          {activeTab === 'analyst' && (
            <p className="text-sm text-gray-400">Le rapport d'activité analyste couvre les 30 derniers jours.</p>
          )}

          {error && (
            <div className="rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-400">
              {error}
            </div>
          )}

          <button
            onClick={handleGenerate}
            disabled={generating || (activeTab === 'incident' && !form.incidentId)}
            className="flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-violet-500 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            {generating ? (
              <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
            ) : (
              <FileText className="h-4 w-4" />
            )}
            {generating ? 'Génération en cours...' : 'Générer le rapport'}
          </button>
        </div>
      </div>

      {/* Past reports */}
      <div className="rounded-xl border border-gray-700/60 bg-gray-800">
        <div className="flex items-center justify-between border-b border-gray-700/60 px-5 py-4">
          <h3 className="text-sm font-semibold text-gray-300">Rapports générés</h3>
          <button onClick={() => fetchReports(1)} className="text-gray-500 hover:text-white transition-colors">
            <RefreshCw className="h-4 w-4" />
          </button>
        </div>
        <div className="divide-y divide-[#243044]/50">
          {loadingReports ? (
            <div className="flex items-center justify-center py-12">
              <span className="h-6 w-6 animate-spin rounded-full border-2 border-gray-700/60 border-t-blue-400" />
            </div>
          ) : pastReports.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-gray-600">
              <FileText className="h-8 w-8 mb-2" />
              <p className="text-sm">Aucun rapport généré</p>
            </div>
          ) : (
            pastReports.map(report => (
              <div key={report._id} className="flex items-center justify-between gap-4 px-5 py-3 hover:bg-white/2 transition-colors">
                <div className="flex items-center gap-3">
                  <div className="rounded-lg border border-gray-700/60 bg-gray-700/40 p-2">
                    <FileText className="h-4 w-4 text-violet-400" />
                  </div>
                  <div>
                    <p className="text-sm font-medium text-gray-200">
                      {REPORT_TYPES.find(t => t.id === report.type)?.label || report.type} — {report.name || formatDate(report.createdAt)}
                    </p>
                    <p className="text-xs text-gray-500">{timeAgo(report.createdAt)}</p>
                  </div>
                </div>
                <button
                  onClick={() => handleDownloadReport(report)}
                  className="flex items-center gap-1.5 rounded-lg border border-gray-700/60 px-3 py-1.5 text-xs text-gray-400 hover:text-white hover:border-blue-500/50 transition-colors"
                >
                  <Download className="h-3.5 w-3.5" /> Télécharger
                </button>
              </div>
            ))
          )}
        </div>
        {pagination.totalPages > 1 && (
          <div className="flex items-center justify-between border-t border-gray-700/60 px-5 py-3">
            <p className="text-xs text-gray-500">Page {pagination.page} sur {pagination.totalPages}</p>
            <div className="flex gap-2">
              <button
                onClick={() => fetchReports(pagination.page - 1)}
                disabled={pagination.page <= 1}
                className="rounded-lg border border-gray-700/60 p-1.5 text-gray-400 hover:text-white disabled:opacity-40 transition-colors"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                onClick={() => fetchReports(pagination.page + 1)}
                disabled={pagination.page >= pagination.totalPages}
                className="rounded-lg border border-gray-700/60 p-1.5 text-gray-400 hover:text-white disabled:opacity-40 transition-colors"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

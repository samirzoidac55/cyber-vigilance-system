import { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  ArrowLeft, Clock, AlertTriangle, CheckCircle, Send, Shield, ChevronRight,
} from 'lucide-react';
import api from '../../services/api.js';
import SeverityBadge from '../../components/common/SeverityBadge.jsx';
import StatusBadge from '../../components/common/StatusBadge.jsx';
import { PageLoader } from '../../components/common/LoadingSpinner.jsx';
import { formatDate, timeAgo, SEVERITY_LABELS, STATUS_LABELS, PRIORITY_COLORS } from '../../utils/helpers.js';

const STATUS_FLOW = ['NEW', 'INVESTIGATING', 'CONTAINED', 'RESOLVED', 'CLOSED'];

export default function IncidentDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [incident, setIncident] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [comment, setComment] = useState('');
  const [submittingComment, setSubmittingComment] = useState(false);
  const [updatingStatus, setUpdatingStatus] = useState(false);
  const [analysts, setAnalysts] = useState([]);

  const fetchIncident = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get(`/incidents/${id}`);
      setIncident(res.data.data);
    } catch {
      setError('Incident introuvable.');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    fetchIncident();
    api.get('/users?role=SOC_ANALYST&limit=50').then(r => setAnalysts(r.data.data || [])).catch(() => {});
  }, [fetchIncident]);

  const handleStatusUpdate = async (status) => {
    setUpdatingStatus(true);
    try {
      const res = await api.patch(`/incidents/${id}/status`, { status });
      setIncident(prev => ({ ...prev, ...res.data.data }));
    } catch (err) { console.error(err); }
    finally { setUpdatingStatus(false); }
  };

  const handleAssign = async (userId) => {
    if (!userId) return;
    try {
      const res = await api.patch(`/incidents/${id}/assign`, { userId });
      setIncident(prev => ({ ...prev, ...res.data.data }));
    } catch (err) { console.error(err); }
  };

  const handleAddComment = async (e) => {
    e.preventDefault();
    if (!comment.trim()) return;
    setSubmittingComment(true);
    try {
      const res = await api.post(`/incidents/${id}/comments`, { content: comment });
      setIncident(prev => ({ ...prev, comments: [...(prev.comments || []), res.data.data] }));
      setComment('');
    } catch (err) { console.error(err); }
    finally { setSubmittingComment(false); }
  };

  const getSlaStatus = () => {
    if (!incident?.slaDeadline) return { text: '—', color: 'text-gray-500' };
    const diff = new Date(incident.slaDeadline) - Date.now();
    if (diff < 0) return { text: 'SLA Expiré', color: 'text-red-400' };
    const h = Math.floor(diff / 3600000);
    const m = Math.floor((diff % 3600000) / 60000);
    if (h < 2) return { text: `${h}h ${m}m restants`, color: 'text-yellow-400' };
    return { text: `${h}h ${m}m restants`, color: 'text-green-400' };
  };

  if (loading) return <PageLoader text="Chargement de l'incident..." />;
  if (error) return (
    <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-8 text-center text-red-400">
      <AlertTriangle className="h-8 w-8 mx-auto mb-2" />
      <p>{error}</p>
      <button onClick={() => navigate('/incidents')} className="mt-3 text-sm text-violet-400 hover:underline">
        Retour aux incidents
      </button>
    </div>
  );

  const sla = getSlaStatus();
  const currentStatusIdx = STATUS_FLOW.indexOf(incident.status);

  return (
    <div className="space-y-6 max-w-7xl">
      <div>
        <button onClick={() => navigate('/incidents')} className="flex items-center gap-2 text-sm text-gray-400 hover:text-white mb-4 transition-colors">
          <ArrowLeft className="h-4 w-4" /> Retour aux incidents
        </button>
        <div className="flex flex-wrap items-start gap-3 mb-2">
          <span className="text-xs text-violet-400 font-mono font-medium bg-blue-500/10 border border-blue-500/20 rounded-full px-2 py-0.5">
            {incident.reference || `INC-${incident._id?.slice(-6).toUpperCase()}`}
          </span>
          <SeverityBadge severity={incident.severity} />
          <StatusBadge status={incident.status} />
          {incident.priority && (
            <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${PRIORITY_COLORS[incident.priority]?.bg || 'bg-gray-500/20'} ${PRIORITY_COLORS[incident.priority]?.text || 'text-gray-400'}`}>
              {incident.priority}
            </span>
          )}
        </div>
        <h1 className="text-2xl font-bold text-white">{incident.title}</h1>
        <p className="text-sm text-gray-400 mt-1">Créé le {formatDate(incident.createdAt)}</p>
      </div>

      {/* Status transition bar */}
      <div className="rounded-xl border border-gray-700/60 bg-gray-800 p-4">
        <p className="text-xs text-gray-500 mb-3 font-medium uppercase tracking-wider">Progression</p>
        <div className="flex items-center gap-1 overflow-x-auto">
          {STATUS_FLOW.map((s, idx) => (
            <div key={s} className="flex items-center gap-1 shrink-0">
              <button
                onClick={() => handleStatusUpdate(s)}
                disabled={updatingStatus || idx === currentStatusIdx}
                className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors disabled:cursor-not-allowed ${
                  idx === currentStatusIdx
                    ? 'bg-blue-600 text-white'
                    : idx < currentStatusIdx
                    ? 'bg-green-500/10 text-green-400 border border-green-500/20'
                    : 'border border-gray-700/60 text-gray-500 hover:bg-white/5 hover:text-white disabled:opacity-50'
                }`}
              >
                {idx < currentStatusIdx && <CheckCircle className="h-3 w-3 inline mr-1" />}
                {STATUS_LABELS[s] || s}
              </button>
              {idx < STATUS_FLOW.length - 1 && <ChevronRight className="h-3 w-3 text-gray-600 shrink-0" />}
            </div>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Left column */}
        <div className="lg:col-span-2 space-y-6">
          <div className="rounded-xl border border-gray-700/60 bg-gray-800 p-5">
            <h3 className="text-sm font-semibold text-gray-300 mb-3">Description</h3>
            <p className="text-sm text-gray-400 leading-relaxed whitespace-pre-wrap">
              {incident.description || 'Aucune description fournie.'}
            </p>
          </div>

          {incident.alerts?.length > 0 && (
            <div className="rounded-xl border border-gray-700/60 bg-gray-800 p-5">
              <h3 className="text-sm font-semibold text-gray-300 mb-3">Alertes associées ({incident.alerts.length})</h3>
              <div className="flex flex-wrap gap-2">
                {incident.alerts.map(alert => (
                  <button
                    key={alert._id || alert}
                    onClick={() => navigate(`/alerts/${alert._id || alert}`)}
                    className="flex items-center gap-1.5 rounded-lg border border-gray-700/60 bg-gray-700/40 px-3 py-1.5 text-xs text-gray-300 hover:border-blue-500/50 hover:text-violet-400 transition-colors"
                  >
                    <Shield className="h-3 w-3" />
                    {alert.title ? alert.title.slice(0, 35) + (alert.title.length > 35 ? '…' : '') : `Alerte ${(alert._id || alert).slice(-6)}`}
                  </button>
                ))}
              </div>
            </div>
          )}

          {incident.resolutionSummary && (
            <div className="rounded-xl border border-green-500/20 bg-green-500/5 p-5">
              <h3 className="text-sm font-semibold text-green-300 mb-3">Résumé de résolution</h3>
              <p className="text-sm text-gray-300 leading-relaxed">{incident.resolutionSummary}</p>
            </div>
          )}

          {incident.timeline?.length > 0 && (
            <div className="rounded-xl border border-gray-700/60 bg-gray-800 p-5">
              <h3 className="text-sm font-semibold text-gray-300 mb-4">Chronologie</h3>
              <div className="relative pl-5">
                <div className="absolute left-1.5 top-0 bottom-0 w-px bg-[#243044]" />
                <div className="space-y-5">
                  {incident.timeline.map((entry, i) => (
                    <div key={i} className="relative flex gap-3">
                      <div className="absolute -left-[15px] mt-0.5 h-3 w-3 rounded-full border-2 border-blue-500 bg-gray-800" />
                      <div>
                        <p className="text-sm font-medium text-gray-200">{entry.action || entry.event}</p>
                        {entry.description && <p className="text-xs text-gray-500 mt-0.5">{entry.description}</p>}
                        <p className="text-xs text-gray-600 mt-1">{timeAgo(entry.timestamp || entry.createdAt)}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Comments */}
          <div className="rounded-xl border border-gray-700/60 bg-gray-800 p-5">
            <h3 className="text-sm font-semibold text-gray-300 mb-4">Commentaires ({incident.comments?.length || 0})</h3>
            <div className="space-y-4 mb-5">
              {(incident.comments || []).length === 0 ? (
                <p className="text-sm text-gray-500 text-center py-4">Aucun commentaire</p>
              ) : (
                (incident.comments || []).map((c, i) => (
                  <div key={c._id || i} className="flex gap-3">
                    <div className="h-7 w-7 shrink-0 rounded-full bg-violet-500/20 flex items-center justify-center text-xs font-bold text-violet-400">
                      {(c.user?.name || c.author?.name || 'U').charAt(0)}
                    </div>
                    <div className="flex-1 rounded-lg border border-gray-700/60 bg-gray-700/40 px-3 py-2">
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-xs font-medium text-gray-300">{c.user?.name || c.author?.name || 'Anonyme'}</span>
                        <span className="text-xs text-gray-600">{timeAgo(c.createdAt)}</span>
                      </div>
                      <p className="text-sm text-gray-400">{c.content || c.message}</p>
                    </div>
                  </div>
                ))
              )}
            </div>
            <form onSubmit={handleAddComment} className="flex gap-2">
              <input
                value={comment}
                onChange={e => setComment(e.target.value)}
                placeholder="Ajouter un commentaire..."
                className="flex-1 rounded-lg border border-gray-700/60 bg-gray-900 px-3 py-2 text-sm text-white placeholder-gray-600 focus:border-violet-500 focus:outline-none"
              />
              <button
                type="submit"
                disabled={submittingComment || !comment.trim()}
                className="rounded-lg bg-blue-600 p-2.5 text-white hover:bg-violet-500 disabled:opacity-50 transition-colors"
              >
                <Send className="h-4 w-4" />
              </button>
            </form>
          </div>
        </div>

        {/* Right column */}
        <div className="space-y-5">
          <div className="rounded-xl border border-gray-700/60 bg-gray-800 p-5">
            <h3 className="text-sm font-semibold text-gray-300 mb-3">SLA</h3>
            <div className="flex items-center gap-2">
              <Clock className={`h-4 w-4 ${sla.color}`} />
              <span className={`text-sm font-medium ${sla.color}`}>{sla.text}</span>
            </div>
            {incident.slaDeadline && (
              <p className="text-xs text-gray-500 mt-1">Échéance: {formatDate(incident.slaDeadline)}</p>
            )}
          </div>

          <div className="rounded-xl border border-gray-700/60 bg-gray-800 p-5">
            <h3 className="text-sm font-semibold text-gray-300 mb-3">Responsable</h3>
            {incident.assignedTo ? (
              <div className="flex items-center gap-2 mb-3 p-2 rounded-lg bg-gray-700/40">
                <div className="h-7 w-7 rounded-full bg-violet-500/20 flex items-center justify-center text-xs font-bold text-violet-400">
                  {(incident.assignedTo.name || 'U').charAt(0)}
                </div>
                <div>
                  <p className="text-sm text-white">{incident.assignedTo.name}</p>
                  <p className="text-xs text-gray-500">{incident.assignedTo.email}</p>
                </div>
              </div>
            ) : (
              <p className="text-sm text-gray-500 mb-3">Non assigné</p>
            )}
            <select
              onChange={e => handleAssign(e.target.value)}
              className="w-full rounded-lg border border-gray-700/60 bg-gray-900 px-3 py-2 text-sm text-gray-300 focus:border-violet-500 focus:outline-none"
            >
              <option value="">Réassigner à...</option>
              {analysts.map(a => <option key={a._id} value={a._id}>{a.name}</option>)}
            </select>
          </div>

          <div className="rounded-xl border border-gray-700/60 bg-gray-800 p-5">
            <h3 className="text-sm font-semibold text-gray-300 mb-4">Métadonnées</h3>
            <div className="space-y-3 text-sm">
              {[
                { label: 'ID', value: incident._id?.slice(-8), mono: true },
                { label: 'Sévérité', value: SEVERITY_LABELS[incident.severity] || incident.severity },
                { label: 'Priorité', value: incident.priority || '—' },
                { label: 'Créé le', value: formatDate(incident.createdAt) },
                { label: 'Mis à jour', value: formatDate(incident.updatedAt) },
              ].map(row => (
                <div key={row.label} className="flex justify-between gap-2">
                  <span className="text-gray-500">{row.label}</span>
                  <span className={`text-gray-300 text-right ${row.mono ? 'font-mono text-xs' : ''}`}>{row.value}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

import { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  ArrowLeft, Brain, Flame, ExternalLink, Save, AlertTriangle,
  User, Clock, Server, Globe, Edit3, CheckCircle,
} from 'lucide-react';
import api from '../../services/api.js';
import SeverityBadge from '../../components/common/SeverityBadge.jsx';
import StatusBadge from '../../components/common/StatusBadge.jsx';
import { PageLoader } from '../../components/common/LoadingSpinner.jsx';
import { formatDate, STATUS_LABELS, SEVERITY_LABELS } from '../../utils/helpers.js';

const STATUSES = ['NEW', 'IN_PROGRESS', 'RESOLVED', 'FALSE_POSITIVE'];

export default function AlertDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [alert, setAlert] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [analysts, setAnalysts] = useState([]);
  const [notes, setNotes] = useState('');
  const [savingNotes, setSavingNotes] = useState(false);
  const [updatingStatus, setUpdatingStatus] = useState(false);
  const [assigning, setAssigning] = useState(false);
  const [aiResult, setAiResult] = useState(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [showIncidentModal, setShowIncidentModal] = useState(false);

  const fetchAlert = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get(`/alerts/${id}`);
      const data = res.data.data;
      setAlert(data);
      setNotes(data.notes || '');
    } catch {
      setError('Alerte introuvable.');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    fetchAlert();
    api.get('/users?role=SOC_ANALYST&limit=50')
      .then((res) => setAnalysts(res.data.data || []))
      .catch(() => {});
  }, [fetchAlert]);

  const handleStatusUpdate = async (status) => {
    setUpdatingStatus(true);
    try {
      const res = await api.patch(`/alerts/${id}/status`, { status });
      setAlert((prev) => ({ ...prev, ...res.data.data }));
    } catch (err) {
      console.error(err);
    } finally {
      setUpdatingStatus(false);
    }
  };

  const handleAssign = async (userId) => {
    setAssigning(true);
    try {
      const res = await api.patch(`/alerts/${id}/assign`, { userId });
      setAlert((prev) => ({ ...prev, ...res.data.data }));
    } catch (err) {
      console.error(err);
    } finally {
      setAssigning(false);
    }
  };

  const handleSaveNotes = async () => {
    setSavingNotes(true);
    try {
      await api.patch(`/alerts/${id}/notes`, { notes });
      setAlert((prev) => ({ ...prev, notes }));
    } catch (err) {
      console.error(err);
    } finally {
      setSavingNotes(false);
    }
  };

  const handleAiAnalyze = async () => {
    setAiLoading(true);
    setAiResult(null);
    try {
      const res = await api.post(`/ai/analyze/${id}`);
      setAiResult(res.data.data);
    } catch (err) {
      setAiResult({ error: 'Analyse IA indisponible.' });
    } finally {
      setAiLoading(false);
    }
  };

  if (loading) return <PageLoader text="Chargement de l'alerte..." />;
  if (error) return (
    <div className="p-6">
      <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-6 text-center text-red-400">
        <AlertTriangle className="h-8 w-8 mx-auto mb-2" />
        <p>{error}</p>
        <button onClick={() => navigate('/alerts')} className="mt-3 text-sm text-violet-400 hover:underline">
          ← Retour aux alertes
        </button>
      </div>
    </div>
  );

  return (
    <div className="p-6 space-y-6 max-w-7xl mx-auto">
      {/* Back button + header */}
      <div>
        <button
          onClick={() => navigate('/alerts')}
          className="flex items-center gap-2 text-sm text-gray-400 hover:text-white mb-4 transition-colors"
        >
          <ArrowLeft className="h-4 w-4" />
          Retour aux alertes
        </button>

        <div className="flex items-start justify-between flex-wrap gap-4">
          <div>
            <div className="flex items-center gap-3 mb-2">
              <SeverityBadge severity={alert.severity} size="md" />
              <StatusBadge status={alert.status} />
            </div>
            <h1 className="text-2xl font-bold text-white">{alert.title}</h1>
            <p className="text-sm text-gray-400 mt-1">
              Créée le {formatDate(alert.createdAt)}
              {alert.source && ` · Source: ${alert.source}`}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              onClick={handleAiAnalyze}
              disabled={aiLoading}
              className="flex items-center gap-2 rounded-lg border border-purple-500/30 bg-purple-500/10 px-4 py-2 text-sm font-medium text-purple-400 hover:bg-purple-500/20 disabled:opacity-60 transition-colors"
            >
              {aiLoading ? (
                <div className="h-4 w-4 animate-spin rounded-full border-2 border-purple-400/30 border-t-purple-400" />
              ) : (
                <Brain className="h-4 w-4" />
              )}
              Analyser avec IA
            </button>
            <button
              onClick={() => setShowIncidentModal(true)}
              className="flex items-center gap-2 rounded-lg border border-orange-500/30 bg-orange-500/10 px-4 py-2 text-sm font-medium text-orange-400 hover:bg-orange-500/20 transition-colors"
            >
              <Flame className="h-4 w-4" />
              Convertir en incident
            </button>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Main content */}
        <div className="lg:col-span-2 space-y-6">
          {/* Description */}
          <div className="rounded-xl border border-gray-700/60 bg-gray-800 p-5">
            <h3 className="text-sm font-semibold text-gray-300 mb-3">Description</h3>
            <p className="text-sm text-gray-400 leading-relaxed">
              {alert.description || 'Aucune description fournie.'}
            </p>
          </div>

          {/* Network info */}
          <div className="rounded-xl border border-gray-700/60 bg-gray-800 p-5">
            <h3 className="text-sm font-semibold text-gray-300 mb-4">Informations Réseau</h3>
            <div className="grid grid-cols-2 gap-4">
              <InfoField icon={Globe} label="IP Source" value={alert.sourceIp} mono />
              <InfoField icon={Globe} label="IP Destination" value={alert.destinationIp} mono />
              <InfoField icon={Server} label="Hôte" value={alert.hostname} mono />
              <InfoField icon={User} label="Utilisateur" value={alert.username} />
              <InfoField label="Port Source" value={alert.sourcePort} mono />
              <InfoField label="Port Destination" value={alert.destinationPort} mono />
              <InfoField label="Protocole" value={alert.protocol} />
              <InfoField label="Catégorie" value={alert.category} />
            </div>
          </div>

          {/* Notes */}
          <div className="rounded-xl border border-gray-700/60 bg-gray-800 p-5">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-semibold text-gray-300">Notes de l'analyste</h3>
              <button
                onClick={handleSaveNotes}
                disabled={savingNotes}
                className="flex items-center gap-1.5 rounded-lg bg-violet-600/20 px-3 py-1.5 text-xs text-violet-400 hover:bg-violet-600/30 disabled:opacity-60 transition-colors"
              >
                {savingNotes ? <div className="h-3 w-3 animate-spin rounded-full border border-blue-400/30 border-t-blue-400" /> : <Save className="h-3 w-3" />}
                Sauvegarder
              </button>
            </div>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={5}
              placeholder="Ajoutez vos notes d'investigation..."
              className="w-full rounded-lg border border-gray-700/60 bg-gray-900 px-3 py-2 text-sm text-white placeholder-gray-600 focus:border-violet-500 focus:outline-none resize-none"
            />
          </div>

          {/* AI Analysis Result */}
          {(aiLoading || aiResult) && (
            <div className="rounded-xl border border-purple-500/30 bg-purple-500/5 p-5">
              <div className="flex items-center gap-2 mb-4">
                <Brain className="h-5 w-5 text-purple-400" />
                <h3 className="text-sm font-semibold text-purple-300">Analyse IA</h3>
                {aiResult?.source && (
                  <span className="ml-auto text-xs rounded-full bg-purple-500/20 px-2 py-0.5 text-purple-400">
                    {aiResult.source}
                  </span>
                )}
              </div>
              {aiLoading ? (
                <div className="flex items-center gap-3 text-sm text-gray-400">
                  <div className="h-4 w-4 animate-spin rounded-full border-2 border-purple-400/30 border-t-purple-400" />
                  Analyse en cours...
                </div>
              ) : aiResult?.error ? (
                <p className="text-sm text-red-400">{aiResult.error}</p>
              ) : (
                <div className="space-y-4">
                  {aiResult.explanation && (
                    <p className="text-sm text-gray-300 leading-relaxed">{aiResult.explanation}</p>
                  )}
                  {aiResult.suggestedSeverity && (
                    <div>
                      <span className="text-xs text-gray-500 uppercase tracking-wider">Sévérité suggérée : </span>
                      <SeverityBadge severity={aiResult.suggestedSeverity} />
                    </div>
                  )}
                  {aiResult.confidence !== undefined && (
                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-xs text-gray-500">Confiance</span>
                        <span className="text-xs text-purple-400 font-medium">{aiResult.confidence}%</span>
                      </div>
                      <div className="h-2 w-full rounded-full bg-[#243044]">
                        <div className="h-2 rounded-full bg-purple-500 transition-all" style={{ width: `${aiResult.confidence}%` }} />
                      </div>
                    </div>
                  )}
                  {aiResult.recommendations?.length > 0 && (
                    <div>
                      <p className="text-xs font-medium text-gray-400 mb-2 uppercase tracking-wider">Recommandations</p>
                      <ol className="space-y-1">
                        {aiResult.recommendations.map((r, i) => (
                          <li key={i} className="text-sm text-gray-300 flex gap-2">
                            <span className="text-purple-400 font-bold flex-shrink-0">{i + 1}.</span>
                            {r}
                          </li>
                        ))}
                      </ol>
                    </div>
                  )}
                  {aiResult.investigationQuestions?.length > 0 && (
                    <div>
                      <p className="text-xs font-medium text-gray-400 mb-2 uppercase tracking-wider">Questions d'investigation</p>
                      <ul className="space-y-1">
                        {aiResult.investigationQuestions.map((q, i) => (
                          <li key={i} className="text-sm text-gray-300 flex gap-2">
                            <span className="text-cyan-400 flex-shrink-0">?</span>
                            {q}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Sidebar */}
        <div className="space-y-5">
          {/* Status update */}
          <div className="rounded-xl border border-gray-700/60 bg-gray-800 p-5">
            <h3 className="text-sm font-semibold text-gray-300 mb-3">Statut</h3>
            <div className="space-y-2">
              {STATUSES.map((s) => (
                <button
                  key={s}
                  onClick={() => handleStatusUpdate(s)}
                  disabled={updatingStatus || alert.status === s}
                  className={`w-full rounded-lg px-3 py-2 text-sm font-medium text-left transition-colors disabled:cursor-not-allowed ${
                    alert.status === s
                      ? 'bg-violet-500/20 text-violet-400 border border-violet-500/30'
                      : 'border border-gray-700/60 text-gray-400 hover:bg-gray-700/40 hover:text-white disabled:opacity-50'
                  }`}
                >
                  {alert.status === s && <CheckCircle className="h-3.5 w-3.5 inline mr-2 text-violet-400" />}
                  {STATUS_LABELS[s]}
                </button>
              ))}
            </div>
          </div>

          {/* Assign */}
          <div className="rounded-xl border border-gray-700/60 bg-gray-800 p-5">
            <h3 className="text-sm font-semibold text-gray-300 mb-3">Assigné à</h3>
            {alert.assignedTo ? (
              <div className="flex items-center gap-2 mb-3 p-2 rounded-lg bg-gray-700/40">
                <div className="h-7 w-7 rounded-full bg-violet-500/20 flex items-center justify-center text-xs font-bold text-violet-400">
                  {(alert.assignedTo.name || 'U').charAt(0)}
                </div>
                <div>
                  <p className="text-sm text-white">{alert.assignedTo.name}</p>
                  <p className="text-xs text-gray-500">{alert.assignedTo.email}</p>
                </div>
              </div>
            ) : (
              <p className="text-sm text-gray-500 mb-3">Non assignée</p>
            )}
            <select
              onChange={(e) => handleAssign(e.target.value)}
              disabled={assigning}
              className="w-full rounded-lg border border-gray-700/60 bg-gray-900 px-3 py-2 text-sm text-gray-300 focus:border-violet-500 focus:outline-none"
            >
              <option value="">Assigner à...</option>
              {analysts.map((a) => (
                <option key={a._id} value={a._id}>{a.name}</option>
              ))}
            </select>
          </div>

          {/* Metadata */}
          <div className="rounded-xl border border-gray-700/60 bg-gray-800 p-5">
            <h3 className="text-sm font-semibold text-gray-300 mb-4">Métadonnées</h3>
            <div className="space-y-3 text-sm">
              <MetaRow label="ID" value={alert._id?.slice(-8)} mono />
              <MetaRow label="Source" value={alert.source || '—'} />
              <MetaRow label="Créée" value={formatDate(alert.createdAt)} />
              <MetaRow label="Mise à jour" value={formatDate(alert.updatedAt)} />
              {alert.ruleId && <MetaRow label="Règle" value={alert.ruleId} mono />}
            </div>
          </div>

          {/* Related incident */}
          {alert.incidentId && (
            <div className="rounded-xl border border-orange-500/30 bg-orange-500/5 p-5">
              <h3 className="text-sm font-semibold text-orange-300 mb-3">Incident lié</h3>
              <Link
                to={`/incidents/${alert.incidentId._id || alert.incidentId}`}
                className="flex items-center gap-2 text-sm text-orange-400 hover:text-orange-300 transition-colors"
              >
                <Flame className="h-4 w-4" />
                {alert.incidentId.reference || `Incident #${(alert.incidentId._id || alert.incidentId).slice(-6)}`}
                <ExternalLink className="h-3.5 w-3.5" />
              </Link>
            </div>
          )}
        </div>
      </div>

      {showIncidentModal && (
        <CreateIncidentModal
          alert={alert}
          onClose={() => setShowIncidentModal(false)}
          onCreated={(incidentId) => { setShowIncidentModal(false); navigate(`/incidents/${incidentId}`); }}
        />
      )}
    </div>
  );
}

function InfoField({ icon: Icon, label, value, mono }) {
  return (
    <div>
      <p className="text-xs text-gray-500 mb-1 flex items-center gap-1">
        {Icon && <Icon className="h-3 w-3" />}
        {label}
      </p>
      <p className={`text-sm text-gray-200 ${mono ? 'font-mono' : ''}`}>
        {value || '—'}
      </p>
    </div>
  );
}

function MetaRow({ label, value, mono }) {
  return (
    <div className="flex items-center justify-between gap-2">
      <span className="text-gray-500">{label}</span>
      <span className={`text-gray-300 ${mono ? 'font-mono text-xs' : ''} text-right`}>{value}</span>
    </div>
  );
}

function CreateIncidentModal({ alert, onClose, onCreated }) {
  const [form, setForm] = useState({
    title: alert?.title || '',
    description: alert?.description || '',
    severity: alert?.severity || 'MEDIUM',
    priority: 'P3',
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await api.post('/incidents', {
        ...form,
        alertIds: [alert._id],
      });
      onCreated(res.data.data._id);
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
          <h2 className="text-lg font-semibold text-white">Convertir en Incident</h2>
          <button onClick={onClose} className="text-gray-500 hover:text-white text-xl leading-none">&times;</button>
        </div>
        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          {error && <div className="rounded-lg bg-red-500/10 border border-red-500/30 px-3 py-2 text-sm text-red-400">{error}</div>}
          <div>
            <label className="block text-xs font-medium text-gray-400 mb-1.5">Titre de l'incident *</label>
            <input
              value={form.title}
              onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
              className="w-full rounded-lg border border-gray-700/60 bg-gray-900 px-3 py-2 text-sm text-white focus:border-violet-500 focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-400 mb-1.5">Description</label>
            <textarea
              value={form.description}
              onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
              rows={3}
              className="w-full rounded-lg border border-gray-700/60 bg-gray-900 px-3 py-2 text-sm text-white focus:border-violet-500 focus:outline-none resize-none"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-gray-400 mb-1.5">Sévérité</label>
              <select
                value={form.severity}
                onChange={(e) => setForm((p) => ({ ...p, severity: e.target.value }))}
                className="w-full rounded-lg border border-gray-700/60 bg-gray-900 px-3 py-2 text-sm text-white focus:border-violet-500 focus:outline-none"
              >
                {['CRITICAL', 'HIGH', 'MEDIUM', 'LOW'].map((s) => (
                  <option key={s} value={s}>{SEVERITY_LABELS[s]}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-400 mb-1.5">Priorité</label>
              <select
                value={form.priority}
                onChange={(e) => setForm((p) => ({ ...p, priority: e.target.value }))}
                className="w-full rounded-lg border border-gray-700/60 bg-gray-900 px-3 py-2 text-sm text-white focus:border-violet-500 focus:outline-none"
              >
                {['P1', 'P2', 'P3', 'P4'].map((p) => <option key={p} value={p}>{p}</option>)}
              </select>
            </div>
          </div>
          <div className="flex gap-3 pt-2">
            <button type="button" onClick={onClose} className="flex-1 rounded-lg border border-gray-700/60 py-2 text-sm text-gray-400 hover:text-white transition-colors">
              Annuler
            </button>
            <button type="submit" disabled={loading} className="flex-1 rounded-lg bg-orange-500 py-2 text-sm font-semibold text-white hover:bg-orange-400 disabled:opacity-60 transition-colors">
              {loading ? 'Création...' : 'Créer l\'incident'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

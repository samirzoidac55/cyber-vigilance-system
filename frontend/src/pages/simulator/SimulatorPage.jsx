import { useState, useEffect, useCallback, useRef } from 'react';
import { Zap, Play, Pause, Square, RefreshCw, Radio, AlertTriangle } from 'lucide-react';
import api from '../../services/api.js';
import { useSocket } from '../../context/SocketContext.jsx';
import SeverityBadge from '../../components/common/SeverityBadge.jsx';
import { formatDate, timeAgo } from '../../utils/helpers.js';

export default function SimulatorPage() {
  const [status, setStatus] = useState({ running: false, frequency: 10000, totalGenerated: 0 });
  const [liveFeed, setLiveFeed] = useState([]);
  const [recentAlerts, setRecentAlerts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState('');
  const [frequencyInput, setFrequencyInput] = useState(10);
  const { socket } = useSocket();
  const feedRef = useRef(null);

  const fetchStatus = useCallback(async () => {
    try {
      const res = await api.get('/simulator/status');
      const s = res.data.data;
      setStatus(s);
      setFrequencyInput(Math.round((s.frequency || 10000) / 1000));
    } catch {}
  }, []);

  const fetchRecentAlerts = useCallback(async () => {
    try {
      const res = await api.get('/alerts?limit=50&sort=createdAt&order=desc');
      setRecentAlerts(res.data.data || []);
    } catch {}
    finally { setLoading(false); }
  }, []);

  useEffect(() => {
    fetchStatus();
    fetchRecentAlerts();
  }, [fetchStatus, fetchRecentAlerts]);

  useEffect(() => {
    if (!socket) return;
    const handler = (data) => {
      const alert = data.alert || data;
      setLiveFeed(prev => [{ ...alert, _feedId: Date.now() }, ...prev].slice(0, 20));
      setStatus(prev => ({ ...prev, totalGenerated: (prev.totalGenerated || 0) + 1 }));
      if (feedRef.current) {
        feedRef.current.scrollTo({ top: 0, behavior: 'smooth' });
      }
    };
    socket.on('new_alert', handler);
    return () => socket.off('new_alert', handler);
  }, [socket]);

  const handleAction = async (action) => {
    setActionLoading(action);
    try {
      if (action === 'start') {
        await api.post('/simulator/start', { frequency: frequencyInput * 1000 });
        setStatus(prev => ({ ...prev, running: true, frequency: frequencyInput * 1000 }));
      } else if (action === 'pause') {
        await api.post('/simulator/pause');
        setStatus(prev => ({ ...prev, running: false }));
      } else if (action === 'stop') {
        await api.post('/simulator/stop');
        setStatus(prev => ({ ...prev, running: false }));
      } else if (action === 'generate') {
        await api.post('/simulator/generate');
      }
      await fetchStatus();
    } catch (err) { console.error(err); }
    finally { setActionLoading(''); }
  };

  const handleFrequencyChange = async (val) => {
    setFrequencyInput(val);
    if (status.running) {
      try {
        await api.patch('/simulator/frequency', { frequency: val * 1000 });
        setStatus(prev => ({ ...prev, frequency: val * 1000 }));
      } catch {}
    }
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-xl font-bold text-white">Simulateur d'Événements</h1>
          <p className="text-sm text-gray-400 mt-0.5">Génération d'alertes de test pour l'environnement SOC</p>
        </div>
        <button
          onClick={() => { fetchStatus(); fetchRecentAlerts(); }}
          className="flex items-center gap-2 rounded-lg border border-gray-700/60 px-3 py-2 text-sm text-gray-400 hover:text-white transition-colors"
        >
          <RefreshCw className="h-4 w-4" /> Actualiser
        </button>
      </div>

      {/* Status bar */}
      <div className="rounded-xl border border-gray-700/60 bg-gray-800 p-5">
        <div className="flex items-center justify-between flex-wrap gap-4">
          <div className="flex items-center gap-6">
            <div className="flex items-center gap-2">
              <div className={`h-3 w-3 rounded-full ${status.running ? 'bg-green-500 animate-pulse' : 'bg-gray-500'}`} />
              <span className={`text-sm font-medium ${status.running ? 'text-green-400' : 'text-gray-400'}`}>
                {status.running ? 'En cours d\'exécution' : 'Arrêté'}
              </span>
            </div>
            <div className="text-sm text-gray-400">
              Fréquence: <span className="text-white font-medium">{Math.round((status.frequency || 10000) / 1000)}s</span>
            </div>
            <div className="text-sm text-gray-400">
              Total généré: <span className="text-violet-400 font-bold">{status.totalGenerated || 0}</span>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Radio className={`h-4 w-4 ${status.running ? 'text-green-400' : 'text-gray-500'}`} />
            <span className="text-xs text-gray-500">Flux en direct</span>
          </div>
        </div>
      </div>

      {/* Controls */}
      <div className="rounded-xl border border-gray-700/60 bg-gray-800 p-5">
        <h3 className="text-sm font-semibold text-gray-300 mb-4">Contrôles du simulateur</h3>
        <div className="flex flex-wrap items-center gap-3">
          <button
            onClick={() => handleAction('start')}
            disabled={status.running || actionLoading === 'start'}
            className="flex items-center gap-2 rounded-lg bg-green-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-green-500 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            {actionLoading === 'start' ? <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" /> : <Play className="h-4 w-4" />}
            Démarrer
          </button>
          <button
            onClick={() => handleAction('pause')}
            disabled={!status.running || actionLoading === 'pause'}
            className="flex items-center gap-2 rounded-lg bg-yellow-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-yellow-500 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            {actionLoading === 'pause' ? <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" /> : <Pause className="h-4 w-4" />}
            Pause
          </button>
          <button
            onClick={() => handleAction('stop')}
            disabled={!status.running || actionLoading === 'stop'}
            className="flex items-center gap-2 rounded-lg bg-red-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-red-500 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            {actionLoading === 'stop' ? <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" /> : <Square className="h-4 w-4" />}
            Arrêter
          </button>
          <button
            onClick={() => handleAction('generate')}
            disabled={actionLoading === 'generate'}
            className="flex items-center gap-2 rounded-lg border border-violet-500/30 bg-blue-500/10 px-4 py-2.5 text-sm font-semibold text-violet-400 hover:bg-violet-500/20 disabled:opacity-50 transition-colors"
          >
            {actionLoading === 'generate' ? <span className="h-4 w-4 animate-spin rounded-full border-2 border-blue-400/30 border-t-blue-400" /> : <Zap className="h-4 w-4" />}
            Générer un événement
          </button>

          <div className="flex items-center gap-2 ml-4">
            <label className="text-sm text-gray-400">Fréquence:</label>
            <input
              type="number"
              min={5}
              max={60}
              value={frequencyInput}
              onChange={e => handleFrequencyChange(Number(e.target.value))}
              className="w-16 rounded-lg border border-gray-700/60 bg-gray-900 px-2 py-1.5 text-sm text-white text-center focus:border-violet-500 focus:outline-none"
            />
            <span className="text-sm text-gray-500">secondes</span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        {/* Live feed */}
        <div className="rounded-xl border border-gray-700/60 bg-gray-800">
          <div className="flex items-center justify-between border-b border-gray-700/60 px-5 py-4">
            <div className="flex items-center gap-2">
              <h3 className="text-sm font-semibold text-gray-300">Flux en direct</h3>
              {status.running && <span className="flex h-2 w-2 rounded-full bg-green-500 animate-pulse" />}
            </div>
            <span className="text-xs text-gray-500">{liveFeed.length} événement(s)</span>
          </div>
          <div ref={feedRef} className="overflow-y-auto max-h-96">
            {liveFeed.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-12 text-gray-600">
                <Zap className="h-8 w-8 mb-2" />
                <p className="text-sm">En attente d'événements...</p>
              </div>
            ) : (
              <div className="divide-y divide-[#243044]/50">
                {liveFeed.map((alert, i) => (
                  <div key={alert._feedId || i} className="flex items-start gap-3 px-5 py-3 animate-[fadeIn_0.3s_ease]">
                    <SeverityBadge severity={alert.severity} />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm text-gray-200 truncate">{alert.title || 'Alerte simulée'}</p>
                      <div className="flex items-center gap-3 mt-0.5 text-xs text-gray-500">
                        {alert.sourceIp && <span className="font-mono">{alert.sourceIp}</span>}
                        {alert.hostname && <span>{alert.hostname}</span>}
                        <span>{timeAgo(alert.createdAt || alert.timestamp)}</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Recent events from API */}
        <div className="rounded-xl border border-gray-700/60 bg-gray-800">
          <div className="flex items-center justify-between border-b border-gray-700/60 px-5 py-4">
            <h3 className="text-sm font-semibold text-gray-300">Alertes récentes (API)</h3>
            <span className="text-xs text-gray-500">{recentAlerts.length} alertes</span>
          </div>
          <div className="overflow-y-auto max-h-96">
            {loading ? (
              <div className="flex items-center justify-center py-12">
                <span className="h-6 w-6 animate-spin rounded-full border-2 border-gray-700/60 border-t-blue-400" />
              </div>
            ) : recentAlerts.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-12 text-gray-600">
                <AlertTriangle className="h-8 w-8 mb-2" />
                <p className="text-sm">Aucune alerte récente</p>
              </div>
            ) : (
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-gray-700/60">
                    <th className="px-4 py-2 text-left text-xs text-gray-500 font-medium">Sévérité</th>
                    <th className="px-4 py-2 text-left text-xs text-gray-500 font-medium">Titre</th>
                    <th className="px-4 py-2 text-left text-xs text-gray-500 font-medium hidden md:table-cell">Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#243044]/50">
                  {recentAlerts.map(alert => (
                    <tr key={alert._id} className="hover:bg-white/2 transition-colors">
                      <td className="px-4 py-2"><SeverityBadge severity={alert.severity} /></td>
                      <td className="px-4 py-2 text-gray-300 truncate max-w-[180px]">{alert.title}</td>
                      <td className="px-4 py-2 text-xs text-gray-500 hidden md:table-cell">{timeAgo(alert.createdAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

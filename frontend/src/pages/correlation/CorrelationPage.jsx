import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { Network, RefreshCw, AlertTriangle, Flame, ChevronDown, ChevronRight } from 'lucide-react';
import api from '../../services/api.js';
import SeverityBadge from '../../components/common/SeverityBadge.jsx';
import { formatDate } from '../../utils/helpers.js';
import EmptyState from '../../components/common/EmptyState.jsx';

const TAB_OPTIONS = [
  { id: 'hostname', label: 'Par Hôte' },
  { id: 'username', label: 'Par Utilisateur' },
  { id: 'category', label: 'Par Catégorie' },
];

export default function CorrelationPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [activeTab, setActiveTab] = useState('hostname');
  const [expanded, setExpanded] = useState({});
  const [creating, setCreating] = useState({});
  const navigate = useNavigate();

  const fetchCorrelation = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/correlation');
      setData(res.data.data);
    } catch {
      setError('Impossible de charger les données de corrélation.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchCorrelation(); }, [fetchCorrelation]);

  const toggleGroup = (key) => setExpanded(prev => ({ ...prev, [key]: !prev[key] }));

  const handleCreateIncident = async (group) => {
    const key = group._id || group.key;
    setCreating(prev => ({ ...prev, [key]: true }));
    try {
      const alertIds = (group.alerts || []).map(a => a._id || a);
      const res = await api.post('/incidents', {
        title: `Incident corrélé - ${key}`,
        description: `Groupe de corrélation: ${alertIds.length} alertes liées à "${key}"`,
        severity: group.alerts?.[0]?.severity || 'MEDIUM',
        priority: 'P2',
        alertIds,
      });
      navigate(`/incidents/${res.data.data._id}`);
    } catch (err) {
      console.error(err);
      setCreating(prev => ({ ...prev, [key]: false }));
    }
  };

  const getGroups = () => {
    if (!data) return [];
    const key = activeTab === 'hostname' ? 'byHostname'
      : activeTab === 'username' ? 'byUsername'
      : 'byCategory';
    return data[key] || data[activeTab] || [];
  };

  const groups = getGroups();
  const totalAlerts = data?.totalAnalyzed || 0;

  if (loading) {
    return (
      <div className="space-y-4 animate-pulse">
        <div className="h-16 rounded-xl bg-gray-800" />
        <div className="flex gap-2">{[1,2,3].map(i => <div key={i} className="h-9 w-28 rounded-lg bg-gray-800" />)}</div>
        {[1,2,3].map(i => <div key={i} className="h-24 rounded-xl bg-gray-800" />)}
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-8 text-center text-red-400">
        <AlertTriangle className="h-8 w-8 mx-auto mb-2" />
        <p>{error}</p>
        <button onClick={fetchCorrelation} className="mt-3 rounded-lg bg-red-500/20 px-4 py-2 text-sm hover:bg-red-500/30 transition-colors">
          Réessayer
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="rounded-xl border border-gray-700/60 bg-gray-800 p-5">
        <div className="flex items-center justify-between flex-wrap gap-4">
          <div className="flex items-center gap-4">
            <div className="rounded-xl border border-violet-500/30 bg-blue-500/10 p-3">
              <Network className="h-6 w-6 text-violet-400" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-white">Analyse de Corrélation</h2>
              <p className="text-sm text-gray-400 mt-0.5">
                {totalAlerts} alerte{totalAlerts !== 1 ? 's' : ''} analysée{totalAlerts !== 1 ? 's' : ''} —{' '}
                <span className="text-violet-400 font-medium">{groups.length} groupe{groups.length !== 1 ? 's' : ''} trouvé{groups.length !== 1 ? 's' : ''}</span>
              </p>
            </div>
          </div>
          <button onClick={fetchCorrelation} className="flex items-center gap-2 rounded-lg border border-gray-700/60 px-3 py-2 text-sm text-gray-400 hover:text-white transition-colors">
            <RefreshCw className="h-4 w-4" /> Actualiser
          </button>
        </div>
      </div>

      <div className="flex gap-2">
        {TAB_OPTIONS.map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`rounded-lg px-4 py-2 text-sm font-medium transition-colors ${
              activeTab === tab.id
                ? 'bg-blue-600 text-white'
                : 'border border-gray-700/60 bg-gray-800 text-gray-400 hover:text-white'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {groups.length === 0 ? (
        <EmptyState icon={Network} title="Aucun groupe de corrélation" description="Aucun groupe trouvé pour ce critère." />
      ) : (
        <div className="space-y-3">
          {groups.map((group) => {
            const key = group._id || group.key || group.hostname || group.username || group.category;
            const isExpanded = expanded[key];
            const alertCount = group.count || group.alerts?.length || 0;
            const isCreating = creating[key];

            return (
              <div key={key} className="rounded-xl border border-gray-700/60 bg-gray-800 overflow-hidden">
                <div
                  className="flex items-center justify-between p-4 cursor-pointer hover:bg-white/2 transition-colors"
                  onClick={() => toggleGroup(key)}
                >
                  <div className="flex items-center gap-3">
                    {isExpanded ? <ChevronDown className="h-4 w-4 text-gray-500" /> : <ChevronRight className="h-4 w-4 text-gray-500" />}
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-sm font-semibold text-white">{key || 'N/A'}</span>
                      <span className="rounded-full bg-violet-500/20 px-2 py-0.5 text-xs font-medium text-violet-400">
                        {alertCount} alerte{alertCount !== 1 ? 's' : ''}
                      </span>
                      {group.alerts?.[0]?.severity && <SeverityBadge severity={group.alerts[0].severity} />}
                    </div>
                  </div>
                  <button
                    onClick={e => { e.stopPropagation(); handleCreateIncident(group); }}
                    disabled={isCreating}
                    className="flex items-center gap-1.5 rounded-lg border border-orange-500/30 bg-orange-500/10 px-3 py-1.5 text-xs font-medium text-orange-400 hover:bg-orange-500/20 disabled:opacity-60 transition-colors shrink-0"
                  >
                    {isCreating
                      ? <span className="h-3 w-3 animate-spin rounded-full border border-orange-400/30 border-t-orange-400" />
                      : <Flame className="h-3.5 w-3.5" />}
                    Créer incident
                  </button>
                </div>

                {isExpanded && (
                  <div className="border-t border-gray-700/60 divide-y divide-[#243044]/50">
                    {(group.alerts || []).map((alert, i) => (
                      <div
                        key={alert._id || i}
                        className="flex items-center gap-4 px-10 py-3 hover:bg-white/2 cursor-pointer transition-colors"
                        onClick={() => navigate(`/alerts/${alert._id}`)}
                      >
                        <SeverityBadge severity={alert.severity} />
                        <p className="flex-1 text-sm text-gray-300 truncate">{alert.title}</p>
                        <div className="hidden md:flex items-center gap-4 text-xs text-gray-500 shrink-0">
                          {alert.sourceIp && <span className="font-mono">{alert.sourceIp}</span>}
                          {alert.hostname && <span className="font-mono">{alert.hostname}</span>}
                          <span>{formatDate(alert.createdAt || alert.timestamp)}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

import { useState, useEffect, useCallback } from 'react';
import {
  Brain, Search, AlertTriangle, ChevronRight, CheckCircle,
  HelpCircle, TrendingUp, Shield,
} from 'lucide-react';
import api from '../../services/api.js';
import SeverityBadge from '../../components/common/SeverityBadge.jsx';
import { formatDate, timeAgo } from '../../utils/helpers.js';

export default function AiAnalysisPage() {
  const [alerts, setAlerts] = useState([]);
  const [loadingAlerts, setLoadingAlerts] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedAlert, setSelectedAlert] = useState(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [currentResult, setCurrentResult] = useState(null);
  const [history, setHistory] = useState([]);

  const fetchAlerts = useCallback(async () => {
    setLoadingAlerts(true);
    try {
      const params = new URLSearchParams({ limit: 50, sort: 'createdAt', order: 'desc' });
      if (searchQuery) params.append('search', searchQuery);
      const res = await api.get(`/alerts?${params}`);
      setAlerts(res.data.data || []);
    } catch {}
    finally { setLoadingAlerts(false); }
  }, [searchQuery]);

  useEffect(() => { fetchAlerts(); }, [fetchAlerts]);

  const handleAnalyze = async (alert) => {
    setSelectedAlert(alert);
    setAnalyzing(true);
    setCurrentResult(null);
    try {
      const res = await api.post(`/ai/analyze/${alert._id}`);
      const result = { ...res.data.data, alertId: alert._id, alertTitle: alert.title, analyzedAt: new Date() };
      setCurrentResult(result);
      setHistory(prev => [result, ...prev.slice(0, 9)]);
    } catch (err) {
      const errResult = {
        error: err.response?.data?.message || 'Service IA indisponible. Réessayez ultérieurement.',
        alertId: alert._id,
        alertTitle: alert.title,
        analyzedAt: new Date(),
      };
      setCurrentResult(errResult);
    } finally {
      setAnalyzing(false);
    }
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-bold text-white">Analyse par Intelligence Artificielle</h1>
        <p className="text-sm text-gray-400 mt-0.5">Sélectionnez une alerte pour obtenir une analyse IA détaillée</p>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        {/* Alert selector */}
        <div className="rounded-xl border border-gray-700/60 bg-gray-800">
          <div className="border-b border-gray-700/60 p-4">
            <h3 className="text-sm font-semibold text-gray-300 mb-3">Sélectionner une alerte</h3>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-500" />
              <input
                type="text"
                placeholder="Rechercher des alertes..."
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                className="w-full rounded-lg border border-gray-700/60 bg-gray-900 pl-9 pr-3 py-2 text-sm text-white placeholder-gray-600 focus:border-violet-500 focus:outline-none"
              />
            </div>
          </div>
          <div className="overflow-y-auto max-h-[400px] divide-y divide-[#243044]/50">
            {loadingAlerts ? (
              <div className="flex items-center justify-center py-12">
                <span className="h-6 w-6 animate-spin rounded-full border-2 border-gray-700/60 border-t-blue-400" />
              </div>
            ) : alerts.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-12 text-gray-600">
                <AlertTriangle className="h-8 w-8 mb-2" />
                <p className="text-sm">Aucune alerte trouvée</p>
              </div>
            ) : (
              alerts.map(alert => (
                <button
                  key={alert._id}
                  onClick={() => handleAnalyze(alert)}
                  className={`w-full flex items-center gap-3 px-4 py-3 text-left hover:bg-white/5 transition-colors ${
                    selectedAlert?._id === alert._id ? 'bg-blue-500/10 border-l-2 border-blue-500' : ''
                  }`}
                >
                  <SeverityBadge severity={alert.severity} />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-gray-200 truncate">{alert.title}</p>
                    <p className="text-xs text-gray-500 mt-0.5">{timeAgo(alert.createdAt)}</p>
                  </div>
                  <ChevronRight className="h-4 w-4 text-gray-600 shrink-0" />
                </button>
              ))
            )}
          </div>
        </div>

        {/* Analysis result */}
        <div className="rounded-xl border border-gray-700/60 bg-gray-800">
          <div className="flex items-center gap-2 border-b border-gray-700/60 p-4">
            <Brain className="h-5 w-5 text-purple-400" />
            <h3 className="text-sm font-semibold text-gray-300">Résultat de l'analyse</h3>
          </div>

          <div className="p-5">
            {!selectedAlert && !analyzing && (
              <div className="flex flex-col items-center justify-center py-12 text-gray-600">
                <Brain className="h-10 w-10 mb-3" />
                <p className="text-sm text-center">Sélectionnez une alerte dans la liste pour démarrer l'analyse IA</p>
              </div>
            )}

            {analyzing && (
              <div className="flex flex-col items-center justify-center py-12 gap-4">
                <div className="relative">
                  <div className="h-12 w-12 animate-spin rounded-full border-2 border-purple-500/20 border-t-purple-500" />
                  <Brain className="absolute inset-0 m-auto h-5 w-5 text-purple-400" />
                </div>
                <div className="text-center">
                  <p className="text-sm font-medium text-purple-300">Analyse en cours...</p>
                  <p className="text-xs text-gray-500 mt-1">Le moteur IA traite l'alerte sélectionnée</p>
                </div>
              </div>
            )}

            {currentResult && !analyzing && (
              <div className="space-y-4">
                {/* Alert title */}
                <div className="rounded-lg border border-purple-500/20 bg-purple-500/5 px-3 py-2">
                  <p className="text-xs text-purple-400 font-medium mb-0.5">Alerte analysée</p>
                  <p className="text-sm text-gray-300">{currentResult.alertTitle}</p>
                </div>

                {currentResult.error ? (
                  <div className="rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-400">
                    <AlertTriangle className="h-4 w-4 inline mr-2" />
                    {currentResult.error}
                  </div>
                ) : (
                  <>
                    {currentResult.explanation && (
                      <div>
                        <p className="text-xs font-medium text-gray-500 uppercase tracking-wider mb-2">Explication</p>
                        <p className="text-sm text-gray-300 leading-relaxed">{currentResult.explanation}</p>
                      </div>
                    )}

                    <div className="flex flex-wrap items-center gap-3">
                      {currentResult.suggestedSeverity && (
                        <div>
                          <p className="text-xs text-gray-500 mb-1">Sévérité suggérée</p>
                          <SeverityBadge severity={currentResult.suggestedSeverity} size="md" />
                        </div>
                      )}
                      {currentResult.source && (
                        <div>
                          <p className="text-xs text-gray-500 mb-1">Source</p>
                          <span className="rounded-full bg-purple-500/20 px-2 py-0.5 text-xs text-purple-400">{currentResult.source}</span>
                        </div>
                      )}
                    </div>

                    {currentResult.confidence !== undefined && (
                      <div>
                        <div className="flex justify-between mb-1.5">
                          <p className="text-xs text-gray-500 uppercase tracking-wider">Niveau de confiance</p>
                          <span className="text-xs font-bold text-purple-400">{currentResult.confidence}%</span>
                        </div>
                        <div className="h-2 w-full rounded-full bg-[#243044]">
                          <div
                            className="h-2 rounded-full bg-gradient-to-r from-purple-600 to-purple-400 transition-all"
                            style={{ width: `${currentResult.confidence}%` }}
                          />
                        </div>
                      </div>
                    )}

                    {currentResult.recommendations?.length > 0 && (
                      <div>
                        <p className="text-xs font-medium text-gray-500 uppercase tracking-wider mb-2 flex items-center gap-1">
                          <CheckCircle className="h-3.5 w-3.5" /> Recommandations
                        </p>
                        <ol className="space-y-2">
                          {currentResult.recommendations.map((r, i) => (
                            <li key={i} className="flex gap-2 text-sm text-gray-300">
                              <span className="text-purple-400 font-bold shrink-0">{i + 1}.</span>
                              {r}
                            </li>
                          ))}
                        </ol>
                      </div>
                    )}

                    {currentResult.investigationQuestions?.length > 0 && (
                      <div>
                        <p className="text-xs font-medium text-gray-500 uppercase tracking-wider mb-2 flex items-center gap-1">
                          <HelpCircle className="h-3.5 w-3.5" /> Questions d'investigation
                        </p>
                        <ul className="space-y-2">
                          {currentResult.investigationQuestions.map((q, i) => (
                            <li key={i} className="flex gap-2 text-sm text-gray-300">
                              <span className="text-cyan-400 shrink-0">?</span>
                              {q}
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* History */}
      {history.length > 0 && (
        <div className="rounded-xl border border-gray-700/60 bg-gray-800">
          <div className="border-b border-gray-700/60 px-5 py-4">
            <h3 className="text-sm font-semibold text-gray-300">Historique des analyses ({history.length})</h3>
          </div>
          <div className="divide-y divide-[#243044]/50">
            {history.map((item, i) => (
              <button
                key={i}
                onClick={() => { setSelectedAlert({ _id: item.alertId, title: item.alertTitle }); setCurrentResult(item); }}
                className="w-full flex items-center gap-4 px-5 py-3 text-left hover:bg-white/5 transition-colors"
              >
                <Brain className="h-4 w-4 text-purple-400 shrink-0" />
                <div className="flex-1 min-w-0">
                  <p className="text-sm text-gray-300 truncate">{item.alertTitle}</p>
                  <p className="text-xs text-gray-600 mt-0.5">{formatDate(item.analyzedAt)}</p>
                </div>
                {item.confidence !== undefined && (
                  <span className="text-xs text-purple-400 font-medium shrink-0">{item.confidence}%</span>
                )}
                {item.error && <span className="text-xs text-red-400 shrink-0">Erreur</span>}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  BarChart, Bar, LineChart, Line, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend,
} from 'recharts';
import {
  ShieldAlert, Flame, Clock, TrendingUp, AlertTriangle, CheckCircle,
} from 'lucide-react';
import api from '../../services/api.js';
import { useSocket } from '../../context/SocketContext.jsx';
import StatCard from '../../components/common/StatCard.jsx';
import SeverityBadge from '../../components/common/SeverityBadge.jsx';
import StatusBadge from '../../components/common/StatusBadge.jsx';
import { SkeletonCard } from '../../components/common/LoadingSpinner.jsx';
import { formatDate, timeAgo } from '../../utils/helpers.js';

const RANGE_OPTIONS = [
  { value: '24h', label: '24 heures' },
  { value: '7d', label: '7 jours' },
  { value: '30d', label: '30 jours' },
];

const PIE_COLORS = ['#EF4444', '#F59E0B', '#3B82F6', '#06B6D4', '#8B5CF6', '#22C55E'];

const CustomTooltip = ({ active, payload, label }) => {
  if (active && payload && payload.length) {
    return (
      <div className="rounded-lg border border-[#243044] bg-[#111827] p-3 shadow-xl">
        <p className="text-xs text-gray-400 mb-1">{label}</p>
        {payload.map((entry, i) => (
          <p key={i} className="text-sm font-medium" style={{ color: entry.color }}>
            {entry.name}: {entry.value}
          </p>
        ))}
      </div>
    );
  }
  return null;
};

export default function DashboardPage() {
  const [stats, setStats] = useState(null);
  const [range, setRange] = useState('24h');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const { socket } = useSocket();
  const navigate = useNavigate();

  const fetchStats = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get(`/dashboard/stats?range=${range}`);
      setStats(res.data.data);
    } catch (err) {
      setError('Impossible de charger les statistiques du tableau de bord.');
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [range]);

  useEffect(() => {
    fetchStats();
  }, [fetchStats]);

  useEffect(() => {
    if (!socket) return;
    const handleNewAlert = () => fetchStats();
    socket.on('new_alert', handleNewAlert);
    socket.on('new_incident', handleNewAlert);
    return () => {
      socket.off('new_alert', handleNewAlert);
      socket.off('new_incident', handleNewAlert);
    };
  }, [socket, fetchStats]);

  if (error) {
    return (
      <div className="p-6">
        <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-6 text-center text-red-400">
          <AlertTriangle className="h-8 w-8 mx-auto mb-2" />
          <p>{error}</p>
          <button
            onClick={fetchStats}
            className="mt-3 rounded-lg bg-red-500/20 px-4 py-2 text-sm hover:bg-red-500/30 transition-colors"
          >
            Réessayer
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white">Tableau de Bord SOC</h1>
          <p className="text-sm text-gray-400 mt-0.5">Vue d'ensemble de la sécurité en temps réel</p>
        </div>
        <div className="flex gap-2">
          {RANGE_OPTIONS.map((opt) => (
            <button
              key={opt.value}
              onClick={() => setRange(opt.value)}
              className={`rounded-lg px-4 py-2 text-sm font-medium transition-colors ${
                range === opt.value
                  ? 'bg-[#3B82F6] text-white'
                  : 'border border-[#243044] bg-[#111827] text-gray-400 hover:text-white hover:border-[#3B82F6]/50'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-3 xl:grid-cols-6">
        {loading ? (
          Array.from({ length: 6 }).map((_, i) => <SkeletonCard key={i} />)
        ) : (
          <>
            <StatCard
              title="Total Alertes"
              value={stats?.totalAlerts ?? 0}
              icon={ShieldAlert}
              color="blue"
              subtitle={`Période: ${range}`}
            />
            <StatCard
              title="Alertes Critiques"
              value={stats?.criticalAlerts ?? 0}
              icon={AlertTriangle}
              color="red"
            />
            <StatCard
              title="Alertes Ouvertes"
              value={stats?.openAlerts ?? 0}
              icon={TrendingUp}
              color="yellow"
            />
            <StatCard
              title="Total Incidents"
              value={stats?.totalIncidents ?? 0}
              icon={Flame}
              color="orange"
            />
            <StatCard
              title="Incidents Ouverts"
              value={stats?.openIncidents ?? 0}
              icon={Flame}
              color="red"
            />
            <StatCard
              title="Résolution Moy."
              value={stats?.avgResolutionTime ? `${stats.avgResolutionTime}h` : '—'}
              icon={Clock}
              color="cyan"
              subtitle="Temps moyen"
            />
          </>
        )}
      </div>

      {/* Charts row */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Bar chart: Alerts by severity */}
        <div className="rounded-xl border border-[#243044] bg-[#111827] p-5">
          <h3 className="text-sm font-semibold text-gray-300 mb-4">Alertes par Sévérité</h3>
          {loading ? (
            <div className="skeleton h-48 rounded" />
          ) : (
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={stats?.alertsBySeverity || []}>
                <CartesianGrid strokeDasharray="3 3" stroke="#243044" />
                <XAxis dataKey="severity" tick={{ fill: '#9CA3AF', fontSize: 11 }} />
                <YAxis tick={{ fill: '#9CA3AF', fontSize: 11 }} />
                <Tooltip content={<CustomTooltip />} />
                <Bar dataKey="count" radius={[4, 4, 0, 0]}>
                  {(stats?.alertsBySeverity || []).map((entry, index) => {
                    const colorMap = {
                      CRITICAL: '#EF4444',
                      HIGH: '#F59E0B',
                      MEDIUM: '#EAB308',
                      LOW: '#3B82F6',
                      INFORMATIONAL: '#6B7280',
                    };
                    return <Cell key={index} fill={colorMap[entry.severity] || '#3B82F6'} />;
                  })}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>

        {/* Line chart: Alerts over time */}
        <div className="rounded-xl border border-[#243044] bg-[#111827] p-5">
          <h3 className="text-sm font-semibold text-gray-300 mb-4">Évolution des Alertes</h3>
          {loading ? (
            <div className="skeleton h-48 rounded" />
          ) : (
            <ResponsiveContainer width="100%" height={200}>
              <LineChart data={stats?.alertsOverTime || []}>
                <CartesianGrid strokeDasharray="3 3" stroke="#243044" />
                <XAxis dataKey="date" tick={{ fill: '#9CA3AF', fontSize: 11 }} />
                <YAxis tick={{ fill: '#9CA3AF', fontSize: 11 }} />
                <Tooltip content={<CustomTooltip />} />
                <Line
                  type="monotone"
                  dataKey="count"
                  stroke="#3B82F6"
                  strokeWidth={2}
                  dot={{ fill: '#3B82F6', r: 3 }}
                  name="Alertes"
                />
              </LineChart>
            </ResponsiveContainer>
          )}
        </div>

        {/* Pie chart: Alerts by category */}
        <div className="rounded-xl border border-[#243044] bg-[#111827] p-5">
          <h3 className="text-sm font-semibold text-gray-300 mb-4">Alertes par Catégorie</h3>
          {loading ? (
            <div className="skeleton h-48 rounded" />
          ) : (
            <ResponsiveContainer width="100%" height={200}>
              <PieChart>
                <Pie
                  data={stats?.alertsByCategory || []}
                  dataKey="count"
                  nameKey="category"
                  cx="50%"
                  cy="50%"
                  outerRadius={70}
                  innerRadius={35}
                >
                  {(stats?.alertsByCategory || []).map((_, index) => (
                    <Cell key={index} fill={PIE_COLORS[index % PIE_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip
                  formatter={(value, name) => [value, name]}
                  contentStyle={{ background: '#111827', border: '1px solid #243044', borderRadius: 8 }}
                  labelStyle={{ color: '#9CA3AF' }}
                />
                <Legend
                  iconType="circle"
                  iconSize={8}
                  wrapperStyle={{ fontSize: '11px', color: '#9CA3AF' }}
                />
              </PieChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>

      {/* Bottom row: recent alerts + top assets + analyst workload */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Recent alerts */}
        <div className="lg:col-span-2 rounded-xl border border-[#243044] bg-[#111827]">
          <div className="flex items-center justify-between p-5 border-b border-[#243044]">
            <h3 className="text-sm font-semibold text-gray-300">Alertes Récentes</h3>
            <button
              onClick={() => navigate('/alerts')}
              className="text-xs text-blue-400 hover:text-blue-300 transition-colors"
            >
              Voir tout →
            </button>
          </div>
          {loading ? (
            <div className="p-4 space-y-3">
              {Array.from({ length: 5 }).map((_, i) => (
                <div key={i} className="skeleton h-10 rounded" />
              ))}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-[#243044]">
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500">Sévérité</th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500">Titre</th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 hidden md:table-cell">Source IP</th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500">Statut</th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 hidden lg:table-cell">Date</th>
                  </tr>
                </thead>
                <tbody>
                  {(stats?.recentAlerts || []).length === 0 ? (
                    <tr>
                      <td colSpan={5} className="px-4 py-8 text-center text-sm text-gray-500">
                        Aucune alerte récente
                      </td>
                    </tr>
                  ) : (
                    (stats?.recentAlerts || []).slice(0, 10).map((alert) => (
                      <tr
                        key={alert._id}
                        onClick={() => navigate(`/alerts/${alert._id}`)}
                        className="border-b border-[#243044]/50 hover:bg-[#1F2937] cursor-pointer transition-colors"
                      >
                        <td className="px-4 py-3">
                          <SeverityBadge severity={alert.severity} />
                        </td>
                        <td className="px-4 py-3 text-sm text-gray-200 max-w-[200px] truncate">
                          {alert.title}
                        </td>
                        <td className="px-4 py-3 text-xs text-gray-400 font-mono hidden md:table-cell">
                          {alert.sourceIp || '—'}
                        </td>
                        <td className="px-4 py-3">
                          <StatusBadge status={alert.status} />
                        </td>
                        <td className="px-4 py-3 text-xs text-gray-500 hidden lg:table-cell">
                          {timeAgo(alert.createdAt)}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Right column: top assets + analyst workload */}
        <div className="space-y-6">
          {/* Top affected assets */}
          <div className="rounded-xl border border-[#243044] bg-[#111827] p-5">
            <h3 className="text-sm font-semibold text-gray-300 mb-4">Actifs les Plus Touchés</h3>
            {loading ? (
              <div className="space-y-2">
                {Array.from({ length: 4 }).map((_, i) => (
                  <div key={i} className="skeleton h-8 rounded" />
                ))}
              </div>
            ) : (
              <div className="space-y-3">
                {(stats?.topAffectedAssets || []).length === 0 ? (
                  <p className="text-sm text-gray-500 text-center py-4">Aucune donnée disponible</p>
                ) : (
                  (stats?.topAffectedAssets || []).slice(0, 5).map((asset, i) => (
                    <div key={i} className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <div className="h-6 w-6 flex-shrink-0 flex items-center justify-center rounded bg-[#1F2937] text-xs font-bold text-gray-400">
                          {i + 1}
                        </div>
                        <span className="text-sm text-gray-300 truncate">{asset.hostname || asset._id}</span>
                      </div>
                      <span className="text-xs font-semibold text-orange-400 flex-shrink-0">
                        {asset.count} alertes
                      </span>
                    </div>
                  ))
                )}
              </div>
            )}
          </div>

          {/* Analyst workload */}
          <div className="rounded-xl border border-[#243044] bg-[#111827] p-5">
            <h3 className="text-sm font-semibold text-gray-300 mb-4">Charge des Analystes</h3>
            {loading ? (
              <div className="space-y-2">
                {Array.from({ length: 3 }).map((_, i) => (
                  <div key={i} className="skeleton h-10 rounded" />
                ))}
              </div>
            ) : (
              <div className="space-y-3">
                {(stats?.analystWorkload || []).length === 0 ? (
                  <p className="text-sm text-gray-500 text-center py-4">Aucune donnée disponible</p>
                ) : (
                  (stats?.analystWorkload || []).slice(0, 5).map((analyst, i) => (
                    <div key={i}>
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-xs text-gray-300 truncate">{analyst.name || analyst._id}</span>
                        <span className="text-xs text-gray-500">{analyst.count} incidents</span>
                      </div>
                      <div className="h-1.5 w-full rounded-full bg-[#243044]">
                        <div
                          className="h-1.5 rounded-full bg-[#3B82F6] transition-all"
                          style={{
                            width: `${Math.min(100, (analyst.count / (stats?.analystWorkload?.[0]?.count || 1)) * 100)}%`,
                          }}
                        />
                      </div>
                    </div>
                  ))
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

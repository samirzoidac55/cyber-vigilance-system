import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AreaChart, Area, BarChart, Bar, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
} from 'recharts';
import {
  ShieldAlert, Flame, Clock, TrendingUp, TrendingDown,
  AlertTriangle, CheckCircle2, Activity, ArrowUpRight,
  ArrowDownRight, Minus, RefreshCw, Eye,
} from 'lucide-react';
import api from '../../services/api.js';
import { useSocket } from '../../context/SocketContext.jsx';
import SeverityBadge from '../../components/common/SeverityBadge.jsx';
import StatusBadge from '../../components/common/StatusBadge.jsx';
import { timeAgo } from '../../utils/helpers.js';

const RANGE_OPTS = [
  { value: '24h', label: '24h' },
  { value: '7d',  label: '7 jours' },
  { value: '30d', label: '30 jours' },
];

// Couleurs par sévérité — cohérentes avec le reste de l'appli
const SEV_COLORS = {
  CRITICAL:      '#F43F5E',
  HIGH:          '#F97316',
  MEDIUM:        '#EAB308',
  LOW:           '#3B82F6',
  INFORMATIONAL: '#475569',
};

const PIE_PALETTE = ['#F43F5E', '#F97316', '#EAB308', '#3B82F6', '#8B5CF6', '#06B6D4'];

// Niveau de menace global dérivé du nombre d'alertes critiques
function getThreatLevel(criticalCount) {
  if (criticalCount >= 20) return { label: 'CRITIQUE',  color: '#F43F5E', bg: 'rgba(244,63,94,0.12)',  dot: '#F43F5E' };
  if (criticalCount >= 10) return { label: 'ÉLEVÉ',     color: '#F97316', bg: 'rgba(249,115,22,0.12)', dot: '#F97316' };
  if (criticalCount >= 5)  return { label: 'MODÉRÉ',    color: '#EAB308', bg: 'rgba(234,179,8,0.12)',  dot: '#EAB308' };
  return                          { label: 'NORMAL',    color: '#10B981', bg: 'rgba(16,185,129,0.1)',   dot: '#10B981' };
}

const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;
  return (
    <div
      className="rounded-lg p-3 text-xs"
      style={{ background: '#131B2E', border: '1px solid #1A2740', boxShadow: '0 8px 24px rgba(0,0,0,0.4)' }}
    >
      <p className="mb-1" style={{ color: '#64748B' }}>{label}</p>
      {payload.map((e, i) => (
        <p key={i} className="font-semibold" style={{ color: e.color }}>
          {e.name || 'Total'}: {e.value}
        </p>
      ))}
    </div>
  );
};

export default function DashboardPage() {
  const [stats, setStats]   = useState(null);
  const [range, setRange]   = useState('24h');
  const [loading, setLoading] = useState(true);
  const [lastUpdate, setLastUpdate] = useState(null);
  const [flashNew, setFlashNew] = useState(false);
  const { socket } = useSocket();
  const navigate = useNavigate();

  const fetchStats = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get(`/dashboard/stats?range=${range}`);
      setStats(res.data.data);
      setLastUpdate(new Date());
    } catch (err) {
      console.error('Dashboard:', err);
    } finally {
      setLoading(false);
    }
  }, [range]);

  useEffect(() => { fetchStats(); }, [fetchStats]);

  useEffect(() => {
    if (!socket) return;
    const handler = () => {
      setFlashNew(true);
      setTimeout(() => setFlashNew(false), 2000);
      fetchStats();
    };
    socket.on('new_alert', handler);
    socket.on('new_incident', handler);
    return () => { socket.off('new_alert', handler); socket.off('new_incident', handler); };
  }, [socket, fetchStats]);

  const threat = getThreatLevel(stats?.criticalAlerts ?? 0);

  return (
    <div className="p-6 space-y-5" style={{ maxWidth: 1600 }}>

      {/* ── En-tête ── */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold" style={{ color: '#E2E8F0', letterSpacing: '-0.02em' }}>
            Tableau de bord
          </h1>
          <p className="text-xs mt-0.5 flex items-center gap-1.5" style={{ color: '#475569' }}>
            <Activity className="h-3 w-3" />
            Vue d'ensemble de la sécurité — mise à jour automatique
            {lastUpdate && (
              <span style={{ color: '#334155' }}>· {timeAgo(lastUpdate)}</span>
            )}
          </p>
        </div>

        <div className="flex items-center gap-3">
          {/* Niveau de menace */}
          <div
            className="flex items-center gap-2 rounded-lg px-3 py-1.5"
            style={{ background: threat.bg, border: `1px solid ${threat.color}30` }}
          >
            <div
              className="h-2 w-2 rounded-full"
              style={{ background: threat.dot, boxShadow: `0 0 6px ${threat.dot}`, animation: 'pulse 2s infinite' }}
            />
            <span className="text-xs font-bold" style={{ color: threat.color }}>
              MENACE {threat.label}
            </span>
          </div>

          {/* Sélecteur de période */}
          <div
            className="flex rounded-lg overflow-hidden"
            style={{ border: '1px solid #1A2740', background: '#0C1120' }}
          >
            {RANGE_OPTS.map((opt) => (
              <button
                key={opt.value}
                onClick={() => setRange(opt.value)}
                className="px-3 py-1.5 text-xs font-medium transition-colors"
                style={{
                  background: range === opt.value ? '#1E40AF' : 'transparent',
                  color:      range === opt.value ? '#BFDBFE' : '#475569',
                }}
              >
                {opt.label}
              </button>
            ))}
          </div>

          {/* Rafraîchir */}
          <button
            onClick={fetchStats}
            className="flex items-center justify-center h-8 w-8 rounded-lg transition-colors"
            style={{ background: '#131B2E', border: '1px solid #1A2740', color: '#64748B' }}
            title="Rafraîchir"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* ── Cartes KPI ── */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-6">
        <KpiCard
          title="Alertes totales"
          value={stats?.totalAlerts}
          loading={loading}
          icon={ShieldAlert}
          accent="#3B82F6"
          flash={flashNew}
        />
        <KpiCard
          title="Alertes critiques"
          value={stats?.criticalAlerts}
          loading={loading}
          icon={AlertTriangle}
          accent="#F43F5E"
          pulse={stats?.criticalAlerts > 0}
        />
        <KpiCard
          title="En cours"
          value={stats?.openAlerts}
          loading={loading}
          icon={TrendingUp}
          accent="#F97316"
        />
        <KpiCard
          title="Incidents actifs"
          value={stats?.openIncidents}
          loading={loading}
          icon={Flame}
          accent="#EAB308"
        />
        <KpiCard
          title="Résolus"
          value={stats?.resolvedIncidents}
          loading={loading}
          icon={CheckCircle2}
          accent="#10B981"
        />
        <KpiCard
          title="Résolution moy."
          value={stats?.avgResolutionTime ? `${stats.avgResolutionTime}h` : '—'}
          loading={loading}
          icon={Clock}
          accent="#8B5CF6"
          subtitle="Délai moyen"
        />
      </div>

      {/* ── Graphiques ligne 1 ── */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-7">

        {/* Évolution temporelle — plus large */}
        <ChartCard title="Évolution des alertes" subtitle={`Période : ${range}`} className="lg:col-span-4">
          {loading ? (
            <div className="h-[180px] skeleton rounded-lg" />
          ) : (
            <ResponsiveContainer width="100%" height={180}>
              <AreaChart data={stats?.alertsOverTime || []} margin={{ top: 4, right: 4, bottom: 0, left: -20 }}>
                <defs>
                  <linearGradient id="alertGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%"  stopColor="#3B82F6" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#3B82F6" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#1A2740" vertical={false} />
                <XAxis dataKey="date" tick={{ fill: '#475569', fontSize: 10 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: '#475569', fontSize: 10 }} axisLine={false} tickLine={false} />
                <Tooltip content={<CustomTooltip />} />
                <Area
                  type="monotone"
                  dataKey="count"
                  stroke="#3B82F6"
                  strokeWidth={2}
                  fill="url(#alertGrad)"
                  name="Alertes"
                  dot={false}
                  activeDot={{ r: 4, fill: '#3B82F6' }}
                />
              </AreaChart>
            </ResponsiveContainer>
          )}
        </ChartCard>

        {/* Répartition par sévérité */}
        <ChartCard title="Par sévérité" className="lg:col-span-3">
          {loading ? (
            <div className="h-[180px] skeleton rounded-lg" />
          ) : (
            <ResponsiveContainer width="100%" height={180}>
              <BarChart
                data={stats?.alertsBySeverity || []}
                margin={{ top: 4, right: 4, bottom: 0, left: -20 }}
                barSize={28}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#1A2740" vertical={false} />
                <XAxis dataKey="severity" tick={{ fill: '#475569', fontSize: 10 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: '#475569', fontSize: 10 }} axisLine={false} tickLine={false} />
                <Tooltip content={<CustomTooltip />} />
                <Bar dataKey="count" radius={[4, 4, 0, 0]}>
                  {(stats?.alertsBySeverity || []).map((e, i) => (
                    <Cell key={i} fill={SEV_COLORS[e.severity] || '#475569'} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          )}
        </ChartCard>
      </div>

      {/* ── Ligne 2 ── */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-7">

        {/* Alertes récentes — table avec hover */}
        <div
          className="lg:col-span-4 rounded-xl overflow-hidden"
          style={{ background: '#0C1120', border: '1px solid #1A2740' }}
        >
          <div
            className="flex items-center justify-between px-5 py-3.5"
            style={{ borderBottom: '1px solid #1A2740' }}
          >
            <div className="flex items-center gap-2">
              <h3 className="text-sm font-semibold" style={{ color: '#CBD5E1' }}>Alertes récentes</h3>
              {flashNew && (
                <span
                  className="rounded-full px-2 py-0.5 text-[10px] font-bold"
                  style={{ background: 'rgba(244,63,94,0.2)', color: '#F43F5E', animation: 'fadein 0.3s' }}
                >
                  NOUVEAU
                </span>
              )}
            </div>
            <button
              onClick={() => navigate('/alerts')}
              className="flex items-center gap-1 text-xs transition-colors"
              style={{ color: '#3B82F6' }}
            >
              Voir tout <ArrowUpRight className="h-3 w-3" />
            </button>
          </div>

          {loading ? (
            <div className="p-4 space-y-2">
              {[...Array(6)].map((_, i) => <div key={i} className="skeleton h-9 rounded" />)}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr style={{ borderBottom: '1px solid #1A2740' }}>
                    {['Sévérité', 'Titre', 'Source IP', 'Statut', 'Reçu'].map((h) => (
                      <th
                        key={h}
                        className="px-4 py-2.5 text-left text-[10px] font-semibold uppercase tracking-wider"
                        style={{ color: '#334155' }}
                      >
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {!(stats?.recentAlerts?.length) ? (
                    <tr>
                      <td colSpan={5} className="px-4 py-10 text-center text-sm" style={{ color: '#334155' }}>
                        Aucune alerte récente
                      </td>
                    </tr>
                  ) : (
                    stats.recentAlerts.slice(0, 8).map((alert) => (
                      <tr
                        key={alert._id}
                        onClick={() => navigate(`/alerts/${alert._id}`)}
                        className="cursor-pointer transition-colors"
                        style={{ borderBottom: '1px solid #0F1829' }}
                        onMouseEnter={e => e.currentTarget.style.background = '#131B2E'}
                        onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
                      >
                        <td className="px-4 py-2.5">
                          <SeverityBadge severity={alert.severity} />
                        </td>
                        <td className="px-4 py-2.5 text-xs max-w-[180px]">
                          <span className="truncate block" style={{ color: '#94A3B8' }}>{alert.title}</span>
                        </td>
                        <td className="px-4 py-2.5 text-[11px] font-mono" style={{ color: '#475569' }}>
                          {alert.sourceIp || '—'}
                        </td>
                        <td className="px-4 py-2.5">
                          <StatusBadge status={alert.status} />
                        </td>
                        <td className="px-4 py-2.5 text-[11px]" style={{ color: '#334155' }}>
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

        {/* Colonne droite */}
        <div className="lg:col-span-3 space-y-4">

          {/* Répartition par catégorie (donut) */}
          <ChartCard title="Par catégorie">
            {loading ? (
              <div className="h-[160px] skeleton rounded-lg" />
            ) : (
              <div className="flex items-center gap-4">
                <ResponsiveContainer width={130} height={130}>
                  <PieChart>
                    <Pie
                      data={stats?.alertsByCategory || []}
                      dataKey="count"
                      cx="50%" cy="50%"
                      innerRadius={38} outerRadius={58}
                      paddingAngle={2}
                    >
                      {(stats?.alertsByCategory || []).map((_, i) => (
                        <Cell key={i} fill={PIE_PALETTE[i % PIE_PALETTE.length]} stroke="transparent" />
                      ))}
                    </Pie>
                    <Tooltip
                      formatter={(v, n) => [v, n]}
                      contentStyle={{ background: '#131B2E', border: '1px solid #1A2740', borderRadius: 8, fontSize: 11 }}
                    />
                  </PieChart>
                </ResponsiveContainer>
                <div className="space-y-1.5 flex-1 min-w-0">
                  {(stats?.alertsByCategory || []).slice(0, 5).map((cat, i) => (
                    <div key={i} className="flex items-center gap-2">
                      <div
                        className="h-2 w-2 rounded-sm flex-shrink-0"
                        style={{ background: PIE_PALETTE[i % PIE_PALETTE.length] }}
                      />
                      <span className="text-[11px] truncate flex-1" style={{ color: '#64748B' }}>
                        {cat.category}
                      </span>
                      <span className="text-[11px] font-semibold" style={{ color: '#94A3B8' }}>
                        {cat.count}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </ChartCard>

          {/* Actifs les plus touchés */}
          <div
            className="rounded-xl p-4"
            style={{ background: '#0C1120', border: '1px solid #1A2740' }}
          >
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-xs font-semibold" style={{ color: '#94A3B8' }}>Actifs exposés</h3>
              <Eye className="h-3.5 w-3.5" style={{ color: '#334155' }} />
            </div>
            {loading ? (
              <div className="space-y-2">
                {[...Array(4)].map((_, i) => <div key={i} className="skeleton h-7 rounded" />)}
              </div>
            ) : (
              <div className="space-y-2">
                {!(stats?.topAffectedAssets?.length) ? (
                  <p className="text-xs text-center py-3" style={{ color: '#334155' }}>Aucune donnée</p>
                ) : (
                  stats.topAffectedAssets.slice(0, 5).map((asset, i) => {
                    const max = stats.topAffectedAssets[0]?.count || 1;
                    const pct = Math.round((asset.count / max) * 100);
                    return (
                      <div key={i}>
                        <div className="flex items-center justify-between mb-0.5">
                          <span className="text-[11px] truncate" style={{ color: '#64748B' }}>
                            {asset.hostname || asset._id}
                          </span>
                          <span className="text-[11px] font-semibold flex-shrink-0 ml-2" style={{ color: '#F97316' }}>
                            {asset.count}
                          </span>
                        </div>
                        <div className="h-1 rounded-full" style={{ background: '#1A2740' }}>
                          <div
                            className="h-1 rounded-full transition-all"
                            style={{
                              width: `${pct}%`,
                              background: i === 0
                                ? 'linear-gradient(90deg, #F43F5E, #F97316)'
                                : '#2563EB',
                            }}
                          />
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            )}
          </div>

          {/* Charge analystes */}
          <div
            className="rounded-xl p-4"
            style={{ background: '#0C1120', border: '1px solid #1A2740' }}
          >
            <h3 className="text-xs font-semibold mb-3" style={{ color: '#94A3B8' }}>Charge des analystes</h3>
            {loading ? (
              <div className="space-y-2">
                {[...Array(3)].map((_, i) => <div key={i} className="skeleton h-8 rounded" />)}
              </div>
            ) : (
              <div className="space-y-2">
                {!(stats?.analystWorkload?.length) ? (
                  <p className="text-xs text-center py-3" style={{ color: '#334155' }}>Aucune donnée</p>
                ) : (
                  stats.analystWorkload.slice(0, 4).map((a, i) => {
                    const max = stats.analystWorkload[0]?.count || 1;
                    return (
                      <div key={i} className="flex items-center gap-2">
                        <div
                          className="flex h-6 w-6 flex-shrink-0 items-center justify-center rounded-md text-[10px] font-bold"
                          style={{ background: 'rgba(37,99,235,0.15)', color: '#60A5FA' }}
                        >
                          {(a.name || a._id || '?').slice(0, 2).toUpperCase()}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex justify-between mb-0.5">
                            <span className="text-[11px] truncate" style={{ color: '#64748B' }}>
                              {(a.name || a._id || 'Anonyme').split(' ')[0]}
                            </span>
                            <span className="text-[11px]" style={{ color: '#475569' }}>{a.count}</span>
                          </div>
                          <div className="h-1 rounded-full" style={{ background: '#1A2740' }}>
                            <div
                              className="h-1 rounded-full"
                              style={{ width: `${Math.round((a.count / max) * 100)}%`, background: '#2563EB' }}
                            />
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            )}
          </div>

        </div>
      </div>

      <style>{`
        @keyframes pulse { 0%,100%{opacity:1} 50%{opacity:.4} }
        @keyframes fadein { from{opacity:0;transform:scale(.9)} to{opacity:1;transform:scale(1)} }
      `}</style>
    </div>
  );
}

/* ── Composants locaux ── */

function KpiCard({ title, value, loading, icon: Icon, accent, subtitle, flash, pulse }) {
  return (
    <div
      className="rounded-xl p-4 transition-all"
      style={{
        background: '#0C1120',
        border: `1px solid ${flash ? accent + '60' : '#1A2740'}`,
        boxShadow: pulse ? `0 0 20px ${accent}25` : 'none',
        transition: 'border-color 0.3s, box-shadow 0.3s',
      }}
    >
      <div className="flex items-center justify-between mb-3">
        <span className="text-[11px] font-medium" style={{ color: '#475569' }}>{title}</span>
        <div
          className="flex h-7 w-7 items-center justify-center rounded-lg"
          style={{ background: `${accent}18` }}
        >
          <Icon className="h-3.5 w-3.5" style={{ color: accent }} />
        </div>
      </div>
      {loading ? (
        <div className="skeleton h-8 w-16 rounded" />
      ) : (
        <p
          className="text-2xl font-bold leading-none"
          style={{
            color: '#E2E8F0',
            letterSpacing: '-0.03em',
          }}
        >
          {value ?? '—'}
        </p>
      )}
      {subtitle && !loading && (
        <p className="mt-1 text-[10px]" style={{ color: '#334155' }}>{subtitle}</p>
      )}
    </div>
  );
}

function ChartCard({ title, subtitle, children, className = '' }) {
  return (
    <div
      className={`rounded-xl p-4 ${className}`}
      style={{ background: '#0C1120', border: '1px solid #1A2740' }}
    >
      <div className="flex items-baseline justify-between mb-3">
        <h3 className="text-xs font-semibold" style={{ color: '#94A3B8' }}>{title}</h3>
        {subtitle && <span className="text-[10px]" style={{ color: '#334155' }}>{subtitle}</span>}
      </div>
      {children}
    </div>
  );
}

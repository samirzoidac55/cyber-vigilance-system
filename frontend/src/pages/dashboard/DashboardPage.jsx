import { useEffect, useState, useRef } from 'react';
import { Link } from 'react-router-dom';
import {
  AreaChart, Area, BarChart, Bar, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer, Cell, PieChart, Pie, Legend
} from 'recharts';
import api from '../../services/api.js';
import { useSocket } from '../../context/SocketContext.jsx';
import { formatDate } from '../../utils/helpers.js';

const SEVERITY_COLORS = {
  CRITICAL: '#ef4444',
  HIGH:     '#f59e0b',
  MEDIUM:   '#8470ff',
  LOW:      '#22c55e',
  INFO:     '#06b6d4',
};

const STATUS_COLORS = {
  OPEN:        '#ef4444',
  IN_PROGRESS: '#f59e0b',
  RESOLVED:    '#22c55e',
  CLOSED:      '#6b7280',
};

export default function DashboardPage() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [recentAlerts, setRecentAlerts] = useState([]);
  const { socket } = useSocket();
  const flashRef = useRef(null);

  const fetchStats = async () => {
    try {
      const r = await api.get('/dashboard/stats');
      setStats(r.data.data);
      setRecentAlerts(r.data.data.recentAlerts || []);
    } catch {}
    setLoading(false);
  };

  useEffect(() => { fetchStats(); }, []);

  useEffect(() => {
    if (!socket) return;
    const handler = (alert) => {
      setRecentAlerts(prev => [alert, ...prev.slice(0, 9)]);
      if (flashRef.current) {
        flashRef.current.classList.add('alert-new-row');
        setTimeout(() => flashRef.current?.classList.remove('alert-new-row'), 2000);
      }
    };
    socket.on('new_alert', handler);
    return () => socket.off('new_alert', handler);
  }, [socket]);

  if (loading) return <PageSkeleton />;

  const s = stats || {};

  const kpiCards = [
    {
      title: 'Alertes totales',
      value: s.totalAlerts ?? 0,
      sub: 'Depuis le début',
      delta: s.alertDelta ?? null,
      color: 'violet',
      icon: (
        <svg className="fill-current" width="20" height="20" viewBox="0 0 20 20">
          <path d="M10 2a7 7 0 1 0 0 14A7 7 0 0 0 10 2zm0 2a1 1 0 1 1 0 2 1 1 0 0 1 0-2zm1 9H9V9h2v4z" />
        </svg>
      ),
    },
    {
      title: 'Alertes ouvertes',
      value: s.openAlerts ?? 0,
      sub: 'En attente de traitement',
      delta: null,
      color: 'red',
      icon: (
        <svg className="fill-current" width="20" height="20" viewBox="0 0 20 20">
          <circle cx="10" cy="10" r="8" fillOpacity=".2" />
          <path d="M10 6v4l3 3-1.4 1.4L8 11.4V6h2z" />
        </svg>
      ),
    },
    {
      title: 'Incidents actifs',
      value: s.activeIncidents ?? 0,
      sub: 'En cours de résolution',
      delta: null,
      color: 'amber',
      icon: (
        <svg className="fill-current" width="20" height="20" viewBox="0 0 20 20">
          <path d="M10 2C5.6 2 2 5.6 2 10s3.6 8 8 8 8-3.6 8-8-3.6-8-8-8zm0 12c-.6 0-1-.4-1-1s.4-1 1-1 1 .4 1 1-.4 1-1 1zm1-3H9V6h2v5z" />
        </svg>
      ),
    },
    {
      title: 'Taux de résolution',
      value: `${s.resolutionRate ?? 0}%`,
      sub: '7 derniers jours',
      delta: s.resolutionDelta ?? null,
      color: 'green',
      icon: (
        <svg className="fill-current" width="20" height="20" viewBox="0 0 20 20">
          <path d="M10 2a8 8 0 1 0 0 16A8 8 0 0 0 10 2zm4.6 5.6-5.4 5.4-2.8-2.8 1.4-1.4 1.4 1.4 4-4 1.4 1.4z" />
        </svg>
      ),
    },
    {
      title: 'Alertes critiques',
      value: s.criticalAlerts ?? 0,
      sub: 'Priorité maximale',
      delta: null,
      color: 'red',
      icon: (
        <svg className="fill-current" width="20" height="20" viewBox="0 0 20 20">
          <path d="M10 2 1 17h18L10 2zm0 3 6.5 11h-13L10 5zm-1 5v3h2v-3H9zm0 4v2h2v-2H9z" />
        </svg>
      ),
    },
    {
      title: 'Analystes actifs',
      value: s.activeAnalysts ?? 0,
      sub: `Sur ${s.totalAnalysts ?? 0} au total`,
      delta: null,
      color: 'sky',
      icon: (
        <svg className="fill-current" width="20" height="20" viewBox="0 0 20 20">
          <path d="M10 10a3 3 0 1 0 0-6 3 3 0 0 0 0 6zm0 1c-3.3 0-6 1.8-6 4v1h12v-1c0-2.2-2.7-4-6-4z" />
        </svg>
      ),
    },
  ];

  const colorMap = {
    violet: { bg: 'bg-violet-500/15', text: 'text-violet-400' },
    red:    { bg: 'bg-red-500/15',    text: 'text-red-400'    },
    amber:  { bg: 'bg-amber-500/15',  text: 'text-amber-400'  },
    green:  { bg: 'bg-green-500/15',  text: 'text-green-400'  },
    sky:    { bg: 'bg-sky-500/15',    text: 'text-sky-400'    },
  };

  return (
    <div className="px-4 sm:px-6 lg:px-8 py-8 w-full max-w-9xl mx-auto">

      {/* Page header */}
      <div className="sm:flex sm:justify-between sm:items-center mb-8">
        <div>
          <h1 className="text-2xl font-bold text-gray-100">Tableau de bord</h1>
          <p className="text-sm text-gray-500 mt-0.5">Centre Opérationnel de Sécurité — vue en temps réel</p>
        </div>
        <div className="flex items-center gap-2 mt-4 sm:mt-0">
          <button
            onClick={fetchStats}
            className="inline-flex items-center gap-1.5 bg-gray-700/60 hover:bg-gray-700 text-gray-300 text-sm px-3 py-1.5 rounded-lg transition-colors"
          >
            <svg className="fill-current w-3.5 h-3.5" viewBox="0 0 14 14">
              <path d="M7 2a5 5 0 1 0 5 5 1 1 0 0 1 2 0A7 7 0 1 1 7 0a7 7 0 0 1 4.9 2H14v4l-5-2.5 5-2.5v1a5 5 0 0 0-7-4.5A5 5 0 0 0 7 2z" />
            </svg>
            Actualiser
          </button>
          <Link
            to="/alerts"
            className="inline-flex items-center gap-1.5 bg-violet-600 hover:bg-violet-500 text-white text-sm px-3 py-1.5 rounded-lg transition-colors"
          >
            Voir les alertes
          </Link>
        </div>
      </div>

      {/* KPI Grid */}
      <div className="grid grid-cols-12 gap-6 mb-6">
        {kpiCards.map((card) => {
          const c = colorMap[card.color] || colorMap.violet;
          return (
            <div key={card.title} className="col-span-full sm:col-span-6 xl:col-span-4 bg-gray-800 shadow-xs rounded-xl p-5">
              <div className="flex items-start justify-between">
                <div>
                  <div className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1">
                    {card.title}
                  </div>
                  <div className="flex items-baseline gap-2">
                    <span className="text-3xl font-bold text-gray-100">{card.value}</span>
                    {card.delta !== null && card.delta !== undefined && (
                      <span className={`text-sm font-medium px-1.5 rounded-full ${
                        card.delta >= 0
                          ? 'text-green-700 bg-green-500/20'
                          : 'text-red-700 bg-red-500/20'
                      }`}>
                        {card.delta >= 0 ? '+' : ''}{card.delta}%
                      </span>
                    )}
                  </div>
                  <div className="text-sm text-gray-500 mt-1">{card.sub}</div>
                </div>
                <div className={`w-10 h-10 rounded-lg ${c.bg} ${c.text} flex items-center justify-center shrink-0`}>
                  {card.icon}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Charts row */}
      <div className="grid grid-cols-12 gap-6 mb-6">

        {/* Trend chart */}
        <div className="col-span-full xl:col-span-8 bg-gray-800 shadow-xs rounded-xl">
          <header className="px-5 py-4 border-b border-gray-700/60">
            <h2 className="font-semibold text-gray-100">Évolution des alertes — 7 derniers jours</h2>
          </header>
          <div className="p-5">
            <ResponsiveContainer width="100%" height={220}>
              <AreaChart data={s.alertTrend || []} margin={{ top: 5, right: 10, bottom: 0, left: -10 }}>
                <defs>
                  <linearGradient id="gViolet" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%"  stopColor="#8470ff" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#8470ff" stopOpacity={0}   />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#374151" vertical={false} />
                <XAxis dataKey="date" tick={{ fill: '#6b7280', fontSize: 11 }} tickLine={false} axisLine={false} />
                <YAxis tick={{ fill: '#6b7280', fontSize: 11 }} tickLine={false} axisLine={false} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#1f2937', border: '1px solid #374151', borderRadius: '8px' }}
                  labelStyle={{ color: '#9ca3af', fontSize: 12 }}
                  itemStyle={{ color: '#e5e7eb' }}
                />
                <Area
                  type="monotone"
                  dataKey="count"
                  stroke="#8470ff"
                  strokeWidth={2}
                  fill="url(#gViolet)"
                  dot={false}
                  activeDot={{ r: 4, fill: '#8470ff' }}
                  name="Alertes"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Pie chart */}
        <div className="col-span-full xl:col-span-4 bg-gray-800 shadow-xs rounded-xl">
          <header className="px-5 py-4 border-b border-gray-700/60">
            <h2 className="font-semibold text-gray-100">Répartition par sévérité</h2>
          </header>
          <div className="p-5">
            <ResponsiveContainer width="100%" height={220}>
              <PieChart>
                <Pie
                  data={s.severityDistribution || []}
                  cx="50%"
                  cy="50%"
                  innerRadius={55}
                  outerRadius={80}
                  paddingAngle={3}
                  dataKey="value"
                >
                  {(s.severityDistribution || []).map((entry) => (
                    <Cell key={entry.name} fill={SEVERITY_COLORS[entry.name] || '#6b7280'} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{ backgroundColor: '#1f2937', border: '1px solid #374151', borderRadius: '8px' }}
                  itemStyle={{ color: '#e5e7eb' }}
                />
                <Legend
                  iconType="circle"
                  iconSize={8}
                  formatter={(v) => <span style={{ color: '#9ca3af', fontSize: 12 }}>{v}</span>}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Bottom row */}
      <div className="grid grid-cols-12 gap-6">

        {/* Recent alerts table */}
        <div className="col-span-full xl:col-span-8 bg-gray-800 shadow-xs rounded-xl">
          <header className="px-5 py-4 border-b border-gray-700/60 flex items-center justify-between">
            <h2 className="font-semibold text-gray-100">Alertes récentes</h2>
            <Link to="/alerts" className="text-sm text-violet-400 hover:text-violet-300 transition-colors">
              Voir tout →
            </Link>
          </header>
          <div className="p-3">
            <div className="overflow-x-auto">
              <table className="table-auto w-full text-gray-300">
                <thead className="text-xs uppercase text-gray-500 bg-gray-700/50 rounded">
                  <tr>
                    <th className="p-2"><div className="font-semibold text-left">Titre</div></th>
                    <th className="p-2"><div className="font-semibold text-center">Sévérité</div></th>
                    <th className="p-2"><div className="font-semibold text-center">Statut</div></th>
                    <th className="p-2"><div className="font-semibold text-center">Heure</div></th>
                  </tr>
                </thead>
                <tbody className="text-sm divide-y divide-gray-700/60">
                  {recentAlerts.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="p-6 text-center text-gray-500">Aucune alerte récente</td>
                    </tr>
                  ) : (
                    recentAlerts.map((alert, i) => (
                      <tr
                        key={alert._id}
                        ref={i === 0 ? flashRef : null}
                        className="hover:bg-gray-700/30 transition-colors"
                      >
                        <td className="p-2">
                          <Link
                            to={`/alerts/${alert._id}`}
                            className="font-medium text-gray-100 hover:text-violet-400 transition-colors truncate block max-w-xs"
                          >
                            {alert.title}
                          </Link>
                          <div className="text-xs text-gray-500 mt-0.5">{alert.source || alert.category}</div>
                        </td>
                        <td className="p-2">
                          <div className="flex justify-center">
                            <SeverityBadge severity={alert.severity} />
                          </div>
                        </td>
                        <td className="p-2">
                          <div className="flex justify-center">
                            <StatusBadge status={alert.status} />
                          </div>
                        </td>
                        <td className="p-2">
                          <div className="text-xs text-gray-500 text-center">
                            {formatDate(alert.createdAt)}
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Category bar chart */}
        <div className="col-span-full xl:col-span-4 bg-gray-800 shadow-xs rounded-xl">
          <header className="px-5 py-4 border-b border-gray-700/60">
            <h2 className="font-semibold text-gray-100">Top catégories</h2>
          </header>
          <div className="p-5">
            <ResponsiveContainer width="100%" height={260}>
              <BarChart
                data={(s.categoryDistribution || []).slice(0, 6)}
                layout="vertical"
                margin={{ top: 0, right: 10, bottom: 0, left: 10 }}
              >
                <XAxis type="number" tick={{ fill: '#6b7280', fontSize: 11 }} tickLine={false} axisLine={false} />
                <YAxis
                  type="category"
                  dataKey="name"
                  tick={{ fill: '#9ca3af', fontSize: 11 }}
                  tickLine={false}
                  axisLine={false}
                  width={90}
                />
                <Tooltip
                  contentStyle={{ backgroundColor: '#1f2937', border: '1px solid #374151', borderRadius: '8px' }}
                  itemStyle={{ color: '#e5e7eb' }}
                  cursor={{ fill: 'rgba(255,255,255,0.03)' }}
                />
                <Bar dataKey="count" radius={[0, 4, 4, 0]} maxBarSize={16} name="Alertes">
                  {(s.categoryDistribution || []).slice(0, 6).map((_, i) => (
                    <Cell key={i} fill={i === 0 ? '#8470ff' : i === 1 ? '#06b6d4' : '#374151'} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

      </div>
    </div>
  );
}

function SeverityBadge({ severity }) {
  const cfg = {
    CRITICAL: 'bg-red-500/20 text-red-400',
    HIGH:     'bg-amber-500/20 text-amber-400',
    MEDIUM:   'bg-violet-500/20 text-violet-400',
    LOW:      'bg-green-500/20 text-green-400',
    INFO:     'bg-sky-500/20 text-sky-400',
  };
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold ${cfg[severity] || 'bg-gray-700 text-gray-400'}`}>
      {severity}
    </span>
  );
}

function StatusBadge({ status }) {
  const cfg = {
    OPEN:        'bg-red-500/20 text-red-400',
    IN_PROGRESS: 'bg-amber-500/20 text-amber-400',
    RESOLVED:    'bg-green-500/20 text-green-400',
    CLOSED:      'bg-gray-700 text-gray-400',
  };
  const labels = {
    OPEN: 'Ouvert', IN_PROGRESS: 'En cours', RESOLVED: 'Résolu', CLOSED: 'Fermé',
  };
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold ${cfg[status] || 'bg-gray-700 text-gray-400'}`}>
      {labels[status] || status}
    </span>
  );
}

function PageSkeleton() {
  return (
    <div className="px-4 sm:px-6 lg:px-8 py-8 w-full max-w-9xl mx-auto">
      <div className="mb-8">
        <div className="skeleton h-8 w-48 rounded mb-2" />
        <div className="skeleton h-4 w-72 rounded" />
      </div>
      <div className="grid grid-cols-12 gap-6 mb-6">
        {[...Array(6)].map((_, i) => (
          <div key={i} className="col-span-full sm:col-span-6 xl:col-span-4 bg-gray-800 rounded-xl p-5">
            <div className="skeleton h-4 w-24 rounded mb-3" />
            <div className="skeleton h-10 w-16 rounded mb-2" />
            <div className="skeleton h-3 w-32 rounded" />
          </div>
        ))}
      </div>
      <div className="grid grid-cols-12 gap-6">
        <div className="col-span-full xl:col-span-8 bg-gray-800 rounded-xl h-72 skeleton" />
        <div className="col-span-full xl:col-span-4 bg-gray-800 rounded-xl h-72 skeleton" />
      </div>
    </div>
  );
}

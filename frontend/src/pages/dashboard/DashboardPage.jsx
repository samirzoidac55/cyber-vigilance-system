import { useEffect, useState, useRef } from 'react';
import { Link } from 'react-router-dom';
import { AreaChart, Area, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell, PieChart, Pie, Legend } from 'recharts';
import api from '../../services/api.js';
import { useSocket } from '../../context/SocketContext.jsx';
import { formatDate } from '../../utils/helpers.js';

const SEV_COLOR = { CRITICAL:'#ef4444', HIGH:'#f59e0b', MEDIUM:'#f97316', LOW:'#22c55e', INFO:'#06b6d4' };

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
      flashRef.current?.classList.add('alert-new-row');
      setTimeout(() => flashRef.current?.classList.remove('alert-new-row'), 2000);
    };
    socket.on('new_alert', handler);
    return () => socket.off('new_alert', handler);
  }, [socket]);

  if (loading) return <Skeleton />;
  const s = stats || {};

  // Transform API data to chart-friendly format
  // API returns { _id, count } — charts need { date/name, value/count }
  const alertTrend = (s.alertsOverTime || []).map(d => ({ date: d._id?.slice(5), count: d.count }));
  const severityDist = (s.alertsBySeverity || []).map(d => ({ name: d._id, value: d.count }));
  const categoryDist = (s.alertsByCategory || []).slice(0, 6).map(d => ({ name: d._id, count: d.count }));

  // Resolution rate = resolved / total incidents
  const totalInc = (s.openIncidents ?? 0) + (s.resolvedIncidents ?? 0);
  const resolutionRate = totalInc > 0 ? Math.round((s.resolvedIncidents / totalInc) * 100) : 0;

  const kpis = [
    { label:'Alertes totales',   value: s.totalAlerts ?? 0,        sub:'Depuis le début',          color:'#f97316', bg:'#fff7ed' },
    { label:'Alertes ouvertes',  value: s.openAlerts ?? 0,         sub:'En attente de traitement',  color:'#ef4444', bg:'#fef2f2' },
    { label:'Incidents actifs',  value: s.openIncidents ?? 0,      sub:'En cours de résolution',    color:'#f59e0b', bg:'#fffbeb' },
    { label:'Taux de résolution',value:`${resolutionRate}%`,       sub:'7 derniers jours',          color:'#22c55e', bg:'#f0fdf4' },
    { label:'Alertes critiques', value: s.criticalAlerts ?? 0,     sub:'Priorité maximale',         color:'#ef4444', bg:'#fef2f2' },
    { label:'Analystes actifs',  value: s.activeAnalysts ?? 0,     sub:'Analystes SOC en service',  color:'#06b6d4', bg:'#ecfeff' },
  ];

  return (
    <div style={{ padding:'28px 32px', maxWidth:'1400px' }}>

      {/* Page header */}
      <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', marginBottom:'24px' }}>
        <div>
          <h1 style={{ fontSize:'22px', fontWeight:700, color:'#111827', margin:0 }}>Dashboard</h1>
          <p style={{ fontSize:'13px', color:'#6b7280', margin:'4px 0 0' }}>Centre Opérationnel de Sécurité — vue en temps réel</p>
        </div>
        <div style={{ display:'flex', gap:'8px' }}>
          <button onClick={fetchStats} style={{ display:'flex', alignItems:'center', gap:'6px', padding:'7px 14px', borderRadius:'7px', border:'1px solid #e5e7eb', background:'#fff', fontSize:'13px', color:'#374151', cursor:'pointer', fontFamily:'inherit' }}>
            <svg width="13" height="13" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><path strokeLinecap="round" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"/></svg>
            Actualiser
          </button>
          <Link to="/alerts" style={{ display:'flex', alignItems:'center', gap:'6px', padding:'7px 14px', borderRadius:'7px', background:'#f97316', fontSize:'13px', color:'#fff', textDecoration:'none', fontWeight:600 }}>
            Voir les alertes →
          </Link>
        </div>
      </div>

      {/* KPI cards */}
      <div style={{ display:'grid', gridTemplateColumns:'repeat(6,1fr)', gap:'16px', marginBottom:'20px' }}>
        {kpis.map(k => (
          <div key={k.label} style={{ background:'#fff', border:'1px solid #e5e7eb', borderRadius:'10px', padding:'18px 20px', boxShadow:'0 1px 3px rgba(0,0,0,0.05)' }}>
            <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', marginBottom:'10px' }}>
              <span style={{ fontSize:'11px', fontWeight:600, color:'#6b7280', textTransform:'uppercase', letterSpacing:'0.05em' }}>{k.label}</span>
              <div style={{ width:'30px', height:'30px', borderRadius:'8px', background:k.bg, display:'flex', alignItems:'center', justifyContent:'center' }}>
                <span style={{ width:'8px', height:'8px', borderRadius:'50%', background:k.color, display:'block' }}/>
              </div>
            </div>
            <span style={{ fontSize:'28px', fontWeight:800, color:'#111827', display:'block', lineHeight:1 }}>{k.value}</span>
            <span style={{ fontSize:'11px', color:'#9ca3af', marginTop:'4px', display:'block' }}>{k.sub}</span>
          </div>
        ))}
      </div>

      {/* Charts row */}
      <div style={{ display:'grid', gridTemplateColumns:'2fr 1fr', gap:'16px', marginBottom:'20px' }}>

        {/* Area chart */}
        <div style={{ background:'#fff', border:'1px solid #e5e7eb', borderRadius:'10px', boxShadow:'0 1px 3px rgba(0,0,0,0.05)' }}>
          <div style={{ padding:'16px 20px', borderBottom:'1px solid #f3f4f6' }}>
            <h2 style={{ fontSize:'14px', fontWeight:600, color:'#111827', margin:0 }}>Évolution des alertes — 7 derniers jours</h2>
          </div>
          <div style={{ padding:'16px 20px' }}>
            <ResponsiveContainer width="100%" height={200}>
              <AreaChart data={alertTrend} margin={{ top:4, right:4, bottom:0, left:-16 }}>
                <defs>
                  <linearGradient id="gOrange" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#f97316" stopOpacity={0.15}/>
                    <stop offset="95%" stopColor="#f97316" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" vertical={false}/>
                <XAxis dataKey="date" tick={{ fill:'#9ca3af', fontSize:11 }} tickLine={false} axisLine={false}/>
                <YAxis tick={{ fill:'#9ca3af', fontSize:11 }} tickLine={false} axisLine={false}/>
                <Tooltip contentStyle={{ background:'#fff', border:'1px solid #e5e7eb', borderRadius:'8px', fontSize:12 }} labelStyle={{ color:'#374151' }}/>
                <Area type="monotone" dataKey="count" stroke="#f97316" strokeWidth={2} fill="url(#gOrange)" dot={false} activeDot={{ r:4, fill:'#f97316' }} name="Alertes"/>
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Pie */}
        <div style={{ background:'#fff', border:'1px solid #e5e7eb', borderRadius:'10px', boxShadow:'0 1px 3px rgba(0,0,0,0.05)' }}>
          <div style={{ padding:'16px 20px', borderBottom:'1px solid #f3f4f6' }}>
            <h2 style={{ fontSize:'14px', fontWeight:600, color:'#111827', margin:0 }}>Répartition sévérité</h2>
          </div>
          <div style={{ padding:'8px 0' }}>
            <ResponsiveContainer width="100%" height={200}>
              <PieChart>
                <Pie data={severityDist} cx="50%" cy="50%" innerRadius={50} outerRadius={75} paddingAngle={3} dataKey="value">
                  {severityDist.map(e => <Cell key={e.name} fill={SEV_COLOR[e.name] || '#e5e7eb'}/>)}
                </Pie>
                <Tooltip contentStyle={{ background:'#fff', border:'1px solid #e5e7eb', borderRadius:'8px', fontSize:12 }}/>
                <Legend iconType="circle" iconSize={8} formatter={v => <span style={{ color:'#374151', fontSize:12 }}>{v}</span>}/>
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Bottom row */}
      <div style={{ display:'grid', gridTemplateColumns:'2fr 1fr', gap:'16px' }}>

        {/* Recent alerts table */}
        <div style={{ background:'#fff', border:'1px solid #e5e7eb', borderRadius:'10px', boxShadow:'0 1px 3px rgba(0,0,0,0.05)' }}>
          <div style={{ padding:'16px 20px', borderBottom:'1px solid #f3f4f6', display:'flex', justifyContent:'space-between', alignItems:'center' }}>
            <h2 style={{ fontSize:'14px', fontWeight:600, color:'#111827', margin:0 }}>Alertes récentes</h2>
            <Link to="/alerts" style={{ fontSize:'12px', color:'#f97316', textDecoration:'none', fontWeight:500 }}>Voir tout →</Link>
          </div>
          <div style={{ overflowX:'auto' }}>
            <table style={{ width:'100%', borderCollapse:'collapse', fontSize:'13px' }}>
              <thead>
                <tr style={{ background:'#f9fafb' }}>
                  {['Titre','Sévérité','Statut','Date'].map(h => (
                    <th key={h} style={{ padding:'10px 16px', textAlign:'left', fontSize:'11px', fontWeight:600, color:'#6b7280', textTransform:'uppercase', letterSpacing:'0.05em', borderBottom:'1px solid #f3f4f6' }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {recentAlerts.length === 0 ? (
                  <tr><td colSpan={4} style={{ padding:'24px', textAlign:'center', color:'#9ca3af', fontSize:'13px' }}>Aucune alerte récente</td></tr>
                ) : recentAlerts.map((a, i) => (
                  <tr key={a._id} ref={i===0?flashRef:null} style={{ borderBottom:'1px solid #f9fafb' }}
                    onMouseOver={e=>e.currentTarget.style.background='#fafafa'}
                    onMouseOut={e=>e.currentTarget.style.background='transparent'}>
                    <td style={{ padding:'11px 16px' }}>
                      <Link to={`/alerts/${a._id}`} style={{ color:'#111827', fontWeight:500, textDecoration:'none', display:'block', maxWidth:'240px', overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>{a.title}</Link>
                      <span style={{ color:'#9ca3af', fontSize:'11px' }}>{a.source || a.category}</span>
                    </td>
                    <td style={{ padding:'11px 16px' }}><SevBadge s={a.severity}/></td>
                    <td style={{ padding:'11px 16px' }}><StatBadge s={a.status}/></td>
                    <td style={{ padding:'11px 16px', color:'#9ca3af', fontSize:'12px', whiteSpace:'nowrap' }}>{formatDate(a.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Bar chart */}
        <div style={{ background:'#fff', border:'1px solid #e5e7eb', borderRadius:'10px', boxShadow:'0 1px 3px rgba(0,0,0,0.05)' }}>
          <div style={{ padding:'16px 20px', borderBottom:'1px solid #f3f4f6' }}>
            <h2 style={{ fontSize:'14px', fontWeight:600, color:'#111827', margin:0 }}>Top catégories</h2>
          </div>
          <div style={{ padding:'12px 16px' }}>
            <ResponsiveContainer width="100%" height={240}>
              <BarChart data={categoryDist} layout="vertical" margin={{ top:0, right:8, bottom:0, left:8 }}>
                <XAxis type="number" tick={{ fill:'#9ca3af', fontSize:11 }} tickLine={false} axisLine={false}/>
                <YAxis type="category" dataKey="name" tick={{ fill:'#374151', fontSize:11 }} tickLine={false} axisLine={false} width={80}/>
                <Tooltip contentStyle={{ background:'#fff', border:'1px solid #e5e7eb', borderRadius:'8px', fontSize:12 }} cursor={{ fill:'rgba(249,115,22,0.04)' }}/>
                <Bar dataKey="count" radius={[0,4,4,0]} maxBarSize={14} name="Alertes">
                  {categoryDist.map((_,i) => <Cell key={i} fill={i===0?'#f97316':i===1?'#fb923c':'#fed7aa'}/>)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
}

function SevBadge({ s }) {
  const cfg = { CRITICAL:['#fef2f2','#ef4444'], HIGH:['#fffbeb','#f59e0b'], MEDIUM:['#fff7ed','#f97316'], LOW:['#f0fdf4','#22c55e'], INFO:['#ecfeff','#06b6d4'] };
  const [bg, cl] = cfg[s] || ['#f9fafb','#6b7280'];
  return <span style={{ background:bg, color:cl, fontSize:'11px', fontWeight:600, padding:'2px 8px', borderRadius:'999px', display:'inline-block' }}>{s}</span>;
}

function StatBadge({ s }) {
  const cfg = { OPEN:['#fef2f2','#ef4444'], IN_PROGRESS:['#fffbeb','#f59e0b'], RESOLVED:['#f0fdf4','#22c55e'], CLOSED:['#f9fafb','#6b7280'] };
  const lbl = { OPEN:'Ouvert', IN_PROGRESS:'En cours', RESOLVED:'Résolu', CLOSED:'Fermé' };
  const [bg, cl] = cfg[s] || ['#f9fafb','#6b7280'];
  return <span style={{ background:bg, color:cl, fontSize:'11px', fontWeight:600, padding:'2px 8px', borderRadius:'999px', display:'inline-block' }}>{lbl[s]||s}</span>;
}

function Skeleton() {
  return (
    <div style={{ padding:'28px 32px' }}>
      <div style={{ width:'200px', height:'28px', borderRadius:'6px', marginBottom:'8px' }} className="skeleton"/>
      <div style={{ display:'grid', gridTemplateColumns:'repeat(6,1fr)', gap:'16px', marginTop:'24px' }}>
        {[...Array(6)].map((_,i) => <div key={i} style={{ height:'100px', borderRadius:'10px' }} className="skeleton"/>)}
      </div>
    </div>
  );
}

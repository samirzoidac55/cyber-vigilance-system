import { useState, useRef, useEffect } from 'react';
import { NavLink, Outlet, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { useNotifications } from '../context/NotificationContext.jsx';
import { useSocket } from '../context/SocketContext.jsx';
import { getInitials, ROLE_LABELS } from '../utils/helpers.js';

export default function MainLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const userMenuRef = useRef(null);

  const { user, logout } = useAuth();
  const { unreadCount } = useNotifications();
  const { connected } = useSocket();
  const navigate = useNavigate();
  const location = useLocation();
  const isAdmin = user?.role === 'ADMIN';

  useEffect(() => {
    const h = (e) => { if (userMenuRef.current && !userMenuRef.current.contains(e.target)) setUserMenuOpen(false); };
    document.addEventListener('mousedown', h);
    return () => document.removeEventListener('mousedown', h);
  }, []);

  const handleLogout = async () => { await logout(); navigate('/login'); };

  const nav = [
    {
      section: 'CVS Platform',
      items: [
        { to: '/dashboard',     label: 'Dashboard',           icon: 'M3 3h7v7H3zm11 0h7v7h-7zM3 14h7v7H3zm11 0h7v7h-7z' },
        { to: '/alerts',        label: 'Alertes',             icon: 'M12 9v4m0 4h.01M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z', badge: unreadCount },
        { to: '/incidents',     label: 'Incidents',           icon: 'M12 2l9 4.5V12c0 5.5-3.8 10.7-9 12-5.2-1.3-9-6.5-9-12V6.5L12 2z' },
        { to: '/kanban',        label: 'Kanban',              icon: 'M9 17V7m0 10a2 2 0 01-2 2H5a2 2 0 01-2-2V7a2 2 0 012-2h2a2 2 0 012 2m0 10a2 2 0 002 2h2a2 2 0 002-2M9 7a2 2 0 012-2h2a2 2 0 012 2m0 10V7' },
        { to: '/correlation',   label: 'Moteur de détection', icon: 'M21 21l-4.35-4.35M11 19A8 8 0 1 0 11 3a8 8 0 0 0 0 16z' },
        { to: '/ai',            label: 'Analyse IA',          icon: 'M9.75 3.1v5.7a2.25 2.25 0 01-.66 1.6L5 14.5m4.75-11.4c-.25.02-.5.05-.75.08m.75-.08a24 24 0 014.5 0m0 0v5.7a2.25 2.25 0 00.66 1.6L19 14.5' },
        { to: '/reports',       label: 'Rapports',            icon: 'M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z' },
      ],
    },
    {
      section: 'Administration',
      adminOnly: false,
      items: [
        { to: '/simulator',     label: 'Simulateur',          icon: 'M5 3l14 9-14 9V3z', adminOnly: true },
        { to: '/users',         label: 'Utilisateurs',        icon: 'M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z', adminOnly: true },
        { to: '/audit',         label: "Journaux d'audit",    icon: 'M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4' },
        { to: '/notifications', label: 'Notifications',       icon: 'M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9', badge: unreadCount },
        { to: '/settings',      label: 'Paramètres',          icon: 'M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065zM15 12a3 3 0 11-6 0 3 3 0 016 0z', adminOnly: true },
      ],
    },
  ];

  return (
    <div style={{ display:'flex', flexDirection:'column', height:'100vh', overflow:'hidden', fontFamily:'Inter,sans-serif' }}>

      {/* BLACK HEADER */}
      <header style={{ background:'#111111', height:'56px', flexShrink:0, display:'flex', alignItems:'center', justifyContent:'space-between', padding:'0 20px', zIndex:50 }}>
        <div style={{ display:'flex', alignItems:'center', gap:'10px' }}>
          <svg width="26" height="26" viewBox="0 0 26 26" fill="none">
            <path d="M13 1.5L3 6v7c0 6.4 4 12.4 10 14 6-1.6 10-7.6 10-14V6L13 1.5z" fill="rgba(249,115,22,0.2)" stroke="#f97316" strokeWidth="1.5"/>
            <path d="M9 13l3 3 5-5" stroke="#f97316" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
          <span style={{ color:'#fff', fontWeight:700, fontSize:'14px', letterSpacing:'-0.01em' }}>Cyber Vigilance System</span>
          <span style={{ background:'rgba(249,115,22,0.2)', color:'#fb923c', fontSize:'10px', fontWeight:700, padding:'2px 7px', borderRadius:'999px', letterSpacing:'0.05em' }}>AI SOC</span>
        </div>

        <div style={{ display:'flex', alignItems:'center', gap:'6px' }}>
          {/* Live dot */}
          <div style={{ display:'flex', alignItems:'center', gap:'5px', padding:'4px 10px', borderRadius:'999px', background: connected ? 'rgba(34,197,94,0.12)' : 'rgba(255,255,255,0.06)' }}>
            <span style={{ width:'6px', height:'6px', borderRadius:'50%', background: connected ? '#22C55E' : '#6b7280', boxShadow: connected ? '0 0 5px #22C55E' : 'none' }}/>
            <span style={{ color: connected ? '#86efac' : '#6b7280', fontSize:'11px', fontWeight:500 }}>{connected ? 'Live' : 'Offline'}</span>
          </div>

          {/* Bell */}
          <HeaderBtn onClick={() => navigate('/notifications')}>
            <svg width="17" height="17" fill="none" viewBox="0 0 24 24" stroke="#9ca3af" strokeWidth="2">
              <path strokeLinecap="round" strokeLinejoin="round" d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
            </svg>
            {unreadCount > 0 && (
              <span style={{ position:'absolute', top:'4px', right:'4px', width:'15px', height:'15px', background:'#f97316', color:'#fff', fontSize:'8px', fontWeight:800, borderRadius:'50%', display:'flex', alignItems:'center', justifyContent:'center' }}>
                {unreadCount > 9 ? '9+' : unreadCount}
              </span>
            )}
          </HeaderBtn>

          {/* Profile */}
          <div ref={userMenuRef} style={{ position:'relative' }}>
            <button
              onClick={() => setUserMenuOpen(!userMenuOpen)}
              style={{ display:'flex', alignItems:'center', gap:'7px', padding:'5px 10px', borderRadius:'7px', background:'transparent', border:'none', cursor:'pointer' }}
              onMouseOver={e => e.currentTarget.style.background='rgba(255,255,255,0.08)'}
              onMouseOut={e => e.currentTarget.style.background='transparent'}
            >
              <div style={{ width:'26px', height:'26px', borderRadius:'50%', background:'#f97316', color:'#fff', fontSize:'10px', fontWeight:800, display:'flex', alignItems:'center', justifyContent:'center' }}>
                {getInitials(user?.name)}
              </div>
              <span style={{ color:'#e5e7eb', fontSize:'13px', fontWeight:500 }}>{user?.name?.split(' ')[0]}</span>
              <svg width="11" height="11" fill="none" viewBox="0 0 24 24" stroke="#9ca3af" strokeWidth="2.5">
                <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7"/>
              </svg>
            </button>

            {userMenuOpen && (
              <div style={{ position:'absolute', right:0, top:'calc(100% + 6px)', width:'210px', background:'#1f2937', border:'1px solid rgba(255,255,255,0.09)', borderRadius:'10px', boxShadow:'0 10px 30px rgba(0,0,0,0.5)', zIndex:100, overflow:'hidden' }}>
                <div style={{ padding:'12px 14px', borderBottom:'1px solid rgba(255,255,255,0.08)' }}>
                  <p style={{ color:'#f9fafb', fontSize:'13px', fontWeight:600, margin:0 }}>{user?.name}</p>
                  <p style={{ color:'#6b7280', fontSize:'11px', margin:'2px 0 0' }}>{ROLE_LABELS[user?.role]}</p>
                </div>
                <div style={{ padding:'5px' }}>
                  <DDItem label="Mon profil" onClick={() => { navigate('/profile'); setUserMenuOpen(false); }} />
                  {isAdmin && <DDItem label="Paramètres" onClick={() => { navigate('/settings'); setUserMenuOpen(false); }} />}
                  <div style={{ borderTop:'1px solid rgba(255,255,255,0.08)', margin:'4px 0' }}/>
                  <DDItem label="Déconnexion" onClick={handleLogout} danger />
                </div>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* BODY */}
      <div style={{ display:'flex', flex:1, overflow:'hidden' }}>

        {/* WHITE SIDEBAR */}
        <aside style={{ width: sidebarOpen ? '218px' : '52px', flexShrink:0, background:'#ffffff', borderRight:'1px solid #e5e7eb', display:'flex', flexDirection:'column', transition:'width 0.18s ease', overflow:'hidden' }}>

          <div style={{ display:'flex', alignItems:'center', justifyContent: sidebarOpen ? 'space-between' : 'center', padding:'10px 12px', borderBottom:'1px solid #f3f4f6', minHeight:'44px' }}>
            {sidebarOpen && <span style={{ fontSize:'11px', fontWeight:600, color:'#374151', whiteSpace:'nowrap', overflow:'hidden', textOverflow:'ellipsis' }}>{user?.name || 'CVS'}</span>}
            <button
              onClick={() => setSidebarOpen(!sidebarOpen)}
              style={{ width:'22px', height:'22px', display:'flex', alignItems:'center', justifyContent:'center', borderRadius:'5px', border:'none', background:'transparent', cursor:'pointer', color:'#9ca3af', flexShrink:0 }}
              onMouseOver={e => e.currentTarget.style.background='#f3f4f6'}
              onMouseOut={e => e.currentTarget.style.background='transparent'}
            >
              <svg width="13" height="13" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5">
                {sidebarOpen
                  ? <path strokeLinecap="round" strokeLinejoin="round" d="M11 19l-7-7 7-7"/>
                  : <path strokeLinecap="round" strokeLinejoin="round" d="M13 5l7 7-7 7"/>}
              </svg>
            </button>
          </div>

          <nav style={{ flex:1, overflowY:'auto', padding:'6px 0' }} className="no-scrollbar">
            {nav.map(group => {
              const items = group.items.filter(it => !it.adminOnly || isAdmin);
              if (!items.length) return null;
              return (
                <div key={group.section} style={{ marginBottom:'2px' }}>
                  {sidebarOpen && (
                    <p style={{ padding:'8px 14px 3px', fontSize:'9.5px', fontWeight:700, letterSpacing:'0.1em', textTransform:'uppercase', color:'#9ca3af', margin:0 }}>
                      {group.section}
                    </p>
                  )}
                  {items.map(item => {
                    const active = location.pathname.startsWith(item.to);
                    return (
                      <NavLink key={item.to} to={item.to} end={item.to === '/dashboard'} style={{ textDecoration:'none', display:'block', position:'relative' }}>
                        {({ isActive }) => {
                          const on = isActive || active;
                          return (
                            <div
                              style={{ display:'flex', alignItems:'center', gap:'9px', padding: sidebarOpen ? '8px 14px' : '8px 0', justifyContent: sidebarOpen ? 'flex-start' : 'center', cursor:'pointer', color: on ? '#f97316' : '#4b5563', background: on ? '#fff7ed' : 'transparent', borderRight: on ? '3px solid #f97316' : '3px solid transparent', minHeight:'36px', transition:'background 0.1s, color 0.1s' }}
                              onMouseOver={e => { if (!on) e.currentTarget.style.background='#f9fafb'; }}
                              onMouseOut={e => { if (!on) e.currentTarget.style.background='transparent'; }}
                            >
                              <svg width="16" height="16" fill="none" viewBox="0 0 24 24" stroke={on ? '#f97316' : '#6b7280'} strokeWidth="1.8" style={{ flexShrink:0 }}>
                                <path strokeLinecap="round" strokeLinejoin="round" d={item.icon}/>
                              </svg>
                              {sidebarOpen && (
                                <>
                                  <span style={{ fontSize:'13px', fontWeight: on ? 600 : 400, whiteSpace:'nowrap', flex:1, color: on ? '#ea580c' : '#374151' }}>{item.label}</span>
                                  {item.badge > 0 && (
                                    <span style={{ background:'#f97316', color:'#fff', fontSize:'10px', fontWeight:700, borderRadius:'999px', padding:'1px 5px', flexShrink:0 }}>
                                      {item.badge > 9 ? '9+' : item.badge}
                                    </span>
                                  )}
                                </>
                              )}
                            </div>
                          );
                        }}
                      </NavLink>
                    );
                  })}
                </div>
              );
            })}
          </nav>
        </aside>

        {/* CONTENT */}
        <main style={{ flex:1, background:'#f9fafb', overflowY:'auto' }}>
          <Outlet />
        </main>
      </div>
    </div>
  );
}

function HeaderBtn({ onClick, children }) {
  return (
    <button onClick={onClick} style={{ position:'relative', width:'32px', height:'32px', display:'flex', alignItems:'center', justifyContent:'center', borderRadius:'7px', background:'transparent', border:'none', cursor:'pointer' }}
      onMouseOver={e => e.currentTarget.style.background='rgba(255,255,255,0.08)'}
      onMouseOut={e => e.currentTarget.style.background='transparent'}
    >{children}</button>
  );
}

function DDItem({ label, onClick, danger }) {
  return (
    <button onClick={onClick}
      style={{ width:'100%', display:'flex', alignItems:'center', gap:'8px', padding:'7px 10px', borderRadius:'6px', border:'none', background:'transparent', cursor:'pointer', fontSize:'13px', color: danger ? '#f87171' : '#d1d5db', textAlign:'left' }}
      onMouseOver={e => e.currentTarget.style.background = danger ? 'rgba(239,68,68,0.1)' : 'rgba(255,255,255,0.06)'}
      onMouseOut={e => e.currentTarget.style.background='transparent'}
    >{label}</button>
  );
}

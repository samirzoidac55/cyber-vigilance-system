import { useState, useRef, useEffect } from 'react';
import { NavLink, Outlet, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { useNotifications } from '../context/NotificationContext.jsx';
import { useSocket } from '../context/SocketContext.jsx';
import {
  LayoutDashboard, ShieldAlert, Flame, LayoutGrid,
  Network, Zap, Brain, FileText, Bell, Users,
  ClipboardList, LogOut, ChevronLeft, ChevronRight,
  Shield, User, Settings, ChevronDown, Radio,
  Activity, Lock,
} from 'lucide-react';
import { getInitials, ROLE_LABELS } from '../utils/helpers.js';

const NAV_ITEMS = [
  { path: '/dashboard', label: 'Tableau de bord',  icon: LayoutDashboard },
  { path: '/alerts',    label: 'Alertes',           icon: ShieldAlert,    badgeKey: 'alerts' },
  { path: '/incidents', label: 'Incidents',         icon: Flame },
  { path: '/kanban',    label: 'Kanban',            icon: LayoutGrid },
  { path: '/correlation', label: 'Corrélation',    icon: Network },
];

const TOOLS_ITEMS = [
  { path: '/ai',       label: 'Analyse IA',        icon: Brain },
  { path: '/reports',  label: 'Rapports',           icon: FileText },
  { path: '/notifications', label: 'Notifications', icon: Bell, badgeKey: 'notifications' },
];

const ADMIN_ITEMS = [
  { path: '/simulator', label: 'Simulateur',        icon: Zap,          roles: ['ADMIN'] },
  { path: '/users',     label: 'Utilisateurs',      icon: Users,        roles: ['ADMIN'] },
  { path: '/audit',     label: "Journaux d'audit",  icon: ClipboardList, roles: ['ADMIN', 'SOC_ANALYST'] },
  { path: '/settings',  label: 'Paramètres',        icon: Settings,     roles: ['ADMIN'] },
];

const PAGE_TITLES = {
  '/dashboard':   'Tableau de bord',
  '/alerts':      'Alertes',
  '/incidents':   'Incidents',
  '/kanban':      'Kanban',
  '/correlation': 'Corrélation',
  '/ai':          'Analyse IA',
  '/reports':     'Rapports',
  '/notifications': 'Notifications',
  '/users':       'Utilisateurs',
  '/audit':       "Journaux d'audit",
  '/profile':     'Mon profil',
  '/settings':    'Paramètres',
  '/simulator':   'Simulateur',
};

function useCurrentTime() {
  const [time, setTime] = useState(new Date());
  useEffect(() => {
    const id = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(id);
  }, []);
  return time;
}

export default function MainLayout() {
  const [collapsed, setCollapsed] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const { user, logout } = useAuth();
  const { unreadCount } = useNotifications();
  const { connected } = useSocket();
  const navigate = useNavigate();
  const location = useLocation();
  const userMenuRef = useRef(null);
  const time = useCurrentTime();

  const pathKey = '/' + location.pathname.split('/').filter(Boolean)[0];
  const pageTitle = PAGE_TITLES[pathKey] || 'CVS';
  const isDetail = location.pathname.split('/').filter(Boolean).length > 1;

  useEffect(() => {
    const handler = (e) => {
      if (userMenuRef.current && !userMenuRef.current.contains(e.target)) {
        setUserMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const canSee = (item) => !item.roles || item.roles.includes(user?.role);

  const timeStr = time.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
  const dateStr = time.toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric', month: 'short' });

  return (
    <div className="flex h-screen overflow-hidden" style={{ background: '#080D18' }}>

      {/* ── Sidebar ── */}
      <aside
        className={`flex flex-col flex-shrink-0 transition-all duration-300 ${collapsed ? 'w-[60px]' : 'w-[220px]'}`}
        style={{ background: '#0C1120', borderRight: '1px solid #1A2740' }}
      >
        {/* Marque */}
        <div
          className="flex items-center gap-3 px-3 py-4"
          style={{ borderBottom: '1px solid #1A2740', minHeight: 60 }}
        >
          <div
            className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-lg"
            style={{
              background: 'linear-gradient(135deg, #2563EB 0%, #0EA5E9 100%)',
              boxShadow: '0 0 12px rgba(37,99,235,0.4)',
            }}
          >
            <Shield className="h-4 w-4 text-white" />
          </div>
          {!collapsed && (
            <div className="leading-tight">
              <span className="text-sm font-bold" style={{ color: '#E2E8F0', letterSpacing: '-0.02em' }}>
                CVS
              </span>
              <p className="text-[10px]" style={{ color: '#475569' }}>Security Operations</p>
            </div>
          )}
        </div>

        {/* Horloge (sidebar élargie uniquement) */}
        {!collapsed && (
          <div className="px-3 py-2.5" style={{ borderBottom: '1px solid #1A2740' }}>
            <p className="text-sm font-mono font-semibold" style={{ color: '#7DD3FC', letterSpacing: '0.05em' }}>
              {timeStr}
            </p>
            <p className="text-[10px] mt-0.5 capitalize" style={{ color: '#475569' }}>{dateStr}</p>
          </div>
        )}

        {/* Navigation */}
        <nav className="flex-1 overflow-y-auto py-3 px-2 space-y-0.5">

          {/* Section principale */}
          {!collapsed && (
            <p className="px-2 pb-1 text-[9px] font-bold uppercase tracking-widest" style={{ color: '#334155' }}>
              Surveillance
            </p>
          )}
          {NAV_ITEMS.map((item) => (
            <SidebarLink
              key={item.path}
              item={item}
              collapsed={collapsed}
              badge={item.badgeKey === 'notifications' ? unreadCount : 0}
            />
          ))}

          {/* Section outils */}
          <div className="pt-3">
            {!collapsed && (
              <p className="px-2 pb-1 text-[9px] font-bold uppercase tracking-widest" style={{ color: '#334155' }}>
                Outils
              </p>
            )}
            {collapsed && <div className="my-2 mx-2" style={{ borderTop: '1px solid #1A2740' }} />}
            {TOOLS_ITEMS.map((item) => (
              <SidebarLink
                key={item.path}
                item={item}
                collapsed={collapsed}
                badge={item.badgeKey === 'notifications' ? unreadCount : 0}
              />
            ))}
          </div>

          {/* Section admin */}
          {ADMIN_ITEMS.some(canSee) && (
            <div className="pt-3">
              {!collapsed && (
                <p className="px-2 pb-1 text-[9px] font-bold uppercase tracking-widest" style={{ color: '#334155' }}>
                  Administration
                </p>
              )}
              {collapsed && <div className="my-2 mx-2" style={{ borderTop: '1px solid #1A2740' }} />}
              {ADMIN_ITEMS.filter(canSee).map((item) => (
                <SidebarLink key={item.path} item={item} collapsed={collapsed} />
              ))}
            </div>
          )}
        </nav>

        {/* Statut connexion */}
        {!collapsed && (
          <div
            className="px-3 py-2 mx-2 mb-2 rounded-lg flex items-center gap-2"
            style={{ background: connected ? 'rgba(16,185,129,0.08)' : 'rgba(100,116,139,0.08)' }}
          >
            <div
              className="h-1.5 w-1.5 rounded-full flex-shrink-0"
              style={{
                background: connected ? '#10B981' : '#475569',
                boxShadow: connected ? '0 0 6px #10B981' : 'none',
                animation: connected ? 'pulse 2s infinite' : 'none',
              }}
            />
            <span className="text-[11px]" style={{ color: connected ? '#6EE7B7' : '#475569' }}>
              {connected ? 'Flux temps réel actif' : 'Hors ligne'}
            </span>
          </div>
        )}

        {/* Profil utilisateur */}
        <div className="p-2" style={{ borderTop: '1px solid #1A2740' }}>
          {collapsed ? (
            <button
              onClick={() => navigate('/profile')}
              className="flex h-9 w-9 items-center justify-center rounded-lg text-xs font-bold transition-colors"
              style={{ background: 'rgba(37,99,235,0.15)', color: '#60A5FA' }}
            >
              {getInitials(user?.name)}
            </button>
          ) : (
            <div className="flex items-center gap-2">
              <div
                className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-lg text-xs font-bold"
                style={{ background: 'rgba(37,99,235,0.2)', color: '#93C5FD' }}
              >
                {getInitials(user?.name)}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-xs font-semibold truncate" style={{ color: '#CBD5E1' }}>{user?.name}</p>
                <p className="text-[10px] truncate" style={{ color: '#475569' }}>
                  {ROLE_LABELS[user?.role] || user?.role}
                </p>
              </div>
              <button
                onClick={handleLogout}
                title="Déconnexion"
                className="p-1 rounded-md transition-colors"
                style={{ color: '#475569' }}
                onMouseEnter={e => e.currentTarget.style.color = '#F87171'}
                onMouseLeave={e => e.currentTarget.style.color = '#475569'}
              >
                <LogOut className="h-3.5 w-3.5" />
              </button>
            </div>
          )}
        </div>

        {/* Bouton collapse */}
        <button
          onClick={() => setCollapsed(!collapsed)}
          className="flex items-center justify-center py-2.5 transition-colors"
          style={{ borderTop: '1px solid #1A2740', color: '#334155' }}
          onMouseEnter={e => e.currentTarget.style.color = '#94A3B8'}
          onMouseLeave={e => e.currentTarget.style.color = '#334155'}
        >
          {collapsed ? <ChevronRight className="h-3.5 w-3.5" /> : <ChevronLeft className="h-3.5 w-3.5" />}
        </button>
      </aside>

      {/* ── Contenu principal ── */}
      <div className="flex flex-1 flex-col overflow-hidden">

        {/* Topbar */}
        <header
          className="flex items-center justify-between gap-4 px-6 py-3 flex-shrink-0"
          style={{
            background: 'rgba(12,17,32,0.85)',
            backdropFilter: 'blur(12px)',
            borderBottom: '1px solid #1A2740',
          }}
        >
          {/* Fil d'ariane */}
          <div className="flex items-center gap-2 text-sm">
            <Lock className="h-3.5 w-3.5" style={{ color: '#334155' }} />
            <span style={{ color: '#334155' }}>SOC</span>
            <span style={{ color: '#1E3A5F' }}>/</span>
            <span className="font-medium" style={{ color: '#94A3B8' }}>{pageTitle}</span>
            {isDetail && (
              <>
                <span style={{ color: '#1E3A5F' }}>/</span>
                <span style={{ color: '#64748B' }}>Détail</span>
              </>
            )}
          </div>

          {/* Actions droite */}
          <div className="flex items-center gap-2">

            {/* Indicateur temps réel */}
            <div
              className="hidden sm:flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-[11px] font-medium"
              style={{ background: connected ? 'rgba(16,185,129,0.1)' : 'rgba(100,116,139,0.1)' }}
            >
              <Radio className="h-3 w-3" style={{ color: connected ? '#34D399' : '#64748B' }} />
              <span style={{ color: connected ? '#6EE7B7' : '#64748B' }}>
                {connected ? 'Live' : 'Hors ligne'}
              </span>
            </div>

            {/* Cloche notifications */}
            <button
              onClick={() => navigate('/notifications')}
              className="relative flex items-center justify-center h-8 w-8 rounded-lg transition-colors"
              style={{ background: '#131B2E', border: '1px solid #1A2740', color: '#64748B' }}
              onMouseEnter={e => { e.currentTarget.style.borderColor = '#2563EB'; e.currentTarget.style.color = '#93C5FD'; }}
              onMouseLeave={e => { e.currentTarget.style.borderColor = '#1A2740'; e.currentTarget.style.color = '#64748B'; }}
            >
              <Bell className="h-4 w-4" />
              {unreadCount > 0 && (
                <span
                  className="absolute -top-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full text-[9px] font-bold text-white"
                  style={{ background: '#EF4444', boxShadow: '0 0 8px rgba(239,68,68,0.6)' }}
                >
                  {unreadCount > 9 ? '9+' : unreadCount}
                </span>
              )}
            </button>

            {/* Menu utilisateur */}
            <div className="relative" ref={userMenuRef}>
              <button
                onClick={() => setUserMenuOpen(!userMenuOpen)}
                className="flex items-center gap-2 rounded-lg px-2.5 py-1.5 transition-colors"
                style={{ background: '#131B2E', border: '1px solid #1A2740' }}
              >
                <div
                  className="flex h-6 w-6 items-center justify-center rounded-md text-[11px] font-bold"
                  style={{ background: 'rgba(37,99,235,0.2)', color: '#93C5FD' }}
                >
                  {getInitials(user?.name)}
                </div>
                <span className="hidden sm:block text-xs" style={{ color: '#94A3B8' }}>
                  {user?.name?.split(' ')[0]}
                </span>
                <ChevronDown className="h-3 w-3" style={{ color: '#475569' }} />
              </button>

              {userMenuOpen && (
                <div
                  className="absolute right-0 top-full mt-2 w-48 rounded-xl z-50"
                  style={{ background: '#131B2E', border: '1px solid #1A2740', boxShadow: '0 20px 40px rgba(0,0,0,0.5)' }}
                >
                  <div className="p-3" style={{ borderBottom: '1px solid #1A2740' }}>
                    <p className="text-sm font-semibold" style={{ color: '#E2E8F0' }}>{user?.name}</p>
                    <p className="text-xs mt-0.5 truncate" style={{ color: '#475569' }}>{user?.email}</p>
                  </div>
                  <div className="p-1">
                    <MenuButton icon={User} label="Mon profil" onClick={() => { navigate('/profile'); setUserMenuOpen(false); }} />
                    {user?.role === 'ADMIN' && (
                      <MenuButton icon={Settings} label="Paramètres" onClick={() => { navigate('/settings'); setUserMenuOpen(false); }} />
                    )}
                    <MenuButton icon={LogOut} label="Déconnexion" onClick={handleLogout} danger />
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Zone de contenu */}
        <main className="flex-1 overflow-y-auto" style={{ background: '#080D18' }}>
          <Outlet />
        </main>
      </div>

      <style>{`
        @keyframes pulse {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.4; }
        }
      `}</style>
    </div>
  );
}

function SidebarLink({ item, collapsed, badge = 0 }) {
  const { icon: Icon, path, label } = item;
  return (
    <NavLink
      to={path}
      title={collapsed ? label : ''}
      className={({ isActive }) =>
        `flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs transition-all relative group ${
          collapsed ? 'justify-center' : ''
        } ${isActive ? 'sidebar-active' : 'sidebar-inactive'}`
      }
      style={({ isActive }) => ({
        background: isActive ? 'rgba(37,99,235,0.15)' : 'transparent',
        color: isActive ? '#93C5FD' : '#475569',
      })}
    >
      {({ isActive }) => (
        <>
          {isActive && (
            <span
              className="absolute left-0 top-1 bottom-1 w-0.5 rounded-r"
              style={{ background: '#3B82F6', boxShadow: '0 0 8px #3B82F6' }}
            />
          )}
          <Icon className="h-4 w-4 flex-shrink-0" />
          {!collapsed && (
            <span className="flex-1 font-medium" style={{ color: isActive ? '#BAE6FD' : '#64748B' }}>
              {label}
            </span>
          )}
          {!collapsed && badge > 0 && (
            <span
              className="flex h-4 w-4 items-center justify-center rounded-full text-[9px] font-bold text-white"
              style={{ background: '#EF4444' }}
            >
              {badge > 9 ? '9+' : badge}
            </span>
          )}
          {collapsed && badge > 0 && (
            <span
              className="absolute top-0.5 right-0.5 h-2 w-2 rounded-full"
              style={{ background: '#EF4444' }}
            />
          )}
        </>
      )}
    </NavLink>
  );
}

function MenuButton({ icon: Icon, label, onClick, danger }) {
  return (
    <button
      onClick={onClick}
      className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-xs transition-colors"
      style={{ color: danger ? '#F87171' : '#94A3B8' }}
      onMouseEnter={e => e.currentTarget.style.background = danger ? 'rgba(239,68,68,0.1)' : '#1A2740'}
      onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
    >
      <Icon className="h-3.5 w-3.5" />
      {label}
    </button>
  );
}

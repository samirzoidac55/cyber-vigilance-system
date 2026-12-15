import { useState, useRef, useEffect } from 'react';
import { NavLink, Outlet, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { useNotifications } from '../context/NotificationContext.jsx';
import { useSocket } from '../context/SocketContext.jsx';
import {
  LayoutDashboard,
  ShieldAlert,
  Flame,
  LayoutGrid,
  Network,
  Zap,
  Brain,
  FileText,
  Bell,
  Users,
  ClipboardList,
  LogOut,
  ChevronLeft,
  ChevronRight,
  Shield,
  User,
  Search,
  Settings,
  ChevronDown,
  Wifi,
  WifiOff,
} from 'lucide-react';
import { getInitials, ROLE_LABELS } from '../utils/helpers.js';

const NAV_ITEMS = [
  { path: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { path: '/alerts', label: 'Alertes', icon: ShieldAlert, badgeKey: 'alerts' },
  { path: '/incidents', label: 'Incidents', icon: Flame },
  { path: '/kanban', label: 'Tableau Kanban', icon: LayoutGrid },
  { path: '/correlation', label: 'Corrélation', icon: Network },
  { path: '/ai', label: 'Analyse IA', icon: Brain },
  { path: '/reports', label: 'Rapports', icon: FileText },
  { path: '/notifications', label: 'Notifications', icon: Bell, badgeKey: 'notifications' },
];

const ADMIN_ITEMS = [
  { path: '/simulator', label: 'Simulateur', icon: Zap, roles: ['ADMIN'] },
  { path: '/users', label: 'Gestion Utilisateurs', icon: Users, roles: ['ADMIN'] },
  { path: '/audit', label: "Journaux d'Audit", icon: ClipboardList, roles: ['ADMIN', 'SOC_ANALYST'] },
  { path: '/settings', label: 'Paramètres', icon: Settings, roles: ['ADMIN'] },
];

const BREADCRUMB_MAP = {
  '/dashboard': 'Dashboard',
  '/alerts': 'Alertes',
  '/incidents': 'Incidents',
  '/kanban': 'Tableau Kanban',
  '/correlation': 'Corrélation',
  '/simulator': 'Simulateur',
  '/ai': 'Analyse IA',
  '/reports': 'Rapports',
  '/notifications': 'Notifications',
  '/users': 'Gestion Utilisateurs',
  '/audit': "Journaux d'Audit",
  '/profile': 'Profil',
  '/settings': 'Paramètres',
};

export default function MainLayout() {
  const [collapsed, setCollapsed] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const { user, logout } = useAuth();
  const { unreadCount } = useNotifications();
  const { connected } = useSocket();
  const navigate = useNavigate();
  const location = useLocation();
  const userMenuRef = useRef(null);

  const pathSegments = location.pathname.split('/').filter(Boolean);
  const breadcrumb = BREADCRUMB_MAP['/' + pathSegments[0]] || pathSegments[0];
  const isDetail = pathSegments.length > 1;

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (userMenuRef.current && !userMenuRef.current.contains(e.target)) {
        setUserMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const canSeeItem = (item) => {
    if (!item.roles) return true;
    return item.roles.includes(user?.role);
  };

  return (
    <div className="flex h-screen overflow-hidden bg-[#080D16]">
      {/* Sidebar */}
      <aside
        className={`flex flex-col bg-[#0D1321] border-r border-[#243044] transition-all duration-300 ${
          collapsed ? 'w-16' : 'w-64'
        } flex-shrink-0`}
      >
        {/* Logo */}
        <div className="flex items-center gap-3 px-4 py-5 border-b border-[#243044]">
          <div className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-xl bg-blue-500/20 border border-blue-500/30">
            <Shield className="h-5 w-5 text-blue-400" />
          </div>
          {!collapsed && (
            <div>
              <span className="text-sm font-bold text-white">CVS</span>
              <p className="text-xs text-gray-500">SOC Dashboard</p>
            </div>
          )}
        </div>

        {/* Navigation */}
        <nav className="flex-1 overflow-y-auto py-4 px-2 space-y-1">
          {/* Main nav */}
          {NAV_ITEMS.map((item) => (
            <SidebarLink
              key={item.path}
              item={item}
              collapsed={collapsed}
              unreadCount={item.badgeKey === 'notifications' ? unreadCount : 0}
            />
          ))}

          {/* Divider */}
          {ADMIN_ITEMS.some(canSeeItem) && (
            <div className="pt-3 pb-1">
              {!collapsed && (
                <p className="px-3 text-[10px] font-semibold uppercase tracking-widest text-gray-600">
                  Administration
                </p>
              )}
              {collapsed && <div className="border-t border-[#243044] mx-2" />}
            </div>
          )}

          {ADMIN_ITEMS.filter(canSeeItem).map((item) => (
            <SidebarLink key={item.path} item={item} collapsed={collapsed} />
          ))}
        </nav>

        {/* User profile at bottom */}
        <div className="border-t border-[#243044] p-3">
          {collapsed ? (
            <button
              onClick={() => navigate('/profile')}
              className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-500/20 text-blue-400 font-semibold text-sm hover:bg-blue-500/30 transition-colors"
            >
              {getInitials(user?.name)}
            </button>
          ) : (
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-xl bg-blue-500/20 text-blue-400 font-semibold text-sm">
                {getInitials(user?.name)}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-white truncate">{user?.name}</p>
                <p className="text-xs text-gray-500 truncate">
                  {ROLE_LABELS[user?.role] || user?.role}
                </p>
              </div>
              <button
                onClick={handleLogout}
                title="Déconnexion"
                className="p-1.5 rounded-lg text-gray-500 hover:text-red-400 hover:bg-red-500/10 transition-colors"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </div>
          )}
        </div>

        {/* Collapse toggle */}
        <button
          onClick={() => setCollapsed(!collapsed)}
          className="flex items-center justify-center py-3 border-t border-[#243044] text-gray-500 hover:text-white hover:bg-[#1F2937] transition-colors"
        >
          {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
        </button>
      </aside>

      {/* Main content */}
      <div className="flex flex-1 flex-col overflow-hidden">
        {/* Top navbar */}
        <header className="flex items-center justify-between gap-4 border-b border-[#243044] bg-[#0D1321]/80 backdrop-blur px-6 py-3 flex-shrink-0">
          {/* Breadcrumb */}
          <div className="flex items-center gap-2 text-sm">
            <span className="text-gray-500">SOC</span>
            <span className="text-gray-600">/</span>
            <span className="text-gray-300 font-medium">{breadcrumb}</span>
            {isDetail && (
              <>
                <span className="text-gray-600">/</span>
                <span className="text-gray-400">Détail</span>
              </>
            )}
          </div>

          {/* Search + actions */}
          <div className="flex items-center gap-3">
            {/* Search */}
            <div className="relative hidden md:flex items-center">
              <Search className="absolute left-3 h-4 w-4 text-gray-500" />
              <input
                type="text"
                placeholder="Rechercher..."
                className="w-56 rounded-lg border border-[#243044] bg-[#111827] py-2 pl-9 pr-4 text-sm text-gray-300 placeholder-gray-600 focus:border-[#3B82F6] focus:outline-none focus:ring-1 focus:ring-[#3B82F6]/30"
              />
            </div>

            {/* Connection status */}
            <div
              className={`flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-xs ${
                connected
                  ? 'bg-green-500/10 text-green-400'
                  : 'bg-gray-500/10 text-gray-500'
              }`}
            >
              {connected ? <Wifi className="h-3.5 w-3.5" /> : <WifiOff className="h-3.5 w-3.5" />}
              <span className="hidden sm:inline">{connected ? 'En ligne' : 'Hors ligne'}</span>
            </div>

            {/* Notifications bell */}
            <button
              onClick={() => navigate('/notifications')}
              className="relative flex items-center justify-center h-9 w-9 rounded-lg border border-[#243044] bg-[#111827] text-gray-400 hover:text-white hover:border-[#3B82F6]/50 transition-colors"
            >
              <Bell className="h-4 w-4" />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-red-500 text-[10px] font-bold text-white">
                  {unreadCount > 9 ? '9+' : unreadCount}
                </span>
              )}
            </button>

            {/* User dropdown */}
            <div className="relative" ref={userMenuRef}>
              <button
                onClick={() => setUserMenuOpen(!userMenuOpen)}
                className="flex items-center gap-2 rounded-lg border border-[#243044] bg-[#111827] px-3 py-2 hover:border-[#3B82F6]/50 transition-colors"
              >
                <div className="flex h-6 w-6 items-center justify-center rounded-full bg-blue-500/20 text-blue-400 text-xs font-semibold">
                  {getInitials(user?.name)}
                </div>
                <span className="hidden sm:block text-sm text-gray-300">{user?.name?.split(' ')[0]}</span>
                <ChevronDown className="h-3.5 w-3.5 text-gray-500" />
              </button>

              {userMenuOpen && (
                <div className="absolute right-0 top-full mt-2 w-48 rounded-xl border border-[#243044] bg-[#111827] shadow-xl z-50">
                  <div className="p-3 border-b border-[#243044]">
                    <p className="text-sm font-medium text-white">{user?.name}</p>
                    <p className="text-xs text-gray-500">{user?.email}</p>
                  </div>
                  <div className="p-1">
                    <button
                      onClick={() => { navigate('/profile'); setUserMenuOpen(false); }}
                      className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm text-gray-300 hover:bg-[#1F2937] hover:text-white transition-colors"
                    >
                      <User className="h-4 w-4" />
                      Mon profil
                    </button>
                    {user?.role === 'ADMIN' && (
                      <button
                        onClick={() => { navigate('/settings'); setUserMenuOpen(false); }}
                        className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm text-gray-300 hover:bg-[#1F2937] hover:text-white transition-colors"
                      >
                        <Settings className="h-4 w-4" />
                        Paramètres
                      </button>
                    )}
                    <button
                      onClick={handleLogout}
                      className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm text-red-400 hover:bg-red-500/10 transition-colors"
                    >
                      <LogOut className="h-4 w-4" />
                      Déconnexion
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Page content */}
        <main className="flex-1 overflow-y-auto bg-[#080D16]">
          <Outlet />
        </main>
      </div>
    </div>
  );
}

function SidebarLink({ item, collapsed, unreadCount = 0 }) {
  const { icon: Icon, path, label } = item;

  return (
    <NavLink
      to={path}
      className={({ isActive }) =>
        `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition-all group relative ${
          isActive
            ? 'bg-blue-500/15 text-blue-400 border-l-2 border-blue-500 pl-[10px]'
            : 'text-gray-400 hover:bg-[#1F2937] hover:text-white border-l-2 border-transparent pl-[10px]'
        } ${collapsed ? 'justify-center px-2' : ''}`
      }
      title={collapsed ? label : ''}
    >
      <Icon className="h-4.5 w-4.5 flex-shrink-0 h-5 w-5" />
      {!collapsed && <span className="flex-1">{label}</span>}
      {!collapsed && unreadCount > 0 && (
        <span className="ml-auto flex h-5 w-5 items-center justify-center rounded-full bg-red-500 text-[10px] font-bold text-white">
          {unreadCount > 9 ? '9+' : unreadCount}
        </span>
      )}
      {collapsed && unreadCount > 0 && (
        <span className="absolute top-1 right-1 flex h-3.5 w-3.5 items-center justify-center rounded-full bg-red-500 text-[9px] font-bold text-white">
          {unreadCount > 9 ? '9' : unreadCount}
        </span>
      )}
    </NavLink>
  );
}

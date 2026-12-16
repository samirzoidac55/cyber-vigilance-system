import { useState, useEffect, useRef } from 'react';
import { NavLink, Outlet, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { useNotifications } from '../context/NotificationContext.jsx';
import { useSocket } from '../context/SocketContext.jsx';
import { getInitials, ROLE_LABELS } from '../utils/helpers.js';

export default function MainLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [sidebarExpanded, setSidebarExpanded] = useState(
    localStorage.getItem('sidebar-expanded') !== 'false'
  );
  const [userMenuOpen, setUserMenuOpen] = useState(false);

  const { user, logout } = useAuth();
  const { unreadCount } = useNotifications();
  const { connected } = useSocket();
  const navigate = useNavigate();
  const location = useLocation();
  const userMenuRef = useRef(null);
  const sidebarRef = useRef(null);
  const triggerRef = useRef(null);

  // close sidebar on click outside (mobile)
  useEffect(() => {
    const handler = ({ target }) => {
      if (!sidebarRef.current || !triggerRef.current) return;
      if (!sidebarOpen || sidebarRef.current.contains(target) || triggerRef.current.contains(target)) return;
      setSidebarOpen(false);
    };
    document.addEventListener('click', handler);
    return () => document.removeEventListener('click', handler);
  });

  // close sidebar on ESC
  useEffect(() => {
    const handler = ({ keyCode }) => {
      if (!sidebarOpen || keyCode !== 27) return;
      setSidebarOpen(false);
    };
    document.addEventListener('keydown', handler);
    return () => document.removeEventListener('keydown', handler);
  });

  // body class for sidebar expand/collapse
  useEffect(() => {
    localStorage.setItem('sidebar-expanded', sidebarExpanded);
    if (sidebarExpanded) {
      document.querySelector('body').classList.add('sidebar-expanded');
    } else {
      document.querySelector('body').classList.remove('sidebar-expanded');
    }
  }, [sidebarExpanded]);

  // close user menu on outside click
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

  const isAdmin = user?.role === 'ADMIN';
  const isAnalyst = user?.role === 'SOC_ANALYST' || isAdmin;

  const { pathname } = location;

  return (
    <div className="flex h-[100dvh] overflow-hidden bg-gray-900 dark:bg-gray-900">

      {/* ── Sidebar backdrop (mobile) ── */}
      <div
        className={`fixed inset-0 bg-gray-900/50 z-40 lg:hidden transition-opacity duration-200 ${
          sidebarOpen ? 'opacity-100' : 'opacity-0 pointer-events-none'
        }`}
        aria-hidden="true"
      />

      {/* ── Sidebar ── */}
      <div
        id="sidebar"
        ref={sidebarRef}
        className={`flex flex-col absolute z-40 left-0 top-0 lg:static lg:left-auto lg:top-auto lg:translate-x-0 h-[100dvh] overflow-y-scroll lg:overflow-y-auto no-scrollbar w-64 lg:w-20 lg:sidebar-expanded:!w-64 shrink-0 bg-gray-800 dark:bg-gray-800 p-4 transition-all duration-200 ease-in-out rounded-r-2xl shadow-xs ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-64'
        }`}
      >
        {/* Sidebar header */}
        <div className="flex justify-between mb-10 pr-3 sm:px-2">
          {/* Close button (mobile) */}
          <button
            ref={triggerRef}
            className="lg:hidden text-gray-500 hover:text-gray-400"
            onClick={() => setSidebarOpen(!sidebarOpen)}
          >
            <span className="sr-only">Fermer</span>
            <svg className="w-6 h-6 fill-current" viewBox="0 0 24 24">
              <path d="M10.7 18.7l1.4-1.4L7.8 13H20v-2H7.8l4.3-4.3-1.4-1.4L4 12z" />
            </svg>
          </button>
          {/* Logo */}
          <NavLink end to="/dashboard" className="block">
            <div className="flex items-center gap-2">
              <svg className="fill-violet-500 shrink-0" xmlns="http://www.w3.org/2000/svg" width={32} height={32}>
                <path d="M12 2L4 6v5c0 5.55 3.84 10.74 8 12 4.16-1.26 8-6.45 8-12V6l-8-4z" />
              </svg>
              <span className="font-bold text-gray-100 lg:opacity-0 lg:sidebar-expanded:opacity-100 duration-200 whitespace-nowrap">
                CVS
              </span>
            </div>
          </NavLink>
        </div>

        {/* Navigation links */}
        <div className="space-y-8">

          {/* Surveillance */}
          <div>
            <h3 className="text-xs uppercase text-gray-400 dark:text-gray-500 font-semibold pl-3">
              <span className="hidden lg:block lg:sidebar-expanded:hidden text-center w-6" aria-hidden="true">···</span>
              <span className="lg:hidden lg:sidebar-expanded:block">Surveillance</span>
            </h3>
            <ul className="mt-3 space-y-0.5">
              <SidebarItem
                to="/dashboard"
                label="Tableau de bord"
                active={pathname.includes('dashboard')}
                icon={
                  <svg className="shrink-0 fill-current" width="16" height="16" viewBox="0 0 16 16">
                    <path d="M5.936.278A7.983 7.983 0 0 1 8 0a8 8 0 1 1-8 8c0-.722.104-1.413.278-2.064a1 1 0 1 1 1.932.516A5.99 5.99 0 0 0 2 8a6 6 0 1 0 6-6c-.53 0-1.045.076-1.548.21A1 1 0 1 1 5.936.278Z" />
                    <path d="M6.068 7.482A2.003 2.003 0 0 0 8 10a2 2 0 1 0-.518-3.932L3.707 2.293a1 1 0 0 0-1.414 1.414l3.775 3.775Z" />
                  </svg>
                }
              />
              <SidebarItem
                to="/alerts"
                label="Alertes"
                active={pathname.includes('alert')}
                badge={unreadCount > 0 ? unreadCount : null}
                icon={
                  <svg className="shrink-0 fill-current" width="16" height="16" viewBox="0 0 16 16">
                    <path d="M8 1a7 7 0 1 0 0 14A7 7 0 0 0 8 1zm0 2a1 1 0 1 1 0 2 1 1 0 0 1 0-2zm1 9H7V7h2v5z" />
                  </svg>
                }
              />
              <SidebarItem
                to="/incidents"
                label="Incidents"
                active={pathname.includes('incident') && !pathname.includes('kanban')}
                icon={
                  <svg className="shrink-0 fill-current" width="16" height="16" viewBox="0 0 16 16">
                    <path d="M8 0C3.6 0 0 3.6 0 8s3.6 8 8 8 8-3.6 8-8-3.6-8-8-8zm0 12c-.6 0-1-.4-1-1s.4-1 1-1 1 .4 1 1-.4 1-1 1zm1-3H7V4h2v5z" />
                  </svg>
                }
              />
              <SidebarItem
                to="/kanban"
                label="Kanban"
                active={pathname.includes('kanban')}
                icon={
                  <svg className="shrink-0 fill-current" width="16" height="16" viewBox="0 0 16 16">
                    <path d="M14 0H2C.9 0 0 .9 0 2v12c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V2c0-1.1-.9-2-2-2zM4 13H2V3h2v10zm5 0H7V3h2v10zm5 0h-2V3h2v10z" />
                  </svg>
                }
              />
              <SidebarItem
                to="/correlation"
                label="Corrélation"
                active={pathname.includes('correlation')}
                icon={
                  <svg className="shrink-0 fill-current" width="16" height="16" viewBox="0 0 16 16">
                    <path d="M14 7H9V2a1 1 0 0 0-2 0v5H2a1 1 0 0 0 0 2h5v5a1 1 0 0 0 2 0V9h5a1 1 0 0 0 0-2z" />
                  </svg>
                }
              />
            </ul>
          </div>

          {/* Outils */}
          <div>
            <h3 className="text-xs uppercase text-gray-400 dark:text-gray-500 font-semibold pl-3">
              <span className="hidden lg:block lg:sidebar-expanded:hidden text-center w-6" aria-hidden="true">···</span>
              <span className="lg:hidden lg:sidebar-expanded:block">Outils</span>
            </h3>
            <ul className="mt-3 space-y-0.5">
              <SidebarItem
                to="/ai"
                label="Analyse IA"
                active={pathname.includes('ai')}
                icon={
                  <svg className="shrink-0 fill-current" width="16" height="16" viewBox="0 0 16 16">
                    <path d="M8 1a5 5 0 1 0 0 10A5 5 0 0 0 8 1zm1 7H7V6h2v2zm0-4H7V4h2v0z" />
                    <path d="M8 12v3H6v-1H4v-2h4z" />
                  </svg>
                }
              />
              <SidebarItem
                to="/reports"
                label="Rapports"
                active={pathname.includes('reports')}
                icon={
                  <svg className="shrink-0 fill-current" width="16" height="16" viewBox="0 0 16 16">
                    <path d="M9 0H3a1 1 0 0 0-1 1v14a1 1 0 0 0 1 1h10a1 1 0 0 0 1-1V5L9 0zm3 15H4V1h4v5h4v9z" />
                  </svg>
                }
              />
              <SidebarItem
                to="/notifications"
                label="Notifications"
                active={pathname.includes('notifications')}
                badge={unreadCount > 0 ? unreadCount : null}
                icon={
                  <svg className="shrink-0 fill-current" width="16" height="16" viewBox="0 0 16 16">
                    <path d="M14 14.5v.5H2v-.5c0-.276.111-.526.293-.707L4 12.5V7a4 4 0 0 1 3.1-3.9L7 3V2a1 1 0 0 1 2 0v1l-.1.1A4 4 0 0 1 12 7v5.5l1.707 1.293c.182.181.293.431.293.707z" />
                  </svg>
                }
              />
            </ul>
          </div>

          {/* Administration */}
          {isAnalyst && (
            <div>
              <h3 className="text-xs uppercase text-gray-400 dark:text-gray-500 font-semibold pl-3">
                <span className="hidden lg:block lg:sidebar-expanded:hidden text-center w-6" aria-hidden="true">···</span>
                <span className="lg:hidden lg:sidebar-expanded:block">Administration</span>
              </h3>
              <ul className="mt-3 space-y-0.5">
                {isAdmin && (
                  <SidebarItem
                    to="/simulator"
                    label="Simulateur"
                    active={pathname.includes('simulator')}
                    icon={
                      <svg className="shrink-0 fill-current" width="16" height="16" viewBox="0 0 16 16">
                        <path d="M6 0l8 8-8 8V0z" />
                      </svg>
                    }
                  />
                )}
                {isAdmin && (
                  <SidebarItem
                    to="/users"
                    label="Utilisateurs"
                    active={pathname.includes('users')}
                    icon={
                      <svg className="shrink-0 fill-current" width="16" height="16" viewBox="0 0 16 16">
                        <path d="M8 8a3 3 0 1 0 0-6 3 3 0 0 0 0 6zm0 1c-3.3 0-6 1.8-6 4v1h12v-1c0-2.2-2.7-4-6-4z" />
                      </svg>
                    }
                  />
                )}
                <SidebarItem
                  to="/audit"
                  label="Journaux d'audit"
                  active={pathname.includes('audit')}
                  icon={
                    <svg className="shrink-0 fill-current" width="16" height="16" viewBox="0 0 16 16">
                      <path d="M12 2H4a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h8a1 1 0 0 0 1-1V3a1 1 0 0 0-1-1zM5 11H4v-1h1v1zm0-3H4V7h1v1zm0-3H4V4h1v1zm7 6H6v-1h6v1zm0-3H6V7h6v1zm0-3H6V4h6v1z" />
                    </svg>
                  }
                />
                {isAdmin && (
                  <SidebarItem
                    to="/settings"
                    label="Paramètres"
                    active={pathname.includes('settings')}
                    icon={
                      <svg className="shrink-0 fill-current" width="16" height="16" viewBox="0 0 16 16">
                        <path d="M13.4 8c0-.2 0-.5-.1-.7l1.5-1.1c.1-.1.2-.3.1-.4l-1.4-2.4c-.1-.2-.3-.2-.4-.2l-1.7.7c-.4-.3-.8-.5-1.3-.7l-.3-1.8c0-.2-.2-.3-.4-.3H6.6c-.2 0-.4.1-.4.3l-.3 1.8c-.5.1-.9.4-1.3.7l-1.7-.7c-.2-.1-.4 0-.4.2L1.1 5.8c-.1.2 0 .4.1.4L2.7 7.3c-.1.2-.1.5-.1.7s0 .5.1.7L1.2 9.8c-.1.1-.2.3-.1.4l1.4 2.4c.1.2.3.2.4.2l1.7-.7c.4.3.8.5 1.3.7l.3 1.8c0 .2.2.3.4.3h2.8c.2 0 .4-.1.4-.3l.3-1.8c.5-.1.9-.4 1.3-.7l1.7.7c.2.1.4 0 .4-.2l1.4-2.4c.1-.2 0-.4-.1-.4l-1.5-1.1c.1-.2.1-.5.1-.7zM8 10c-1.1 0-2-.9-2-2s.9-2 2-2 2 .9 2 2-.9 2-2 2z" />
                      </svg>
                    }
                  />
                )}
              </ul>
            </div>
          )}
        </div>

        {/* Sidebar footer */}
        <div className="pt-3 mt-auto">
          {/* Status connexion */}
          <div className="mb-3 px-3 py-2 rounded-lg bg-gray-900/50">
            <div className="flex items-center gap-2">
              <div className={`w-2 h-2 rounded-full shrink-0 ${connected ? 'bg-green-500' : 'bg-gray-500'}`}
                style={{ boxShadow: connected ? '0 0 6px #22c55e' : 'none' }}
              />
              <span className="text-xs text-gray-400 lg:opacity-0 lg:sidebar-expanded:opacity-100 duration-200 whitespace-nowrap">
                {connected ? 'Flux temps réel actif' : 'Hors ligne'}
              </span>
            </div>
          </div>

          {/* Expand/collapse button */}
          <div className="flex justify-end mt-2">
            <div className="hidden lg:inline-flex">
              <button onClick={() => setSidebarExpanded(!sidebarExpanded)} className="text-gray-400 hover:text-gray-100 transition-colors">
                <span className="sr-only">Réduire la barre</span>
                <svg className="shrink-0 fill-current text-gray-400 sidebar-expanded:rotate-180" width="16" height="16" viewBox="0 0 16 16">
                  <path d="M15 16a1 1 0 0 1-.7-.3 1 1 0 0 1 0-1.4l3.3-3.3-3.3-3.3a1 1 0 0 1 1.4-1.4l4 4a1 1 0 0 1 0 1.4l-4 4a1 1 0 0 1-.7.3zM8.3 15.7a1 1 0 0 1-1.4 0l-4-4a1 1 0 0 1 0-1.4l4-4a1 1 0 0 1 1.4 1.4L5 11l3.3 3.3a1 1 0 0 1 0 1.4z" />
                </svg>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* ── Contenu principal ── */}
      <div className="relative flex flex-col flex-1 overflow-y-auto overflow-x-hidden">

        {/* ── Header ── */}
        <header className="sticky top-0 before:absolute before:inset-0 before:backdrop-blur-md dark:before:bg-gray-900/90 before:-z-10 z-30 border-b border-gray-700/60">
          <div className="px-4 sm:px-6 lg:px-8">
            <div className="flex items-center justify-between h-16">

              {/* Gauche : burger (mobile) + fil d'ariane */}
              <div className="flex items-center gap-3">
                <button
                  ref={triggerRef}
                  className="text-gray-400 hover:text-gray-200 lg:hidden"
                  onClick={(e) => { e.stopPropagation(); setSidebarOpen(!sidebarOpen); }}
                >
                  <svg className="w-6 h-6 fill-current" viewBox="0 0 24 24">
                    <rect x="4" y="5" width="16" height="2" />
                    <rect x="4" y="11" width="16" height="2" />
                    <rect x="4" y="17" width="16" height="2" />
                  </svg>
                </button>
                <div className="flex items-center gap-1 text-sm">
                  <span className="text-gray-500">SOC</span>
                  <span className="text-gray-600">/</span>
                  <span className="text-gray-300 font-medium">
                    {getBreadcrumb(pathname)}
                  </span>
                </div>
              </div>

              {/* Droite : statut + notifs + profil */}
              <div className="flex items-center space-x-3">

                {/* Indicateur temps réel */}
                <div className={`hidden sm:flex items-center gap-1.5 text-xs px-2.5 py-1 rounded-full ${
                  connected ? 'bg-green-500/15 text-green-400' : 'bg-gray-700/50 text-gray-500'
                }`}>
                  <span className={`w-1.5 h-1.5 rounded-full ${connected ? 'bg-green-500' : 'bg-gray-500'}`}
                    style={{ boxShadow: connected ? '0 0 4px #22c55e' : 'none' }}
                  />
                  <span>{connected ? 'Live' : 'Offline'}</span>
                </div>

                {/* Cloche notifications */}
                <button
                  onClick={() => navigate('/notifications')}
                  className="relative w-8 h-8 flex items-center justify-center hover:bg-gray-700/50 rounded-full transition-colors"
                >
                  <svg className="fill-current text-gray-400" width="16" height="16" viewBox="0 0 16 16">
                    <path d="M14 14.5v.5H2v-.5c0-.276.111-.526.293-.707L4 12.5V7a4 4 0 0 1 3.1-3.9L7 3V2a1 1 0 0 1 2 0v1l-.1.1A4 4 0 0 1 12 7v5.5l1.707 1.293c.182.181.293.431.293.707z" />
                  </svg>
                  {unreadCount > 0 && (
                    <span className="absolute top-0 right-0 w-4 h-4 bg-violet-500 text-white text-[9px] font-bold rounded-full flex items-center justify-center">
                      {unreadCount > 9 ? '9+' : unreadCount}
                    </span>
                  )}
                </button>

                {/* Séparateur */}
                <hr className="w-px h-6 bg-gray-700 border-none" />

                {/* Menu profil */}
                <div className="relative" ref={userMenuRef}>
                  <button
                    onClick={() => setUserMenuOpen(!userMenuOpen)}
                    className="inline-flex items-center gap-2 hover:bg-gray-700/50 rounded-lg px-2 py-1 transition-colors"
                  >
                    <div className="w-7 h-7 rounded-full bg-violet-500/20 text-violet-400 text-xs font-semibold flex items-center justify-center">
                      {getInitials(user?.name)}
                    </div>
                    <div className="hidden sm:block text-left">
                      <p className="text-sm font-medium text-gray-100 leading-tight">{user?.name?.split(' ')[0]}</p>
                      <p className="text-xs text-gray-500">{ROLE_LABELS[user?.role]}</p>
                    </div>
                    <svg className="shrink-0 fill-current text-gray-500 ml-1" width="11" height="7" viewBox="0 0 11 7">
                      <path d="M5.4 6.8L0 1.4 1.4 0l4 4 4-4 1.4 1.4z" />
                    </svg>
                  </button>

                  {userMenuOpen && (
                    <div className="absolute right-0 top-full mt-1.5 w-56 bg-gray-800 border border-gray-700/60 rounded-xl shadow-xl z-50 overflow-hidden">
                      <div className="px-4 py-3 border-b border-gray-700/60">
                        <p className="text-sm font-semibold text-gray-100">{user?.name}</p>
                        <p className="text-xs text-gray-500 truncate mt-0.5">{user?.email}</p>
                      </div>
                      <div className="p-1.5">
                        <button
                          onClick={() => { navigate('/profile'); setUserMenuOpen(false); }}
                          className="w-full flex items-center gap-2.5 px-3 py-2 text-sm text-gray-300 hover:bg-gray-700/60 rounded-lg transition-colors text-left"
                        >
                          <svg className="fill-current w-4 h-4 text-gray-500" viewBox="0 0 16 16">
                            <path d="M8 8a3 3 0 1 0 0-6 3 3 0 0 0 0 6zm0 1c-3.3 0-6 1.8-6 4v1h12v-1c0-2.2-2.7-4-6-4z" />
                          </svg>
                          Mon profil
                        </button>
                        {isAdmin && (
                          <button
                            onClick={() => { navigate('/settings'); setUserMenuOpen(false); }}
                            className="w-full flex items-center gap-2.5 px-3 py-2 text-sm text-gray-300 hover:bg-gray-700/60 rounded-lg transition-colors text-left"
                          >
                            <svg className="fill-current w-4 h-4 text-gray-500" viewBox="0 0 16 16">
                              <path d="M13.4 8c0-.2 0-.5-.1-.7l1.5-1.1c.1-.1.2-.3.1-.4l-1.4-2.4c-.1-.2-.3-.2-.4-.2l-1.7.7c-.4-.3-.8-.5-1.3-.7l-.3-1.8c0-.2-.2-.3-.4-.3H6.6c-.2 0-.4.1-.4.3l-.3 1.8c-.5.1-.9.4-1.3.7l-1.7-.7c-.2-.1-.4 0-.4.2L1.1 5.8c-.1.2 0 .4.1.4L2.7 7.3c-.1.2-.1.5-.1.7s0 .5.1.7L1.2 9.8c-.1.1-.2.3-.1.4l1.4 2.4c.1.2.3.2.4.2l1.7-.7c.4.3.8.5 1.3.7l.3 1.8c0 .2.2.3.4.3h2.8c.2 0 .4-.1.4-.3l.3-1.8c.5-.1.9-.4 1.3-.7l1.7.7c.2.1.4 0 .4-.2l1.4-2.4c.1-.2 0-.4-.1-.4l-1.5-1.1c.1-.2.1-.5.1-.7zM8 10c-1.1 0-2-.9-2-2s.9-2 2-2 2 .9 2 2-.9 2-2 2z" />
                            </svg>
                            Paramètres
                          </button>
                        )}
                        <div className="mt-1 border-t border-gray-700/60 pt-1">
                          <button
                            onClick={handleLogout}
                            className="w-full flex items-center gap-2.5 px-3 py-2 text-sm text-red-400 hover:bg-red-500/10 rounded-lg transition-colors text-left"
                          >
                            <svg className="fill-current w-4 h-4" viewBox="0 0 16 16">
                              <path d="M6 2H2v12h4v-2H4V4h2V2zm8 6-4-4v3H6v2h4v3l4-4z" />
                            </svg>
                            Déconnexion
                          </button>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </header>

        {/* Page content */}
        <main className="grow">
          <Outlet />
        </main>
      </div>
    </div>
  );
}

function SidebarItem({ to, label, active, icon, badge }) {
  return (
    <li className="mb-0.5 last:mb-0">
      <NavLink
        end
        to={to}
        className={({ isActive }) =>
          `block text-gray-200 truncate transition duration-150 ${
            isActive || active ? '' : 'hover:text-white'
          }`
        }
      >
        {({ isActive: navActive }) => {
          const isActive = navActive || active;
          return (
            <div className={`flex items-center justify-between gap-1.5 px-3 py-2 rounded-lg transition-colors ${
              isActive ? 'bg-gray-900 dark:bg-gray-900' : 'hover:bg-gray-700/40'
            }`}>
              <div className="flex items-center gap-3">
                <span className={isActive ? 'text-violet-500' : 'text-gray-400 dark:text-gray-500'}>
                  {icon}
                </span>
                <span className={`text-sm font-medium lg:opacity-0 lg:sidebar-expanded:opacity-100 duration-200 ${
                  isActive ? 'text-gray-100' : 'text-gray-400 dark:text-gray-500'
                }`}>
                  {label}
                </span>
              </div>
              {badge && (
                <span className="lg:opacity-0 lg:sidebar-expanded:opacity-100 duration-200 ml-auto bg-violet-500 text-white text-[10px] font-semibold px-1.5 py-0.5 rounded-full">
                  {badge > 9 ? '9+' : badge}
                </span>
              )}
            </div>
          );
        }}
      </NavLink>
    </li>
  );
}

function getBreadcrumb(pathname) {
  const map = {
    '/dashboard':    'Tableau de bord',
    '/alerts':       'Alertes',
    '/incidents':    'Incidents',
    '/kanban':       'Kanban',
    '/correlation':  'Corrélation',
    '/ai':           'Analyse IA',
    '/reports':      'Rapports',
    '/notifications':'Notifications',
    '/users':        'Utilisateurs',
    '/audit':        "Journaux d'audit",
    '/profile':      'Mon profil',
    '/settings':     'Paramètres',
    '/simulator':    'Simulateur',
  };
  const key = '/' + pathname.split('/').filter(Boolean)[0];
  return map[key] || 'CVS';
}

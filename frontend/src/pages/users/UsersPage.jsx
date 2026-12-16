import { useState, useEffect, useCallback } from 'react';
import {
  Users, Plus, Search, ChevronLeft, ChevronRight,
  Edit2, ToggleLeft, AlertTriangle,
} from 'lucide-react';
import api from '../../services/api.js';
import { formatDate, ROLE_LABELS, ROLE_COLORS } from '../../utils/helpers.js';
import EmptyState from '../../components/common/EmptyState.jsx';
import { SkeletonRow } from '../../components/common/LoadingSpinner.jsx';

const ROLES = ['ADMIN', 'SOC_ANALYST', 'INCIDENT_MANAGER', 'VIEWER'];

export default function UsersPage() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0, limit: 15 });
  const [filters, setFilters] = useState({ role: '', isActive: '', search: '' });
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editUser, setEditUser] = useState(null);

  const fetchUsers = useCallback(async (page = 1) => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ page, limit: pagination.limit });
      if (filters.role) params.append('role', filters.role);
      if (filters.isActive !== '') params.append('isActive', filters.isActive);
      if (filters.search) params.append('search', filters.search);
      const res = await api.get(`/users?${params}`);
      setUsers(res.data.data || []);
      if (res.data.meta) setPagination(p => ({ ...p, ...res.data.meta, page }));
    } catch {}
    finally { setLoading(false); }
  }, [filters, pagination.limit]);

  useEffect(() => { fetchUsers(1); }, [filters]);

  const handleToggleActive = async (user) => {
    try {
      await api.patch(`/users/${user._id}`, { isActive: !user.isActive });
      setUsers(prev => prev.map(u => u._id === user._id ? { ...u, isActive: !u.isActive } : u));
    } catch {}
  };

  const initials = (name) => name?.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2) || '?';

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-xl font-bold text-white">Utilisateurs</h1>
          <p className="text-sm text-gray-400 mt-0.5">{pagination.total} utilisateur(s)</p>
        </div>
        <button
          onClick={() => setShowCreateModal(true)}
          className="flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-violet-500 transition-colors"
        >
          <Plus className="h-4 w-4" /> Créer un utilisateur
        </button>
      </div>

      {/* Filters */}
      <div className="rounded-xl border border-gray-700/60 bg-gray-800 p-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-500" />
            <input
              type="text"
              placeholder="Rechercher..."
              value={filters.search}
              onChange={e => setFilters(p => ({ ...p, search: e.target.value }))}
              className="w-full rounded-lg border border-gray-700/60 bg-gray-900 pl-9 pr-3 py-2 text-sm text-white placeholder-gray-600 focus:border-violet-500 focus:outline-none"
            />
          </div>
          <select
            value={filters.role}
            onChange={e => setFilters(p => ({ ...p, role: e.target.value }))}
            className="rounded-lg border border-gray-700/60 bg-gray-900 px-3 py-2 text-sm text-gray-300 focus:border-violet-500 focus:outline-none"
          >
            <option value="">Tous les rôles</option>
            {ROLES.map(r => <option key={r} value={r}>{ROLE_LABELS[r] || r}</option>)}
          </select>
          <select
            value={filters.isActive}
            onChange={e => setFilters(p => ({ ...p, isActive: e.target.value }))}
            className="rounded-lg border border-gray-700/60 bg-gray-900 px-3 py-2 text-sm text-gray-300 focus:border-violet-500 focus:outline-none"
          >
            <option value="">Tous les statuts</option>
            <option value="true">Actifs</option>
            <option value="false">Inactifs</option>
          </select>
        </div>
      </div>

      {/* Table */}
      <div className="rounded-xl border border-gray-700/60 bg-gray-800 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-gray-700/60 bg-gray-700/50">
                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Utilisateur</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider hidden sm:table-cell">Rôle</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider hidden lg:table-cell">Département</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Statut</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider hidden xl:table-cell">Dernière connexion</th>
                <th className="px-4 py-3 text-right text-xs font-semibold text-gray-500 uppercase tracking-wider">Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                Array.from({ length: 8 }).map((_, i) => (
                  <tr key={i} className="border-b border-gray-700/60/50">
                    <td colSpan={6}><SkeletonRow /></td>
                  </tr>
                ))
              ) : users.length === 0 ? (
                <tr>
                  <td colSpan={6}>
                    <EmptyState title="Aucun utilisateur" icon={Users} description="Aucun utilisateur ne correspond aux critères." />
                  </td>
                </tr>
              ) : (
                users.map(user => (
                  <tr key={user._id} className="border-b border-gray-700/60/50 hover:bg-gray-700/40 transition-colors">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <div className={`h-8 w-8 rounded-full flex items-center justify-center text-xs font-bold shrink-0 ${
                          user.isActive ? 'bg-violet-500/20 text-violet-400' : 'bg-gray-500/20 text-gray-400'
                        }`}>
                          {initials(user.name)}
                        </div>
                        <div>
                          <p className="text-sm font-medium text-gray-200">{user.name}</p>
                          <p className="text-xs text-gray-500">{user.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 hidden sm:table-cell">
                      <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${
                        ROLE_COLORS[user.role]?.bg || 'bg-gray-500/20'
                      } ${ROLE_COLORS[user.role]?.text || 'text-gray-400'}`}>
                        {ROLE_LABELS[user.role] || user.role}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-400 hidden lg:table-cell">
                      {user.department || <span className="text-gray-600">—</span>}
                    </td>
                    <td className="px-4 py-3">
                      <button
                        onClick={() => handleToggleActive(user)}
                        className={`flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium transition-colors ${
                          user.isActive
                            ? 'bg-green-500/20 text-green-400 hover:bg-green-500/30'
                            : 'bg-gray-500/20 text-gray-400 hover:bg-gray-500/30'
                        }`}
                      >
                        <span className={`h-1.5 w-1.5 rounded-full ${user.isActive ? 'bg-green-500' : 'bg-gray-500'}`} />
                        {user.isActive ? 'Actif' : 'Inactif'}
                      </button>
                    </td>
                    <td className="px-4 py-3 text-xs text-gray-500 hidden xl:table-cell">
                      {user.lastLogin ? formatDate(user.lastLogin) : <span className="text-gray-600">Jamais</span>}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end">
                        <button
                          onClick={() => setEditUser(user)}
                          className="p-1.5 rounded-lg text-gray-500 hover:text-violet-400 hover:bg-violet-500/10 transition-colors"
                          title="Modifier"
                        >
                          <Edit2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        {pagination.totalPages > 1 && (
          <div className="flex items-center justify-between border-t border-gray-700/60 px-4 py-3">
            <p className="text-xs text-gray-500">Page {pagination.page} sur {pagination.totalPages}</p>
            <div className="flex gap-2">
              <button onClick={() => fetchUsers(pagination.page - 1)} disabled={pagination.page <= 1} className="flex items-center gap-1 rounded-lg border border-gray-700/60 px-3 py-1.5 text-sm text-gray-400 hover:text-white disabled:opacity-40 transition-colors">
                <ChevronLeft className="h-4 w-4" /> Précédent
              </button>
              <button onClick={() => fetchUsers(pagination.page + 1)} disabled={pagination.page >= pagination.totalPages} className="flex items-center gap-1 rounded-lg border border-gray-700/60 px-3 py-1.5 text-sm text-gray-400 hover:text-white disabled:opacity-40 transition-colors">
                Suivant <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}
      </div>

      {showCreateModal && (
        <UserFormModal
          onClose={() => setShowCreateModal(false)}
          onSaved={() => { setShowCreateModal(false); fetchUsers(1); }}
        />
      )}
      {editUser && (
        <UserFormModal
          user={editUser}
          onClose={() => setEditUser(null)}
          onSaved={() => { setEditUser(null); fetchUsers(pagination.page); }}
        />
      )}
    </div>
  );
}

function UserFormModal({ user, onClose, onSaved }) {
  const isEdit = !!user;
  const [form, setForm] = useState({
    name: user?.name || '',
    email: user?.email || '',
    password: '',
    role: user?.role || 'VIEWER',
    department: user?.department || '',
    isActive: user?.isActive !== false,
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.name || !form.email) { setError('Nom et email sont requis.'); return; }
    if (!isEdit && !form.password) { setError('Le mot de passe est requis.'); return; }
    setLoading(true);
    try {
      const payload = { name: form.name, email: form.email, role: form.role, department: form.department, isActive: form.isActive };
      if (!isEdit) payload.password = form.password;
      if (isEdit) {
        await api.patch(`/users/${user._id}`, payload);
      } else {
        await api.post('/users', payload);
      }
      onSaved();
    } catch (err) {
      setError(err.response?.data?.message || 'Erreur lors de l\'enregistrement.');
    } finally { setLoading(false); }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
      <div className="w-full max-w-md rounded-2xl border border-gray-700/60 bg-gray-800 shadow-2xl">
        <div className="flex items-center justify-between p-5 border-b border-gray-700/60">
          <h2 className="text-lg font-semibold text-white">{isEdit ? 'Modifier l\'utilisateur' : 'Créer un utilisateur'}</h2>
          <button onClick={onClose} className="text-gray-500 hover:text-white text-xl leading-none">&times;</button>
        </div>
        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          {error && <div className="rounded-lg bg-red-500/10 border border-red-500/30 px-3 py-2 text-sm text-red-400">{error}</div>}
          <div>
            <label className="block text-xs font-medium text-gray-400 mb-1.5">Nom *</label>
            <input value={form.name} onChange={e => setForm(p => ({ ...p, name: e.target.value }))} className="w-full rounded-lg border border-gray-700/60 bg-gray-900 px-3 py-2 text-sm text-white focus:border-violet-500 focus:outline-none" />
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-400 mb-1.5">Email *</label>
            <input type="email" value={form.email} onChange={e => setForm(p => ({ ...p, email: e.target.value }))} className="w-full rounded-lg border border-gray-700/60 bg-gray-900 px-3 py-2 text-sm text-white focus:border-violet-500 focus:outline-none" />
          </div>
          {!isEdit && (
            <div>
              <label className="block text-xs font-medium text-gray-400 mb-1.5">Mot de passe *</label>
              <input type="password" value={form.password} onChange={e => setForm(p => ({ ...p, password: e.target.value }))} className="w-full rounded-lg border border-gray-700/60 bg-gray-900 px-3 py-2 text-sm text-white focus:border-violet-500 focus:outline-none" />
            </div>
          )}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-gray-400 mb-1.5">Rôle</label>
              <select value={form.role} onChange={e => setForm(p => ({ ...p, role: e.target.value }))} className="w-full rounded-lg border border-gray-700/60 bg-gray-900 px-3 py-2 text-sm text-white focus:border-violet-500 focus:outline-none">
                {['ADMIN', 'SOC_ANALYST', 'INCIDENT_MANAGER', 'VIEWER'].map(r => (
                  <option key={r} value={r}>{ROLE_LABELS[r] || r}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-400 mb-1.5">Département</label>
              <input value={form.department} onChange={e => setForm(p => ({ ...p, department: e.target.value }))} className="w-full rounded-lg border border-gray-700/60 bg-gray-900 px-3 py-2 text-sm text-white focus:border-violet-500 focus:outline-none" />
            </div>
          </div>
          {isEdit && (
            <div className="flex items-center gap-3">
              <input
                type="checkbox"
                id="isActive"
                checked={form.isActive}
                onChange={e => setForm(p => ({ ...p, isActive: e.target.checked }))}
                className="rounded border-gray-700/60 accent-violet-500"
              />
              <label htmlFor="isActive" className="text-sm text-gray-300">Compte actif</label>
            </div>
          )}
          <div className="flex gap-3 pt-2">
            <button type="button" onClick={onClose} className="flex-1 rounded-lg border border-gray-700/60 py-2 text-sm text-gray-400 hover:text-white transition-colors">Annuler</button>
            <button type="submit" disabled={loading} className="flex-1 rounded-lg bg-blue-600 py-2 text-sm font-semibold text-white hover:bg-violet-500 disabled:opacity-60 transition-colors">
              {loading ? 'Enregistrement...' : (isEdit ? 'Enregistrer' : 'Créer')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

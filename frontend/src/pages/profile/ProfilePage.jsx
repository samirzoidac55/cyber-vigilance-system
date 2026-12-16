import { useState } from 'react';
import { Save, Eye, EyeOff, AlertCircle, CheckCircle } from 'lucide-react';
import api from '../../services/api.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { formatDate, ROLE_LABELS } from '../../utils/helpers.js';

export default function ProfilePage() {
  const { user, updateUser } = useAuth();
  const [profileForm, setProfileForm] = useState({
    name: user?.name || '',
    department: user?.department || '',
  });
  const [passwordForm, setPasswordForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [showPasswords, setShowPasswords] = useState({});
  const [profileLoading, setProfileLoading] = useState(false);
  const [passwordLoading, setPasswordLoading] = useState(false);
  const [profileSuccess, setProfileSuccess] = useState('');
  const [profileError, setProfileError] = useState('');
  const [passwordSuccess, setPasswordSuccess] = useState('');
  const [passwordError, setPasswordError] = useState('');

  const initials = user?.name?.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2) || 'U';

  const handleProfileSave = async (e) => {
    e.preventDefault();
    setProfileError('');
    setProfileSuccess('');
    if (!profileForm.name.trim()) { setProfileError('Le nom est requis.'); return; }
    setProfileLoading(true);
    try {
      const res = await api.put('/auth/profile', profileForm);
      updateUser(res.data.data);
      setProfileSuccess('Profil mis à jour avec succès.');
    } catch (err) {
      setProfileError(err.response?.data?.message || 'Erreur lors de la mise à jour du profil.');
    } finally {
      setProfileLoading(false);
    }
  };

  const handlePasswordSave = async (e) => {
    e.preventDefault();
    setPasswordError('');
    setPasswordSuccess('');
    if (!passwordForm.currentPassword || !passwordForm.newPassword) {
      setPasswordError('Tous les champs sont requis.');
      return;
    }
    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      setPasswordError('Les nouveaux mots de passe ne correspondent pas.');
      return;
    }
    if (passwordForm.newPassword.length < 8) {
      setPasswordError('Le nouveau mot de passe doit contenir au moins 8 caractères.');
      return;
    }
    setPasswordLoading(true);
    try {
      await api.put('/auth/password', {
        currentPassword: passwordForm.currentPassword,
        newPassword: passwordForm.newPassword,
      });
      setPasswordSuccess('Mot de passe modifié avec succès.');
      setPasswordForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
    } catch (err) {
      setPasswordError(err.response?.data?.message || 'Erreur lors du changement de mot de passe.');
    } finally {
      setPasswordLoading(false);
    }
  };

  const toggleShowPassword = (field) => {
    setShowPasswords(prev => ({ ...prev, [field]: !prev[field] }));
  };

  return (
    <div className="max-w-2xl space-y-6">
      {/* Avatar + Info */}
      <div className="rounded-xl border border-gray-700/60 bg-gray-800 p-6">
        <div className="flex items-center gap-6">
          <div className="h-20 w-20 rounded-2xl bg-violet-500/20 border-2 border-violet-500/30 flex items-center justify-center text-2xl font-bold text-violet-400">
            {initials}
          </div>
          <div>
            <h2 className="text-xl font-bold text-white">{user?.name}</h2>
            <p className="text-sm text-gray-400">{user?.email}</p>
            <div className="flex items-center gap-3 mt-2">
              <span className="rounded-full bg-violet-500/20 px-3 py-1 text-xs font-medium text-violet-400">
                {ROLE_LABELS[user?.role] || user?.role}
              </span>
              {user?.department && (
                <span className="rounded-full bg-gray-700/40 px-3 py-1 text-xs text-gray-400">
                  {user.department}
                </span>
              )}
            </div>
            {user?.lastLogin && (
              <p className="text-xs text-gray-600 mt-2">
                Dernière connexion : {formatDate(user.lastLogin)}
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Edit profile form */}
      <div className="rounded-xl border border-gray-700/60 bg-gray-800 p-6">
        <h3 className="text-base font-semibold text-white mb-4">Informations du profil</h3>
        <form onSubmit={handleProfileSave} className="space-y-4">
          {profileSuccess && (
            <div className="flex items-center gap-2 rounded-lg border border-green-500/30 bg-green-500/10 px-3 py-2 text-sm text-green-400">
              <CheckCircle className="h-4 w-4 shrink-0" /> {profileSuccess}
            </div>
          )}
          {profileError && (
            <div className="flex items-center gap-2 rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-sm text-red-400">
              <AlertCircle className="h-4 w-4 shrink-0" /> {profileError}
            </div>
          )}
          <div>
            <label className="block text-xs font-medium text-gray-400 mb-1.5">Nom complet</label>
            <input
              type="text"
              value={profileForm.name}
              onChange={e => setProfileForm(p => ({ ...p, name: e.target.value }))}
              className="w-full rounded-lg border border-gray-700/60 bg-gray-900 px-3 py-2.5 text-sm text-white placeholder-gray-600 focus:border-violet-500 focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-400 mb-1.5">Email</label>
            <input
              type="email"
              value={user?.email || ''}
              disabled
              className="w-full rounded-lg border border-gray-700/60 bg-gray-700/40 px-3 py-2.5 text-sm text-gray-500 cursor-not-allowed"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-400 mb-1.5">Département</label>
            <input
              type="text"
              value={profileForm.department}
              onChange={e => setProfileForm(p => ({ ...p, department: e.target.value }))}
              placeholder="Ex: SOC, IT, Sécurité..."
              className="w-full rounded-lg border border-gray-700/60 bg-gray-900 px-3 py-2.5 text-sm text-white placeholder-gray-600 focus:border-violet-500 focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-400 mb-1.5">Rôle</label>
            <input
              value={ROLE_LABELS[user?.role] || user?.role || ''}
              disabled
              className="w-full rounded-lg border border-gray-700/60 bg-gray-700/40 px-3 py-2.5 text-sm text-gray-500 cursor-not-allowed"
            />
          </div>
          <button
            type="submit"
            disabled={profileLoading}
            className="flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-violet-500 disabled:opacity-60 transition-colors"
          >
            {profileLoading ? (
              <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
            ) : (
              <Save className="h-4 w-4" />
            )}
            Sauvegarder le profil
          </button>
        </form>
      </div>

      {/* Change password */}
      <div className="rounded-xl border border-gray-700/60 bg-gray-800 p-6">
        <h3 className="text-base font-semibold text-white mb-4">Changer le mot de passe</h3>
        <form onSubmit={handlePasswordSave} className="space-y-4">
          {passwordSuccess && (
            <div className="flex items-center gap-2 rounded-lg border border-green-500/30 bg-green-500/10 px-3 py-2 text-sm text-green-400">
              <CheckCircle className="h-4 w-4 shrink-0" /> {passwordSuccess}
            </div>
          )}
          {passwordError && (
            <div className="flex items-center gap-2 rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-sm text-red-400">
              <AlertCircle className="h-4 w-4 shrink-0" /> {passwordError}
            </div>
          )}
          {['currentPassword', 'newPassword', 'confirmPassword'].map((field, i) => {
            const labels = ['Mot de passe actuel', 'Nouveau mot de passe', 'Confirmer le nouveau mot de passe'];
            return (
              <div key={field}>
                <label className="block text-xs font-medium text-gray-400 mb-1.5">{labels[i]}</label>
                <div className="relative">
                  <input
                    type={showPasswords[field] ? 'text' : 'password'}
                    value={passwordForm[field]}
                    onChange={e => setPasswordForm(p => ({ ...p, [field]: e.target.value }))}
                    placeholder="••••••••"
                    className="w-full rounded-lg border border-gray-700/60 bg-gray-900 px-3 py-2.5 pr-11 text-sm text-white placeholder-gray-600 focus:border-violet-500 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => toggleShowPassword(field)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-300"
                  >
                    {showPasswords[field] ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>
            );
          })}
          <button
            type="submit"
            disabled={passwordLoading}
            className="flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-violet-500 disabled:opacity-60 transition-colors"
          >
            {passwordLoading ? (
              <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
            ) : (
              <Save className="h-4 w-4" />
            )}
            Changer le mot de passe
          </button>
        </form>
      </div>
    </div>
  );
}

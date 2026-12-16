import { useState, useEffect, useCallback } from 'react';
import { Settings, Save, RefreshCw, AlertCircle, CheckCircle } from 'lucide-react';
import api from '../../services/api.js';

const SETTING_CATEGORIES = {
  simulator: 'Simulateur',
  alerts: 'Alertes',
  incidents: 'Incidents',
  notifications: 'Notifications',
  ai: 'Intelligence Artificielle',
  system: 'Système',
};

export default function SettingsPage() {
  const [settings, setSettings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState({});
  const [success, setSuccess] = useState({});
  const [error, setError] = useState({});
  const [localValues, setLocalValues] = useState({});

  const fetchSettings = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/settings');
      const data = res.data.data || [];
      setSettings(data);
      const vals = {};
      data.forEach(s => { vals[s.key] = s.value; });
      setLocalValues(vals);
    } catch {}
    finally { setLoading(false); }
  }, []);

  useEffect(() => { fetchSettings(); }, [fetchSettings]);

  const handleValueChange = (key, value) => {
    setLocalValues(prev => ({ ...prev, [key]: value }));
    setSuccess(prev => ({ ...prev, [key]: '' }));
    setError(prev => ({ ...prev, [key]: '' }));
  };

  const handleSave = async (setting) => {
    setSaving(prev => ({ ...prev, [setting.key]: true }));
    setSuccess(prev => ({ ...prev, [setting.key]: '' }));
    setError(prev => ({ ...prev, [setting.key]: '' }));
    try {
      await api.put(`/settings/${setting.key}`, { value: localValues[setting.key] });
      setSettings(prev => prev.map(s => s.key === setting.key ? { ...s, value: localValues[setting.key] } : s));
      setSuccess(prev => ({ ...prev, [setting.key]: 'Sauvegardé' }));
      setTimeout(() => setSuccess(prev => ({ ...prev, [setting.key]: '' })), 2000);
    } catch (err) {
      setError(prev => ({ ...prev, [setting.key]: err.response?.data?.message || 'Erreur' }));
    } finally {
      setSaving(prev => ({ ...prev, [setting.key]: false }));
    }
  };

  const groupedSettings = settings.reduce((acc, s) => {
    const cat = s.category || 'system';
    if (!acc[cat]) acc[cat] = [];
    acc[cat].push(s);
    return acc;
  }, {});

  const renderValueInput = (setting) => {
    const val = localValues[setting.key];
    const type = setting.type || (typeof val === 'boolean' ? 'boolean' : typeof val === 'number' ? 'number' : 'string');

    if (type === 'boolean') {
      return (
        <label className="flex items-center gap-3 cursor-pointer">
          <div
            onClick={() => handleValueChange(setting.key, !val)}
            className={`relative h-6 w-11 rounded-full transition-colors ${val ? 'bg-blue-600' : 'bg-[#243044]'}`}
          >
            <span className={`absolute top-0.5 left-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform ${val ? 'translate-x-5' : ''}`} />
          </div>
          <span className="text-sm text-gray-300">{val ? 'Activé' : 'Désactivé'}</span>
        </label>
      );
    }

    if (type === 'number') {
      return (
        <input
          type="number"
          value={val || 0}
          onChange={e => handleValueChange(setting.key, Number(e.target.value))}
          className="w-40 rounded-lg border border-gray-700/60 bg-gray-900 px-3 py-2 text-sm text-white focus:border-violet-500 focus:outline-none"
        />
      );
    }

    if (type === 'select' && setting.options?.length > 0) {
      return (
        <select
          value={val || ''}
          onChange={e => handleValueChange(setting.key, e.target.value)}
          className="rounded-lg border border-gray-700/60 bg-gray-900 px-3 py-2 text-sm text-white focus:border-violet-500 focus:outline-none"
        >
          {setting.options.map(opt => (
            <option key={opt.value || opt} value={opt.value || opt}>{opt.label || opt}</option>
          ))}
        </select>
      );
    }

    if (type === 'textarea' || (typeof val === 'string' && val.length > 100)) {
      return (
        <textarea
          value={val || ''}
          onChange={e => handleValueChange(setting.key, e.target.value)}
          rows={3}
          className="w-full rounded-lg border border-gray-700/60 bg-gray-900 px-3 py-2 text-sm text-white focus:border-violet-500 focus:outline-none resize-none"
        />
      );
    }

    return (
      <input
        type="text"
        value={val || ''}
        onChange={e => handleValueChange(setting.key, e.target.value)}
        className="w-full max-w-sm rounded-lg border border-gray-700/60 bg-gray-900 px-3 py-2 text-sm text-white focus:border-violet-500 focus:outline-none"
      />
    );
  };

  if (loading) {
    return (
      <div className="space-y-4 animate-pulse">
        <div className="h-8 w-48 rounded-lg bg-gray-800" />
        {[1, 2, 3].map(i => (
          <div key={i} className="rounded-xl border border-gray-700/60 bg-gray-800 p-5">
            <div className="h-5 w-32 rounded bg-gray-700/40 mb-4" />
            {[1, 2, 3].map(j => <div key={j} className="h-12 rounded-lg bg-gray-700/40 mb-3" />)}
          </div>
        ))}
      </div>
    );
  }

  if (settings.length === 0) {
    return (
      <div className="space-y-4">
        <div>
          <h1 className="text-xl font-bold text-white">Paramètres</h1>
          <p className="text-sm text-gray-400 mt-0.5">Configuration de la plateforme CVS</p>
        </div>
        <div className="rounded-xl border border-gray-700/60 bg-gray-800 p-10 text-center">
          <Settings className="h-10 w-10 text-gray-600 mx-auto mb-3" />
          <p className="text-gray-400 text-sm">Aucun paramètre disponible</p>
          <button onClick={fetchSettings} className="mt-3 rounded-lg bg-blue-600/20 px-4 py-2 text-sm text-violet-400 hover:bg-blue-600/30 transition-colors">
            Réessayer
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-3xl space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-white">Paramètres</h1>
          <p className="text-sm text-gray-400 mt-0.5">Configuration de la plateforme CVS</p>
        </div>
        <button onClick={fetchSettings} className="flex items-center gap-2 rounded-lg border border-gray-700/60 px-3 py-2 text-sm text-gray-400 hover:text-white transition-colors">
          <RefreshCw className="h-4 w-4" /> Actualiser
        </button>
      </div>

      {Object.entries(groupedSettings).map(([category, categorySettings]) => (
        <div key={category} className="rounded-xl border border-gray-700/60 bg-gray-800">
          <div className="border-b border-gray-700/60 px-5 py-4">
            <h3 className="text-sm font-semibold text-gray-200">
              {SETTING_CATEGORIES[category] || category}
            </h3>
          </div>
          <div className="divide-y divide-[#243044]/50">
            {categorySettings.map(setting => (
              <div key={setting.key} className="flex items-start justify-between gap-6 px-5 py-4">
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-gray-200">{setting.label || setting.key}</p>
                  {setting.description && (
                    <p className="text-xs text-gray-500 mt-0.5">{setting.description}</p>
                  )}
                  {error[setting.key] && (
                    <p className="flex items-center gap-1 text-xs text-red-400 mt-1">
                      <AlertCircle className="h-3 w-3" /> {error[setting.key]}
                    </p>
                  )}
                  {success[setting.key] && (
                    <p className="flex items-center gap-1 text-xs text-green-400 mt-1">
                      <CheckCircle className="h-3 w-3" /> {success[setting.key]}
                    </p>
                  )}
                </div>
                <div className="flex items-center gap-3 shrink-0">
                  <div>{renderValueInput(setting)}</div>
                  <button
                    onClick={() => handleSave(setting)}
                    disabled={saving[setting.key] || localValues[setting.key] === setting.value}
                    className="flex items-center gap-1.5 rounded-lg bg-blue-600/20 px-3 py-2 text-xs font-medium text-violet-400 hover:bg-blue-600/30 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                  >
                    {saving[setting.key] ? (
                      <span className="h-3 w-3 animate-spin rounded-full border border-blue-400/30 border-t-blue-400" />
                    ) : (
                      <Save className="h-3.5 w-3.5" />
                    )}
                    Sauvegarder
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

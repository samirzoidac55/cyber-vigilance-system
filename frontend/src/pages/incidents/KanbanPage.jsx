import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { RefreshCw, AlertTriangle } from 'lucide-react';
import api from '../../services/api.js';
import SeverityBadge from '../../components/common/SeverityBadge.jsx';
import { timeAgo } from '../../utils/helpers.js';

const COLUMNS = [
  { id: 'NEW', label: 'Nouveau', color: 'border-blue-500', headerBg: 'bg-blue-500/10', headerText: 'text-violet-400' },
  { id: 'INVESTIGATING', label: 'Investigation', color: 'border-yellow-500', headerBg: 'bg-yellow-500/10', headerText: 'text-yellow-400' },
  { id: 'CONTAINED', label: 'Contenu', color: 'border-orange-500', headerBg: 'bg-orange-500/10', headerText: 'text-orange-400' },
  { id: 'RESOLVED', label: 'Résolu', color: 'border-green-500', headerBg: 'bg-green-500/10', headerText: 'text-green-400' },
  { id: 'CLOSED', label: 'Fermé', color: 'border-gray-500', headerBg: 'bg-gray-500/10', headerText: 'text-gray-400' },
];

const SLA_DOT = (incident) => {
  if (!incident.slaDeadline) return 'bg-gray-500';
  const diff = new Date(incident.slaDeadline) - Date.now();
  if (diff < 0) return 'bg-red-500';
  if (diff < 2 * 3600000) return 'bg-yellow-500';
  return 'bg-green-500';
};

export default function KanbanPage() {
  const [incidents, setIncidents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [dragging, setDragging] = useState(null);
  const [dragOver, setDragOver] = useState(null);
  const navigate = useNavigate();

  const fetchIncidents = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/incidents?limit=200&sort=createdAt&order=desc');
      setIncidents(res.data.data || []);
    } catch {
      setError('Impossible de charger les incidents.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchIncidents(); }, [fetchIncidents]);

  const getColumnIncidents = (colId) => incidents.filter(i => i.status === colId);

  const handleDragStart = (e, incident) => {
    setDragging(incident);
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleDragOver = (e, colId) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    setDragOver(colId);
  };

  const handleDrop = async (e, colId) => {
    e.preventDefault();
    setDragOver(null);
    if (!dragging || dragging.status === colId) {
      setDragging(null);
      return;
    }
    const prevStatus = dragging.status;
    setIncidents(prev => prev.map(i => i._id === dragging._id ? { ...i, status: colId } : i));
    try {
      await api.patch(`/incidents/${dragging._id}/status`, { status: colId });
    } catch {
      setIncidents(prev => prev.map(i => i._id === dragging._id ? { ...i, status: prevStatus } : i));
    }
    setDragging(null);
  };

  const handleDragLeave = () => setDragOver(null);
  const handleDragEnd = () => { setDragging(null); setDragOver(null); };

  const initials = (name) => name?.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2) || '?';

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="h-8 w-48 rounded-lg bg-gray-800 animate-pulse" />
        <div className="flex gap-4 overflow-x-auto pb-4">
          {COLUMNS.map(col => (
            <div key={col.id} className="w-72 shrink-0 rounded-xl border border-gray-700/60 bg-gray-800 p-4 animate-pulse">
              <div className="h-6 w-24 rounded bg-gray-700/40 mb-4" />
              {[1, 2, 3].map(i => <div key={i} className="h-24 rounded-lg bg-gray-700/40 mb-3" />)}
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-8 text-center text-red-400">
        <AlertTriangle className="h-8 w-8 mx-auto mb-2" />
        <p>{error}</p>
        <button onClick={fetchIncidents} className="mt-3 rounded-lg bg-red-500/20 px-4 py-2 text-sm hover:bg-red-500/30 transition-colors">
          Réessayer
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-white">Tableau Kanban</h1>
          <p className="text-sm text-gray-400 mt-0.5">Glissez-déposez pour changer le statut</p>
        </div>
        <button
          onClick={fetchIncidents}
          className="flex items-center gap-2 rounded-lg border border-gray-700/60 px-3 py-2 text-sm text-gray-400 hover:text-white transition-colors"
        >
          <RefreshCw className="h-4 w-4" />
          Actualiser
        </button>
      </div>

      <div className="flex gap-4 overflow-x-auto pb-4">
        {COLUMNS.map(col => {
          const colIncidents = getColumnIncidents(col.id);
          const isOver = dragOver === col.id;
          return (
            <div
              key={col.id}
              onDragOver={e => handleDragOver(e, col.id)}
              onDrop={e => handleDrop(e, col.id)}
              onDragLeave={handleDragLeave}
              className={`w-72 shrink-0 rounded-xl border transition-all ${
                isOver ? `border-[${col.color}] bg-white/5` : 'border-gray-700/60 bg-gray-800'
              }`}
            >
              {/* Column header */}
              <div className={`flex items-center justify-between rounded-t-xl px-4 py-3 border-b border-gray-700/60 ${col.headerBg}`}>
                <span className={`text-sm font-semibold ${col.headerText}`}>{col.label}</span>
                <span className={`flex h-5 w-5 items-center justify-center rounded-full text-xs font-bold ${col.headerBg} ${col.headerText}`}>
                  {colIncidents.length}
                </span>
              </div>

              {/* Cards */}
              <div className="p-3 space-y-3 min-h-[200px]">
                {colIncidents.length === 0 ? (
                  <div className={`flex h-20 items-center justify-center rounded-lg border-2 border-dashed transition-colors ${
                    isOver ? 'border-blue-500/50 bg-blue-500/5' : 'border-gray-700/60'
                  }`}>
                    <p className="text-xs text-gray-600">Déposer ici</p>
                  </div>
                ) : (
                  colIncidents.map(incident => (
                    <div
                      key={incident._id}
                      draggable
                      onDragStart={e => handleDragStart(e, incident)}
                      onDragEnd={handleDragEnd}
                      onClick={() => navigate(`/incidents/${incident._id}`)}
                      className={`rounded-lg border border-gray-700/60 bg-gray-700/40 p-3 cursor-grab active:cursor-grabbing hover:border-violet-500/30 hover:bg-[#243044] transition-colors select-none ${
                        dragging?._id === incident._id ? 'opacity-50' : ''
                      }`}
                    >
                      {/* Ref + SLA dot */}
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-[10px] text-violet-400 font-mono font-medium">
                          {incident.reference || `INC-${incident._id?.slice(-6).toUpperCase()}`}
                        </span>
                        <span className={`h-2 w-2 rounded-full ${SLA_DOT(incident)}`} title="Statut SLA" />
                      </div>

                      {/* Title */}
                      <p className="text-sm font-medium text-gray-200 mb-2 leading-snug line-clamp-2">
                        {incident.title}
                      </p>

                      {/* Footer */}
                      <div className="flex items-center justify-between">
                        <SeverityBadge severity={incident.severity} />
                        {incident.assignedTo && (
                          <div
                            className="h-6 w-6 rounded-full bg-violet-500/20 flex items-center justify-center text-[9px] font-bold text-violet-400"
                            title={incident.assignedTo.name}
                          >
                            {initials(incident.assignedTo.name)}
                          </div>
                        )}
                      </div>

                      <p className="text-[10px] text-gray-600 mt-2">{timeAgo(incident.createdAt)}</p>
                    </div>
                  ))
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

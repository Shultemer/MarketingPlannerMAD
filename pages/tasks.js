import { useState, useEffect } from 'react';
import Layout from '../components/Layout';
import api from '../lib/api';
import { useUser } from '../lib/UserContext';
import { useRouter } from 'next/router';
import { Plus, Check, Clock, AlertCircle, X, ChevronDown } from 'lucide-react';
import toast from 'react-hot-toast';

const STATUS_CFG = {
  pendiente:   { label:'Pendiente',   color:'bg-gray-100 text-gray-600',    dot:'bg-gray-400'    },
  en_proceso:  { label:'En proceso',  color:'bg-blue-100 text-blue-700',    dot:'bg-blue-500'    },
  completada:  { label:'Completada',  color:'bg-green-100 text-green-700',  dot:'bg-green-500'   },
  bloqueada:   { label:'Bloqueada',   color:'bg-red-100 text-red-700',      dot:'bg-red-500'     },
};
const STATUSES = Object.keys(STATUS_CFG);

export default function Tasks() {
  const { activeUser, teamMembers, permissions } = useUser();
  const router = useRouter();
  const [tasks, setTasks] = useState([]);
  const [campaigns, setCampaigns] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filterStatus, setFilterStatus] = useState('');
  const [showNew, setShowNew] = useState(false);
  const [form, setForm] = useState({ title:'', description:'', campaign_id:'', assigned_to_id:'', due_date:'' });

  useEffect(() => { 
    const token = localStorage.getItem('token');
    if (token) { loadTasks(); loadCampaigns(); }
  }, [activeUser]);

  async function loadTasks() {
    setLoading(true);
    try {
      const params = activeUser ? `?assigned_to_id=${activeUser.id}` : '';
      const { data } = await api.get(`/tasks${params}`);
      setTasks(Array.isArray(data) ? data : []);
    } catch { 
      setTasks([]);
    }
    finally { setLoading(false); }
  }

  async function loadCampaigns() {
    try { const { data } = await api.get(`/campaigns?year=${new Date().getFullYear()}`); setCampaigns(data); }
    catch {}
  }

  async function createTask() {
    if (!form.title.trim()) return;
    try {
      const payload = {
        ...form,
        campaign_id: form.campaign_id || null,
        assigned_to_id: form.assigned_to_id || (activeUser?.id || null),
      };
      await api.post('/tasks', payload);
      toast.success('Tarea creada');
      setForm({ title:'', description:'', campaign_id:'', assigned_to_id:'', due_date:'' });
      setShowNew(false);
      loadTasks();
    } catch { toast.error('Error al crear tarea'); }
  }

  async function updateStatus(taskId, newStatus) {
    try {
      await api.put(`/tasks/${taskId}`, { status: newStatus });
      setTasks(prev => prev.map(t => t.id === taskId ? {...t, status: newStatus} : t));
      toast.success(`Tarea: ${STATUS_CFG[newStatus].label}`);
    } catch { toast.error('Error al actualizar'); }
  }

  async function deleteTask(taskId) {
    if (!confirm('¿Eliminar esta tarea?')) return;
    await api.delete(`/tasks/${taskId}`);
    setTasks(prev => prev.filter(t => t.id !== taskId));
    toast.success('Tarea eliminada');
  }

  const filtered = tasks.filter(t => !filterStatus || t.status === filterStatus);
  const counts = {};
  tasks.forEach(t => { counts[t.status] = (counts[t.status]||0)+1; });

  const inp = "w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm focus:ring-2 focus:ring-green-500 focus:outline-none";

  const pageTitle = activeUser
    ? `Mis Tareas — ${activeUser.name}`
    : 'Todas las Tareas';

  return (
    <Layout>
      <div className="p-5 max-w-4xl mx-auto">

        {/* Header */}
        <div className="flex items-center justify-between mb-5">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">{pageTitle}</h1>
            <p className="text-gray-500 text-sm mt-0.5">{tasks.length} tareas en total</p>
          </div>
          {permissions.canAssignTasks && (
            <button onClick={() => setShowNew(!showNew)}
              className="flex items-center gap-2 text-white px-4 py-2.5 rounded-xl text-sm font-semibold"
              style={{background:'linear-gradient(135deg,#2d8a45,#1a5c2a)'}}>
              <Plus size={15}/> Nueva tarea
            </button>
          )}
        </div>

        {/* Status summary pills */}
        <div className="flex gap-2 mb-5 flex-wrap">
          <button onClick={() => setFilterStatus('')}
            className={`px-4 py-2 rounded-xl text-sm font-semibold border-2 transition-all ${!filterStatus?'border-green-500 bg-green-50 text-green-700':'border-gray-200 text-gray-500 hover:border-gray-300'}`}>
            Todas <span className="ml-1 font-bold">({tasks.length})</span>
          </button>
          {STATUSES.map(s => {
            const cfg = STATUS_CFG[s];
            const n = counts[s]||0;
            return (
              <button key={s} onClick={() => setFilterStatus(filterStatus===s?'':s)}
                className={`px-4 py-2 rounded-xl text-sm font-semibold border-2 transition-all flex items-center gap-2 ${filterStatus===s?'border-transparent shadow '+cfg.color:'border-gray-200 text-gray-500 hover:border-gray-300'}`}>
                <div className={`w-2 h-2 rounded-full ${cfg.dot}`}/>
                {cfg.label} <span className="font-bold">({n})</span>
              </button>
            );
          })}
        </div>

        {/* New task form */}
        {showNew && permissions.canAssignTasks && (
          <div className="bg-green-50 border border-green-200 rounded-2xl p-5 mb-5 space-y-4">
            <h3 className="font-bold text-gray-800">Nueva tarea</h3>
            <div className="grid grid-cols-2 gap-4">
              <div className="col-span-2">
                <label className="text-xs font-bold text-gray-700 mb-1 block">Título *</label>
                <input value={form.title} onChange={e=>setForm(f=>({...f,title:e.target.value}))} className={inp} placeholder="¿Qué hay que hacer?" autoFocus/>
              </div>
              <div className="col-span-2">
                <label className="text-xs font-bold text-gray-700 mb-1 block">Descripción</label>
                <textarea value={form.description} onChange={e=>setForm(f=>({...f,description:e.target.value}))} rows={2} className={inp+' resize-none'} placeholder="Detalles adicionales..."/>
              </div>
              <div>
                <label className="text-xs font-bold text-gray-700 mb-1 block">Campaña relacionada</label>
                <select value={form.campaign_id} onChange={e=>setForm(f=>({...f,campaign_id:e.target.value}))} className={inp}>
                  <option value="">Sin campaña específica</option>
                  {campaigns.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </div>
              <div>
                <label className="text-xs font-bold text-gray-700 mb-1 block">Asignar a</label>
                <select value={form.assigned_to_id} onChange={e=>setForm(f=>({...f,assigned_to_id:e.target.value}))} className={inp}>
                  <option value="">Sin asignar</option>
                  {teamMembers.map(m=><option key={m.id} value={m.id}>{m.name} ({m.role})</option>)}
                </select>
              </div>
              <div>
                <label className="text-xs font-bold text-gray-700 mb-1 block">Fecha límite</label>
                <input type="date" value={form.due_date} onChange={e=>setForm(f=>({...f,due_date:e.target.value}))} className={inp}/>
              </div>
            </div>
            <div className="flex gap-2">
              <button onClick={createTask} disabled={!form.title.trim()}
                className="text-white px-5 py-2 rounded-lg text-sm font-semibold disabled:opacity-40"
                style={{background:'linear-gradient(135deg,#2d8a45,#1a5c2a)'}}>
                Crear tarea
              </button>
              <button onClick={() => setShowNew(false)} className="px-5 py-2 border border-gray-300 rounded-lg text-sm text-gray-600 hover:bg-gray-50">Cancelar</button>
            </div>
          </div>
        )}

        {/* Task list */}
        {loading ? (
          <div className="text-center py-16 text-gray-400">Cargando...</div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-16">
            <p className="text-5xl mb-3">📋</p>
            <p className="text-gray-500 text-lg">{filterStatus ? `Sin tareas "${STATUS_CFG[filterStatus]?.label}"` : 'No hay tareas aún'}</p>
            {permissions.canAssignTasks && !filterStatus && (
              <button onClick={() => setShowNew(true)} className="mt-3 text-white px-5 py-2 rounded-lg text-sm font-semibold" style={{background:'linear-gradient(135deg,#2d8a45,#1a5c2a)'}}>
                Crear primera tarea
              </button>
            )}
          </div>
        ) : (
          <div className="space-y-3">
            {filtered.map(task => {
              const cfg = STATUS_CFG[task.status] || STATUS_CFG.pendiente;
              const isOverdue = task.due_date && task.status !== 'completada' && new Date(task.due_date+'T00:00:00') < new Date();
              return (
                <div key={task.id} className={`bg-white border-2 rounded-2xl p-4 shadow-sm transition-all hover:shadow-md ${task.status==='completada'?'opacity-60 border-gray-100':'border-gray-100'} ${isOverdue?'border-red-200':''}`}>
                  <div className="flex items-start gap-3">
                    {/* Status circle - click to advance */}
                    <button onClick={() => {
                        const order = STATUSES;
                        const next = order[(order.indexOf(task.status)+1)%order.length];
                        updateStatus(task.id, next);
                      }}
                      className={`w-7 h-7 rounded-full border-2 flex items-center justify-center flex-shrink-0 mt-0.5 transition-colors ${task.status==='completada'?'bg-green-500 border-green-500':'border-gray-300 hover:border-green-400'}`}
                      title="Click para avanzar estado">
                      {task.status==='completada' && <Check size={14} className="text-white"/>}
                    </button>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <p className={`font-semibold text-sm text-gray-900 ${task.status==='completada'?'line-through text-gray-400':''}`}>{task.title}</p>
                        {/* Status selector */}
                        <div className="flex items-center gap-2 flex-shrink-0">
                          <select value={task.status} onChange={e=>updateStatus(task.id,e.target.value)}
                            className={`text-xs px-2 py-1 rounded-full font-semibold border-0 cursor-pointer ${cfg.color}`}>
                            {STATUSES.map(s=><option key={s} value={s}>{STATUS_CFG[s].label}</option>)}
                          </select>
                          {permissions.canDelete && (
                            <button onClick={()=>deleteTask(task.id)} className="p-1 hover:bg-red-50 rounded text-gray-300 hover:text-red-400"><X size={13}/></button>
                          )}
                        </div>
                      </div>

                      {task.description && <p className="text-xs text-gray-500 mt-1">{task.description}</p>}

                      <div className="flex items-center gap-3 mt-2 flex-wrap">
                        {task.campaign_name && (
                          <button onClick={() => router.push(`/campaigns/${task.campaign_id}`)}
                            className="text-xs text-green-600 hover:underline font-medium flex items-center gap-1">
                            📅 {task.campaign_name}
                          </button>
                        )}
                        {task.assignee_name && (
                          <span className="text-xs bg-gray-100 text-gray-600 px-2 py-0.5 rounded-full flex items-center gap-1">
                            👤 {task.assignee_name}
                          </span>
                        )}
                        {task.due_date && (
                          <span className={`text-xs flex items-center gap-1 font-medium ${isOverdue?'text-red-600':'text-gray-400'}`}>
                            {isOverdue ? <AlertCircle size={12}/> : <Clock size={12}/>}
                            {new Date(task.due_date+'T00:00:00').toLocaleDateString('es-EC',{day:'numeric',month:'short'})}
                            {isOverdue && ' · Vencida'}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </Layout>
  );
}

import { useState, useEffect } from 'react';
import Layout from '../../components/Layout';
import api from '../../lib/api';
import { useRouter } from 'next/router';
import { Plus, Copy, Trash2, Eye } from 'lucide-react';
import toast from 'react-hot-toast';

const STATUSES = ['IDEA','PLANIFICANDO','PREPARANDO','ACTIVA','FINALIZADA'];
const STATUS_COLORS = { IDEA:'bg-gray-100 text-gray-600',PLANIFICANDO:'bg-blue-100 text-blue-700',PREPARANDO:'bg-yellow-100 text-yellow-700',ACTIVA:'bg-green-600 text-white',FINALIZADA:'bg-purple-100 text-purple-700' };
const TYPE_COLORS = { 'Fecha Comercial':'bg-blue-100 text-blue-700',Producto:'bg-green-100 text-green-700',Convenio:'bg-purple-100 text-purple-700',Liquidación:'bg-red-100 text-red-700',Especial:'bg-gray-100 text-gray-600' };

export default function Campaigns() {
  const router = useRouter();
  const [campaigns, setCampaigns] = useState([]);
  const [filtered, setFiltered] = useState([]);
  const [loading, setLoading] = useState(true);
  const [year, setYear] = useState(new Date().getFullYear());
  const [filters, setFilters] = useState({ status:'', campaign_type:'' });
  const [statusCounts, setStatusCounts] = useState({});

  useEffect(() => { loadCampaigns(); }, [year]);
  useEffect(() => {
    let f = [...campaigns];
    if (filters.status) f = f.filter(c => c.status === filters.status);
    if (filters.campaign_type) f = f.filter(c => c.campaign_type === filters.campaign_type);
    setFiltered(f);
    const counts = {};
    campaigns.forEach(c => { counts[c.status] = (counts[c.status]||0) + 1; });
    setStatusCounts(counts);
  }, [campaigns, filters]);

  async function loadCampaigns() {
    setLoading(true);
    try { const { data } = await api.get(`/campaigns?year=${year}`); setCampaigns(data); }
    finally { setLoading(false); }
  }

  async function quickStatusChange(id, newStatus) {
    await api.put(`/campaigns/${id}`, { status: newStatus });
    setCampaigns(prev => prev.map(c => c.id === id ? {...c, status: newStatus} : c));
    toast.success(`Estado: ${newStatus}`);
  }

  async function deleteCampaign(id, name) {
    if (!confirm(`¿Eliminar "${name}"?`)) return;
    await api.delete(`/campaigns/${id}`);
    toast.success('Campaña eliminada');
    loadCampaigns();
  }

  async function duplicateCampaign(id, name) {
    const yr = prompt(`Duplicar "${name}" para el año:`, String(year + 1));
    if (!yr) return;
    const { data } = await api.post(`/campaigns/${id}?action=duplicate`, { year: parseInt(yr) });
    toast.success(`Duplicada para ${yr}`);
    router.push(`/campaigns/${data.id}`);
  }

  return (
    <Layout>
      <div className="p-5">
        {/* Header */}
        <div className="flex items-center justify-between mb-4">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Campañas</h1>
            <p className="text-gray-500 text-sm mt-0.5">{filtered.length} de {campaigns.length} campañas · {year}</p>
          </div>
          <div className="flex gap-3">
            <select value={year} onChange={e => setYear(Number(e.target.value))} className="border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-green-400">
              {Array.from({length:5},(_,i)=>new Date().getFullYear()-1+i).map(y=><option key={y}>{y}</option>)}
            </select>
            <button onClick={() => router.push('/campaigns/new')}
              className="flex items-center gap-2 text-white px-4 py-2 rounded-lg text-sm font-semibold"
              style={{ background: 'linear-gradient(135deg, #2d8a45, #1a5c2a)' }}>
              <Plus size={15}/> Nueva
            </button>
          </div>
        </div>

        {/* Status quick-filter pills */}
        <div className="flex gap-2 mb-4 flex-wrap">
          <button onClick={() => setFilters(f => ({...f, status:''}))}
            className={`px-3 py-1.5 rounded-lg text-sm font-medium border transition-colors ${!filters.status ? 'border-green-500 bg-green-50 text-green-700' : 'border-gray-200 text-gray-500 hover:border-gray-300'}`}>
            Todos <span className="ml-1 text-xs font-bold">({campaigns.length})</span>
          </button>
          {STATUSES.map(s => (
            <button key={s} onClick={() => setFilters(f => ({...f, status: f.status===s?'':s}))}
              className={`px-3 py-1.5 rounded-lg text-sm font-semibold border transition-colors ${filters.status===s ? 'border-transparent shadow-sm ' + STATUS_COLORS[s] : 'border-gray-200 text-gray-500 hover:border-gray-300'}`}>
              {s} {statusCounts[s] ? <span className="ml-1 text-xs">({statusCounts[s]})</span> : ''}
            </button>
          ))}
          {filters.campaign_type && (
            <button onClick={() => setFilters(f => ({...f, campaign_type:''}))} className="px-3 py-1.5 rounded-lg text-sm border border-blue-300 bg-blue-50 text-blue-700">
              {filters.campaign_type} ✕
            </button>
          )}
        </div>

        {/* Type filter */}
        <div className="flex gap-2 mb-4 flex-wrap">
          {['Fecha Comercial','Producto','Convenio','Liquidación','Especial'].map(t => (
            <button key={t} onClick={() => setFilters(f => ({...f, campaign_type: f.campaign_type===t?'':t}))}
              className={`px-2.5 py-1 rounded text-xs font-medium border transition-colors ${filters.campaign_type===t ? TYPE_COLORS[t]+' border-transparent' : 'border-gray-200 text-gray-500 hover:border-gray-300'}`}>
              {t}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="text-center py-16 text-gray-400">Cargando...</div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-16">
            <p className="text-5xl mb-4">📋</p>
            <p className="text-gray-500 text-lg mb-4">No hay campañas para mostrar</p>
            <button onClick={() => router.push('/campaigns/new')}
              className="text-white px-6 py-2.5 rounded-lg font-semibold" style={{ background: 'linear-gradient(135deg, #2d8a45, #1a5c2a)' }}>
              Crear primera campaña
            </button>
          </div>
        ) : (
          <div className="bg-white rounded-xl border overflow-hidden shadow-sm">
            <table className="w-full">
              <thead>
                <tr className="bg-gray-50 border-b text-xs font-semibold text-gray-500 uppercase tracking-wide">
                  <th className="px-4 py-3 text-left">Campaña</th>
                  <th className="px-4 py-3 text-left">Tipo</th>
                  <th className="px-4 py-3 text-left">Zona</th>
                  <th className="px-4 py-3 text-left">Fechas</th>
                  <th className="px-4 py-3 text-left">Estado</th>
                  <th className="px-4 py-3 text-center">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {filtered.map(c => (
                  <tr key={c.id} className={`hover:bg-gray-50 transition-colors ${c.status==='FINALIZADA'?'opacity-60':''}`}>
                    <td className="px-4 py-3">
                      <button onClick={() => router.push(`/campaigns/${c.id}`)} className="text-left">
                        <p className="font-semibold text-gray-900 hover:text-green-700 transition-colors text-sm">{c.name}</p>
                        {c.description && <p className="text-xs text-gray-400 truncate max-w-xs mt-0.5">{c.description}</p>}
                      </button>
                    </td>
                    <td className="px-4 py-3">
                      <button onClick={() => setFilters(f => ({...f, campaign_type: f.campaign_type===c.campaign_type?'':c.campaign_type}))}
                        className={`text-xs px-2 py-1 rounded-full font-medium cursor-pointer hover:opacity-80 ${TYPE_COLORS[c.campaign_type]||'bg-gray-100 text-gray-600'}`}>{c.campaign_type}</button>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex gap-1 flex-wrap">
                        {(c.zones||[]).map(z => <span key={z} className="text-xs bg-green-50 text-green-700 px-1.5 py-0.5 rounded">{z}</span>)}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-xs text-gray-500">
                      {c.start_date ? <span>{c.start_date} → {c.end_date||'?'}</span> : <span className="text-gray-300 italic">Sin fechas</span>}
                    </td>
                    <td className="px-4 py-3" onClick={e => e.stopPropagation()}>
                      <select
                        value={c.status}
                        onChange={e => quickStatusChange(c.id, e.target.value)}
                        className={`text-xs px-2 py-1.5 rounded-full font-semibold cursor-pointer border-0 focus:outline-none focus:ring-2 focus:ring-green-400 ${STATUS_COLORS[c.status]||'bg-gray-100 text-gray-600'}`}
                        style={{appearance:'auto'}}>
                        {STATUSES.map(s => <option key={s} value={s}>{s}</option>)}
                      </select>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-center gap-1.5">
                        <button onClick={() => router.push(`/campaigns/${c.id}`)} title="Ver" className="p-1.5 hover:bg-green-50 rounded text-green-600"><Eye size={14}/></button>
                        <button onClick={() => duplicateCampaign(c.id, c.name)} title="Duplicar" className="p-1.5 hover:bg-blue-50 rounded text-blue-500"><Copy size={14}/></button>
                        <button onClick={() => deleteCampaign(c.id, c.name)} title="Eliminar" className="p-1.5 hover:bg-red-50 rounded text-red-400"><Trash2 size={14}/></button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </Layout>
  );
}

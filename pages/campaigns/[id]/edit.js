import { useState, useEffect } from 'react';
import Layout from '../../../components/Layout';
import api from '../../../lib/api';
import { useRouter } from 'next/router';
import toast from 'react-hot-toast';
import { ChevronRight, ChevronLeft, Check, Save, Palette, FolderOpen } from 'lucide-react';

const STEPS = ['Identidad','Fechas y Zona','Canales','Estado'];
const TYPES = ['Fecha Comercial','Producto','Convenio','Liquidación','Especial'];
const OBJECTIVES = ['Ventas directas','Generación de leads','Posicionamiento de marca','Fidelización','Interno / Informativo'];
const ZONES = ['Nacional','Costa','Sierra','Amazonia','Guayaquil','Quito','Cuenca'];
const STATUSES = ['IDEA','PLANIFICANDO','PREPARANDO','ACTIVA','FINALIZADA'];
const STATUS_COLORS = { IDEA:'border-gray-300 bg-gray-50', PLANIFICANDO:'border-blue-300 bg-blue-50', PREPARANDO:'border-yellow-300 bg-yellow-50', ACTIVA:'border-green-400 bg-green-50', FINALIZADA:'border-purple-300 bg-purple-50' };
const chIcons = { facebook:'📘', instagram:'📷', whatsapp:'💬' };


export default function EditCampaign() {
  const router = useRouter();
  const { id } = router.query;
  const [step, setStep] = useState(0);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({ name:'', description:'', campaign_type:'Fecha Comercial', campaign_objective:'', status:'IDEA', zones:['Nacional'], start_date:'', end_date:'', channels:[] });

  useEffect(() => {
    if (!id) return;
    api.get(`/campaigns/${id}`).then(({ data }) => {
      setForm({
        name: data.name||'', description: data.description||'',
        campaign_type: data.campaign_type||'Especial', campaign_objective: data.campaign_objective||'',
        status: data.status||'IDEA', zones: data.zones||['Nacional'],
        start_date: data.start_date||'', end_date: data.end_date||'',
        channels: data.channels||[],
      });
      setLoading(false);
    }).catch(() => { toast.error('Error cargando campaña'); router.push('/campaigns'); });
  }, [id]);

  const set = (k,v) => setForm(f => ({...f,[k]:v}));
  const toggleZone = z => set('zones', form.zones.includes(z)?form.zones.filter(x=>x!==z):[...form.zones,z]);
  const toggleChannel = c => set('channels', form.channels.includes(c)?form.channels.filter(x=>x!==c):[...form.channels,c]);
  const inp = "w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm focus:ring-2 focus:ring-green-500 focus:outline-none";

  async function handleSave() {
    if (!form.name.trim()) { toast.error('El nombre es requerido'); return; }
    setSaving(true);
    try {
      await api.put(`/campaigns/${id}`, {
        name:form.name, description:form.description, campaign_type:form.campaign_type,
        campaign_objective:form.campaign_objective, status:form.status, zones:form.zones,
        start_date:form.start_date||null, end_date:form.end_date||null, channels:form.channels
      });
      toast.success('Campaña actualizada');
      router.push(`/campaigns/${id}`);
    } catch { toast.error('Error al guardar'); }
    finally { setSaving(false); }
  }

  if (loading) return <Layout><div className="flex items-center justify-center h-full text-gray-400">Cargando...</div></Layout>;

  return (
    <Layout>
      <div className="max-w-2xl mx-auto p-6">
        <div className="mb-6">
          <div className="flex items-center justify-between mb-2">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Editar Campaña</h1>
              <p className="text-gray-500 text-sm truncate max-w-xs">{form.name}</p>
            </div>
            <span className="text-sm text-gray-500">{step+1}/{STEPS.length}</span>
          </div>
          <div className="flex gap-1">
            {STEPS.map((s,i) => (
              <button key={i} onClick={()=>setStep(i)} className="flex-1">
                <div className={`h-2 rounded-full transition-colors ${i<=step?'bg-green-500':'bg-gray-200'}`}/>
                <p className="text-xs text-center mt-1 text-gray-400 hidden sm:block">{s}</p>
              </button>
            ))}
          </div>
        </div>

        {/* Quick access to Designs and Materials */}
        <div className="bg-blue-50 border border-blue-200 rounded-xl p-3 mb-4 flex items-center justify-between gap-4">
          <p className="text-xs text-blue-700 font-medium">Para gestionar Diseños y Materiales usa las pestañas en el detalle de la campaña</p>
          <button onClick={() => router.push(`/campaigns/${id}`)}
            className="flex items-center gap-1.5 text-xs font-bold text-white px-3 py-1.5 rounded-lg flex-shrink-0"
            style={{background:'linear-gradient(135deg,#2d8a45,#1a5c2a)'}}>
            <Palette size={12}/> Ver campaña completa
          </button>
        </div>

        <div className="bg-white rounded-2xl border shadow-sm p-6 min-h-80">
          {step===0 && (<div className="space-y-4">
            <h2 className="text-lg font-bold">Información básica</h2>
            <div><label className="block text-sm font-medium text-gray-700 mb-1">Nombre *</label>
              <input value={form.name} onChange={e=>set('name',e.target.value)} autoFocus className={inp}/></div>
            <div><label className="block text-sm font-medium text-gray-700 mb-1">Tipo *</label>
              <div className="grid grid-cols-3 gap-2">{TYPES.map(t=><button key={t} onClick={()=>set('campaign_type',t)} className={`py-2.5 px-3 rounded-lg border text-sm font-medium transition-colors ${form.campaign_type===t?'bg-green-600 text-white border-green-600':'border-gray-300 hover:border-green-400'}`}>{t}</button>)}</div></div>
            <div><label className="block text-sm font-medium text-gray-700 mb-1">Objetivo</label>
              <select value={form.campaign_objective} onChange={e=>set('campaign_objective',e.target.value)} className={inp}>
                <option value="">Sin objetivo</option>{OBJECTIVES.map(o=><option key={o}>{o}</option>)}</select></div>
            <div><label className="block text-sm font-medium text-gray-700 mb-1">Descripción</label>
              <textarea value={form.description} onChange={e=>set('description',e.target.value)} rows={3} className={inp+' resize-none'}/></div>
          </div>)}

          {step===1 && (<div className="space-y-4">
            <h2 className="text-lg font-bold">Fechas y Zona</h2>
            <div className="grid grid-cols-2 gap-4">
              <div><label className="block text-sm font-medium text-gray-700 mb-1">Inicio</label><input type="date" value={form.start_date} onChange={e=>set('start_date',e.target.value)} className={inp}/></div>
              <div><label className="block text-sm font-medium text-gray-700 mb-1">Fin</label><input type="date" value={form.end_date} onChange={e=>set('end_date',e.target.value)} className={inp}/></div>
            </div>
            {form.start_date&&form.end_date&&<p className="text-sm text-green-600 bg-green-50 rounded-lg px-3 py-2">Duración: {Math.max(0,Math.round((new Date(form.end_date)-new Date(form.start_date))/86400000))} días</p>}
            <div><label className="block text-sm font-medium text-gray-700 mb-2">Zona(s)</label>
              <div className="grid grid-cols-2 gap-2">{ZONES.map(z=><button key={z} onClick={()=>toggleZone(z)} className={`px-3 py-2.5 rounded-lg border text-sm font-medium flex items-center gap-2 ${form.zones.includes(z)?'bg-green-600 text-white border-green-600':'border-gray-300 hover:border-green-400'}`}>{form.zones.includes(z)&&<Check size={13}/>}{z}</button>)}</div></div>
          </div>)}

          {step===2 && (<div className="space-y-5">
            <h2 className="text-lg font-bold">Canales de publicación</h2>
            <p className="text-sm text-gray-500">¿En qué plataformas publicas esta campaña?</p>
            <div className="grid grid-cols-2 gap-3">
              {[
                {key:'meta',     icon:'📘', label:'META',     desc:'Facebook + Instagram'},
                {key:'tiktok',   icon:'🎵', label:'TikTok',   desc:'Videos cortos'},
                {key:'whatsapp', icon:'💬', label:'WhatsApp', desc:'Mensajes masivos'},
                {key:'email',    icon:'✉️', label:'Email',    desc:'Correo / newsletter'},
              ].map(ch=>(
                <button key={ch.key} onClick={()=>toggleChannel(ch.key)}
                  className={`p-4 rounded-xl border-2 text-left transition-all flex items-center gap-3 ${form.channels.includes(ch.key)?'border-green-500 bg-green-50':'border-gray-200 hover:border-green-300'}`}>
                  <span className="text-2xl flex-shrink-0">{ch.icon}</span>
                  <div className="flex-1">
                    <p className={`font-bold text-sm ${form.channels.includes(ch.key)?'text-green-700':'text-gray-700'}`}>{ch.label}</p>
                    <p className="text-xs text-gray-400">{ch.desc}</p>
                  </div>
                  {form.channels.includes(ch.key)&&<Check size={16} className="text-green-600 flex-shrink-0"/>}
                </button>
              ))}
            </div>
            <div className="bg-blue-50 rounded-xl p-3 text-xs text-blue-700 border border-blue-100">
              💡 Los formatos de cada diseño se configuran en la pestaña <strong>Diseños</strong> de la campaña.
            </div>
          </div>)}

          {step===3 && (<div className="space-y-4">
            <h2 className="text-lg font-bold">Estado</h2>
            <div className="grid grid-cols-2 gap-3">
              {STATUSES.map(s=><button key={s} onClick={()=>set('status',s)}
                className={`p-4 rounded-xl border-2 text-sm font-semibold text-left transition-all ${form.status===s?(STATUS_COLORS[s]||'border-green-400 bg-green-50')+' ring-2 ring-green-500':'border-gray-200 hover:border-gray-300'}`}>
                {form.status===s&&<Check size={13} className="inline mr-1 text-green-600"/>}{s}
              </button>)}
            </div>
            <div className="bg-green-50 rounded-xl p-4 text-sm text-green-700">
              <p className="font-semibold mb-1">💡 Flujo</p>
              <p className="text-xs">IDEA → PLANIFICANDO → PREPARANDO → ACTIVA → FINALIZADA</p>
            </div>
            <p className="text-xs text-gray-400">Para editar productos y diseños, usa las pestañas dentro de la campaña.</p>
          </div>)}
        </div>

        <div className="flex justify-between mt-5">
          <button onClick={()=>step===0?router.push(`/campaigns/${id}`):setStep(s=>s-1)} className="flex items-center gap-2 px-5 py-2.5 border border-gray-300 rounded-lg text-sm font-medium hover:bg-gray-50">
            <ChevronLeft size={15}/>{step===0?'Cancelar':'Anterior'}
          </button>
          <div className="flex gap-3">
            <button onClick={handleSave} disabled={saving} className="flex items-center gap-2 text-white px-5 py-2.5 rounded-lg text-sm font-semibold disabled:opacity-50" style={{background:'linear-gradient(135deg,#16a34a,#166534)'}}>
              <Save size={14}/>{saving?'Guardando...':'Guardar'}
            </button>
            {step<STEPS.length-1&&<button onClick={()=>setStep(s=>s+1)} className="flex items-center gap-2 text-white px-5 py-2.5 rounded-lg text-sm font-semibold" style={{background:'linear-gradient(135deg,#2d8a45,#1a5c2a)'}}>Siguiente<ChevronRight size={15}/></button>}
          </div>
        </div>
      </div>
    </Layout>
  );
}

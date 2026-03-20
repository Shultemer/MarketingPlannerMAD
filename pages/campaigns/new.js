import { useState, useEffect, useRef } from 'react';
import Layout from '../../components/Layout';
import api from '../../lib/api';
import { useRouter } from 'next/router';
import toast from 'react-hot-toast';
import { ChevronRight, ChevronLeft, Check, Plus } from 'lucide-react';

const STEPS = ['Identidad','Fechas y Zona','Canales','Checklist'];
const TYPES = ['Fecha Comercial','Producto','Convenio','Liquidación','Especial'];
const OBJECTIVES = ['Ventas directas','Generación de leads','Posicionamiento de marca','Fidelización','Interno / Informativo'];
const ZONES = ['Nacional','Costa','Sierra','Amazonia','Guayaquil','Quito','Cuenca'];
const STATUSES = ['IDEA','PLANIFICANDO','PREPARANDO','ACTIVA','FINALIZADA'];
const CHANNELS = [
  { key:'meta',      icon:'📘', label:'META',     desc:'Facebook + Instagram' },
  { key:'tiktok',    icon:'🎵', label:'TikTok',   desc:'Videos cortos' },
  { key:'whatsapp',  icon:'💬', label:'WhatsApp', desc:'Mensajes masivos' },
  { key:'email',     icon:'✉️', label:'Email',    desc:'Correo / newsletter' },
];

export default function NewCampaign() {
  const router = useRouter();
  const { date, name: prefillName } = router.query;
  const [step, setStep] = useState(0);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    name:'', description:'', campaign_type:'Fecha Comercial', campaign_objective:'',
    status:'IDEA', zones:['Nacional'], start_date:'', end_date:'', channels:[],
    selectedTemplateTasks: {}, // { [templateId]: Set of task indexes } - empty set = none selected, all selected = all indexes
    custom_tasks: [],
  });
  const [templates, setTemplates] = useState([]);
  const [expandedTemplate, setExpandedTemplate] = useState(null);
  const [teamMembers, setTeamMembers] = useState([]);
  const [mentionOpen, setMentionOpen] = useState(false);
  const [mentionQuery, setMentionQuery] = useState('');
  const [activeTaskIdx, setActiveTaskIdx] = useState(null);
  const taskRefs = useRef({});

  useEffect(() => {
    if (prefillName) setForm(f => ({...f, name: decodeURIComponent(prefillName)}));
    if (date) setForm(f => ({...f, start_date: date}));
    api.get('/checklist?action=templates').then(r => setTemplates(r.data)).catch(() => {});
    const token = localStorage.getItem('token');
    if (token) fetch('/api/v1/team', { headers: { Authorization: `Bearer ${token}` }})
      .then(r=>r.json()).then(d=>setTeamMembers(Array.isArray(d)?d.filter(m=>m.is_active):[]))
      .catch(()=>{});
  }, [prefillName, date]);

  const set = (k,v) => setForm(f => ({...f,[k]:v}));
  const toggleZone = z => set('zones', form.zones.includes(z)?form.zones.filter(x=>x!==z):[...form.zones,z]);
  const toggleChannel = c => set('channels', form.channels.includes(c)?form.channels.filter(x=>x!==c):[...form.channels,c]);
  const inp = "w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm focus:ring-2 focus:ring-green-500 focus:outline-none";

  // @mention for wizard tasks
  function handleCustomTaskInput(idx, val) {
    const tasks = [...form.custom_tasks];
    tasks[idx] = { ...tasks[idx], text: val };
    set('custom_tasks', tasks);
    setActiveTaskIdx(idx);
    const atIdx = val.lastIndexOf('@');
    if (atIdx >= 0 && !val.slice(atIdx+1).includes(' ')) {
      setMentionOpen(true); setMentionQuery(val.slice(atIdx+1));
    } else { setMentionOpen(false); }
  }

  function insertMentionInTask(member) {
    if (activeTaskIdx === null) return;
    const tasks = [...form.custom_tasks];
    const val = tasks[activeTaskIdx].text;
    const atIdx = val.lastIndexOf('@');
    tasks[activeTaskIdx] = { ...tasks[activeTaskIdx], text: val.slice(0,atIdx)+`@${member.name} `, assigned_to_id: member.id };
    set('custom_tasks', tasks);
    setMentionOpen(false);
    taskRefs.current[activeTaskIdx]?.focus();
  }

  async function handleFinish() {
    if (!form.name.trim()) { toast.error('El nombre es requerido'); return; }
    setSaving(true);
    try {
      const { data: campaign } = await api.post('/campaigns', {
        name:form.name, description:form.description, campaign_type:form.campaign_type,
        campaign_objective:form.campaign_objective, status:form.status, zones:form.zones,
        start_date:form.start_date||null, end_date:form.end_date||null, channels:form.channels
      });
      // Apply selected tasks from each selected template
      for (const [templateId, selectedSet] of Object.entries(form.selectedTemplateTasks)) {
        if (selectedSet.size > 0) {
          const template = templates.find(t => String(t.id) === String(templateId));
          const allIndexes = template ? template.tasks.map((_,i) => i) : [];
          const selectedArr = [...selectedSet];
          const isAllSelected = allIndexes.length === selectedArr.length;
          await api.post(`/campaigns/${campaign.id}/checklist/apply-template`, {
            template_id: parseInt(templateId),
            selected_tasks: isAllSelected ? null : selectedArr
          }).catch(()=>{});
        }
      }
      for (const task of form.custom_tasks) {
        if (task.text?.trim()) {
          await api.post(`/campaigns/${campaign.id}/checklist`, { task: task.text.trim(), assigned_to_id: task.assigned_to_id||null }).catch(()=>{});
        }
      }
      toast.success('¡Campaña creada!');
      router.push(`/campaigns/${campaign.id}`);
    } catch { toast.error('Error al crear'); }
    finally { setSaving(false); }
  }

  const filteredMentions = teamMembers.filter(m => m.name.toLowerCase().includes(mentionQuery.toLowerCase()));

  return (
    <Layout>
      <div className="max-w-2xl mx-auto p-6" onClick={()=>setMentionOpen(false)}>
        <div className="mb-6">
          <div className="flex items-center justify-between mb-2">
            <h1 className="text-2xl font-bold text-gray-900">Nueva Campaña</h1>
            <span className="text-sm text-gray-500">{step+1}/{STEPS.length}</span>
          </div>
          <div className="flex gap-1">
            {STEPS.map((s,i) => (<div key={i} className="flex-1">
              <div className={`h-2 rounded-full transition-colors ${i<=step?'bg-green-500':'bg-gray-200'}`}/>
              <p className="text-xs text-center mt-1 text-gray-400 hidden sm:block">{s}</p>
            </div>))}
          </div>
        </div>

        <div className="bg-white rounded-2xl border shadow-sm p-6 min-h-80">
          {/* STEP 0 — Identity */}
          {step===0 && (<div className="space-y-4">
            <h2 className="text-lg font-bold">Información básica</h2>
            <div><label className="block text-sm font-medium text-gray-700 mb-1">Nombre *</label>
              <input value={form.name} onChange={e=>set('name',e.target.value)} autoFocus className={inp} placeholder="Ej: Mes del Maestro 2026"/></div>
            <div><label className="block text-sm font-medium text-gray-700 mb-1">Tipo *</label>
              <div className="grid grid-cols-3 gap-2">{TYPES.map(t=><button key={t} onClick={()=>set('campaign_type',t)} className={`py-2.5 px-3 rounded-lg border text-sm font-medium transition-colors ${form.campaign_type===t?'bg-green-600 text-white border-green-600':'border-gray-300 hover:border-green-400'}`}>{t}</button>)}</div></div>
            <div><label className="block text-sm font-medium text-gray-700 mb-1">Objetivo</label>
              <select value={form.campaign_objective} onChange={e=>set('campaign_objective',e.target.value)} className={inp}>
                <option value="">Sin objetivo</option>{OBJECTIVES.map(o=><option key={o}>{o}</option>)}</select></div>
            <div><label className="block text-sm font-medium text-gray-700 mb-1">Descripción</label>
              <textarea value={form.description} onChange={e=>set('description',e.target.value)} rows={2} className={inp+' resize-none'}/></div>
            <div><label className="block text-sm font-medium text-gray-700 mb-1">Estado inicial</label>
              <div className="flex gap-2 flex-wrap">{STATUSES.map(s=><button key={s} onClick={()=>set('status',s)} className={`px-3 py-1.5 rounded-lg border text-sm font-medium ${form.status===s?'bg-green-600 text-white border-green-600':'border-gray-300 text-gray-600 hover:border-green-400'}`}>{s}</button>)}</div></div>
          </div>)}

          {/* STEP 1 — Dates & Zones */}
          {step===1 && (<div className="space-y-4">
            <h2 className="text-lg font-bold">Fechas y Zona</h2>
            <div className="grid grid-cols-2 gap-4">
              <div><label className="block text-sm font-medium text-gray-700 mb-1">Inicio</label><input type="date" value={form.start_date} onChange={e=>set('start_date',e.target.value)} className={inp}/></div>
              <div><label className="block text-sm font-medium text-gray-700 mb-1">Fin</label><input type="date" value={form.end_date} onChange={e=>set('end_date',e.target.value)} className={inp}/></div>
            </div>
            {form.start_date&&form.end_date&&<p className="text-sm text-green-600 bg-green-50 rounded-lg px-3 py-2">Duración: {Math.max(0,Math.round((new Date(form.end_date)-new Date(form.start_date))/86400000))} días</p>}
            <div><label className="block text-sm font-medium text-gray-700 mb-2">Zona(s) *</label>
              <div className="grid grid-cols-2 gap-2">{ZONES.map(z=><button key={z} onClick={()=>toggleZone(z)} className={`px-3 py-2.5 rounded-lg border text-sm font-medium flex items-center gap-2 ${form.zones.includes(z)?'bg-green-600 text-white border-green-600':'border-gray-300 hover:border-green-400'}`}>{form.zones.includes(z)&&<Check size={13}/>}{z}</button>)}</div></div>
          </div>)}

          {/* STEP 2 — Channels only (reference) */}
          {step===2 && (<div className="space-y-5">
            <h2 className="text-lg font-bold">Canales de publicación</h2>
            <p className="text-sm text-gray-500">Selecciona en qué plataformas vas a publicar esta campaña. Es solo referencia.</p>
            <div className="grid grid-cols-2 gap-3">
              {CHANNELS.map(ch=>(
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
              💡 Los formatos específicos de cada diseño se configuran en la pestaña <strong>Diseños</strong> de la campaña.
            </div>
          </div>)}

          {/* STEP 3 — Checklist */}
          {step===3 && (<div className="space-y-4" onClick={e=>e.stopPropagation()}>
            <h2 className="text-lg font-bold">Checklist de tareas</h2>
            {/* Templates - individual task selection */}
            <div className="space-y-2">
              {templates.map(t => {
                const tId = String(t.id);
                const sel = form.selectedTemplateTasks[tId] || new Set();
                const taskList = Array.isArray(t.tasks) ? t.tasks : [];
                const allSelected = sel.size === taskList.length && taskList.length > 0;
                const someSelected = sel.size > 0 && !allSelected;
                const isOpen = expandedTemplate === t.id;

                function toggleAll() {
                  const newSel = allSelected ? new Set() : new Set(taskList.map((_,i)=>i));
                  set('selectedTemplateTasks', { ...form.selectedTemplateTasks, [tId]: newSel });
                }
                function toggleTask(i) {
                  const newSel = new Set(sel);
                  newSel.has(i) ? newSel.delete(i) : newSel.add(i);
                  set('selectedTemplateTasks', { ...form.selectedTemplateTasks, [tId]: newSel });
                }

                return (
                  <div key={t.id} className={`border-2 rounded-xl overflow-hidden transition-all ${someSelected||allSelected?'border-green-400':'border-gray-200'}`}>
                    {/* Header */}
                    <div className="flex items-center gap-3 p-3">
                      <button onClick={toggleAll}
                        className={`w-5 h-5 rounded border-2 flex items-center justify-center flex-shrink-0 transition-colors ${allSelected?'border-green-500 bg-green-500':someSelected?'border-green-400 bg-green-100':'border-gray-300 hover:border-green-400'}`}>
                        {allSelected && <Check size={11} className="text-white"/>}
                        {someSelected && <span className="text-green-600 text-xs font-bold">–</span>}
                      </button>
                      <div className="flex-1 cursor-pointer" onClick={()=>setExpandedTemplate(isOpen?null:t.id)}>
                        <p className="font-semibold text-sm text-gray-800">{t.name}</p>
                        <p className="text-xs text-gray-400">
                          {sel.size > 0 ? <span className="text-green-600 font-medium">{sel.size} de {taskList.length} seleccionadas</span> : `${taskList.length} tareas`}
                        </p>
                      </div>
                      {t.is_default && <span className="text-xs bg-green-100 text-green-700 px-2 py-0.5 rounded-full font-semibold flex-shrink-0">Recomendada</span>}
                      <button onClick={()=>setExpandedTemplate(isOpen?null:t.id)}
                        className="text-xs text-blue-600 hover:underline px-2 py-1 rounded font-medium flex-shrink-0">
                        {isOpen?'▲ Ocultar':'▼ Ver tareas'}
                      </button>
                    </div>
                    {/* Task list - individually selectable */}
                    {isOpen && (
                      <div className="border-t bg-gray-50 divide-y divide-gray-100">
                        {taskList.map((task,i) => (
                          <button key={i} onClick={()=>toggleTask(i)}
                            className={`w-full flex items-center gap-3 px-4 py-2.5 text-left hover:bg-green-50 transition-colors ${sel.has(i)?'bg-green-50':''}`}>
                            <div className={`w-4 h-4 rounded border-2 flex items-center justify-center flex-shrink-0 transition-colors ${sel.has(i)?'border-green-500 bg-green-500':'border-gray-300'}`}>
                              {sel.has(i) && <Check size={9} className="text-white"/>}
                            </div>
                            <span className={`text-xs flex-1 ${sel.has(i)?'text-gray-800 font-medium':'text-gray-600'}`}>{task.task}</span>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
            {/* Custom tasks with @mention */}
            <div>
              <p className="text-sm font-semibold text-gray-700 mb-2">Tareas adicionales</p>
              <div className="space-y-2 relative">
                {form.custom_tasks.map((task,i) => (
                  <div key={i} className="flex gap-2 relative">
                    <div className="relative flex-1">
                      <input
                        ref={el=>taskRefs.current[i]=el}
                        value={task.text||''}
                        onChange={e=>handleCustomTaskInput(i,e.target.value)}
                        onFocus={()=>setActiveTaskIdx(i)}
                        onKeyDown={e=>{if(e.key==='Escape')setMentionOpen(false);}}
                        className={inp+' flex-1'}
                        placeholder={`Tarea ${i+1}... usa @nombre para asignar`}/>
                      {mentionOpen && activeTaskIdx===i && filteredMentions.length > 0 && (
                        <div className="absolute bottom-full left-0 mb-1 bg-white border rounded-xl shadow-xl z-30 py-1 min-w-52" onClick={e=>e.stopPropagation()}>
                          <p className="text-xs text-gray-400 px-3 py-1 font-semibold">Asignar a:</p>
                          {filteredMentions.map(m=>(
                            <button key={m.id} onClick={()=>insertMentionInTask(m)}
                              className="w-full text-left px-3 py-2 hover:bg-green-50 flex items-center gap-2 text-sm">
                              <div className="w-6 h-6 rounded-full bg-green-600 flex items-center justify-center text-white text-xs font-bold">{m.name[0]}</div>
                              <span className="font-medium flex-1">{m.name}</span>
                              <span className="text-xs text-gray-400">{m.role}</span>
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                    {task.assigned_to_id && <span className="flex items-center text-xs text-green-600 font-semibold bg-green-50 px-2 rounded-lg border border-green-200 flex-shrink-0">👤</span>}
                    <button onClick={()=>set('custom_tasks',form.custom_tasks.filter((_,j)=>j!==i))} className="text-red-400 px-2 flex-shrink-0">✕</button>
                  </div>
                ))}
              </div>
              <button onClick={()=>set('custom_tasks',[...form.custom_tasks,{text:'',assigned_to_id:null}])}
                className="mt-2 text-sm text-green-600 hover:underline font-medium flex items-center gap-1">
                <Plus size={13}/>Agregar tarea
              </button>
              <p className="text-xs text-gray-400 mt-1.5">Tip: escribe <code className="bg-gray-100 px-1 rounded">@nombre</code> para asignar a alguien del equipo</p>
            </div>
          </div>)}
        </div>

        <div className="flex justify-between mt-5">
          <button onClick={()=>step===0?router.back():setStep(s=>s-1)} className="flex items-center gap-2 px-5 py-2.5 border border-gray-300 rounded-lg text-sm font-medium hover:bg-gray-50">
            <ChevronLeft size={15}/>{step===0?'Cancelar':'Anterior'}
          </button>
          {step<STEPS.length-1
            ? <button onClick={()=>setStep(s=>s+1)} disabled={step===0&&!form.name.trim()}
                className="flex items-center gap-2 text-white px-5 py-2.5 rounded-lg text-sm font-semibold disabled:opacity-40"
                style={{background:'linear-gradient(135deg,#2d8a45,#1a5c2a)'}}>
                Siguiente<ChevronRight size={15}/>
              </button>
            : <button onClick={handleFinish} disabled={saving||!form.name.trim()}
                className="flex items-center gap-2 text-white px-6 py-2.5 rounded-lg text-sm font-semibold disabled:opacity-50"
                style={{background:'linear-gradient(135deg,#2d8a45,#1a5c2a)'}}>
                <Check size={15}/>{saving?'Guardando...':'Crear campaña'}
              </button>
          }
        </div>
      </div>
    </Layout>
  );
}

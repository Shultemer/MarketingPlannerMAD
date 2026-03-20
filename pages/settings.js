import { useState, useEffect } from 'react';
import Layout from '../components/Layout';
import api from '../lib/api';
import toast from 'react-hot-toast';
import { Plus, Edit2, Trash2, Check, X, Save, Download, Eye, EyeOff } from 'lucide-react';

const MONTHS = ['','Enero','Febrero','Marzo','Abril','Mayo','Junio','Julio','Agosto','Septiembre','Octubre','Noviembre','Diciembre'];
const TYPES = ['Fecha Comercial','Producto','Convenio','Liquidación','Especial'];
const ZONES_OPT = ['Nacional','Costa','Sierra','Amazonia','Guayaquil','Quito','Cuenca'];
const ROLES = ['admin','diseñador','editor','planificador'];

function DateForm({ initial, onSave, onCancel }) {
  const [f, setF] = useState(initial || { name:'', month:1, day:'', suggested_duration_days:15, campaign_type:'Fecha Comercial', default_zones:['Nacional'], default_channels:['facebook'], is_active:true });
  const s = (k,v) => setF(p=>({...p,[k]:v}));
  const toggleZ = z => s('default_zones', f.default_zones.includes(z)?f.default_zones.filter(x=>x!==z):[...f.default_zones,z]);
  const toggleC = c => s('default_channels', f.default_channels.includes(c)?f.default_channels.filter(x=>x!==c):[...f.default_channels,c]);
  const inp = "w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-green-500 focus:outline-none";
  return (
    <div className="bg-green-50 border border-green-200 rounded-xl p-4 space-y-3 mb-3">
      <div className="grid grid-cols-2 gap-3">
        <div className="col-span-2"><label className="text-xs font-bold text-gray-700 mb-1 block">Nombre *</label><input value={f.name} onChange={e=>s('name',e.target.value)} className={inp} autoFocus/></div>
        <div><label className="text-xs font-bold text-gray-700 mb-1 block">Mes *</label><select value={f.month} onChange={e=>s('month',parseInt(e.target.value))} className={inp}>{MONTHS.slice(1).map((m,i)=><option key={i+1} value={i+1}>{m}</option>)}</select></div>
        <div><label className="text-xs font-bold text-gray-700 mb-1 block">Día</label><input type="number" min={1} max={31} value={f.day||''} onChange={e=>s('day',e.target.value?parseInt(e.target.value):null)} className={inp} placeholder="Ej: 14"/></div>
        <div><label className="text-xs font-bold text-gray-700 mb-1 block">Duración (días)</label><input type="number" min={1} value={f.suggested_duration_days||15} onChange={e=>s('suggested_duration_days',parseInt(e.target.value))} className={inp}/></div>
        <div><label className="text-xs font-bold text-gray-700 mb-1 block">Tipo</label><select value={f.campaign_type} onChange={e=>s('campaign_type',e.target.value)} className={inp}>{TYPES.map(t=><option key={t}>{t}</option>)}</select></div>
      </div>
      <div><label className="text-xs font-bold text-gray-700 mb-1 block">Zonas por defecto</label><div className="flex gap-1.5 flex-wrap">{ZONES_OPT.map(z=><button key={z} onClick={()=>toggleZ(z)} className={`text-xs px-2.5 py-1 rounded-full border font-medium ${f.default_zones.includes(z)?'bg-green-600 text-white border-green-600':'border-gray-300 text-gray-600'}`}>{z}</button>)}</div></div>
      <div><label className="text-xs font-bold text-gray-700 mb-1 block">Canales</label><div className="flex gap-1.5">{['facebook','instagram','whatsapp'].map(c=><button key={c} onClick={()=>toggleC(c)} className={`text-xs px-2.5 py-1 rounded-full border font-medium ${f.default_channels.includes(c)?'bg-green-600 text-white border-green-600':'border-gray-300 text-gray-600'}`}>{c}</button>)}</div></div>
      <div className="flex gap-2 pt-1">
        <button onClick={()=>onSave(f)} disabled={!f.name.trim()} className="flex items-center gap-1.5 text-white px-4 py-2 rounded-lg text-sm font-semibold disabled:opacity-40" style={{background:'linear-gradient(135deg,#2d8a45,#1a5c2a)'}}><Save size={13}/>Guardar</button>
        <button onClick={onCancel} className="px-4 py-2 border border-gray-300 rounded-lg text-sm text-gray-600"><X size={13} className="inline mr-1"/>Cancelar</button>
      </div>
    </div>
  );
}

function ZoneForm({ initial, onSave, onCancel }) {
  const [f, setF] = useState(initial || { name:'', color_hex:'#2d8a45', type:'city' });
  const inp = "w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-green-500 focus:outline-none";
  return (
    <div className="bg-green-50 border border-green-200 rounded-xl p-4 space-y-3 mb-3">
      <div className="grid grid-cols-2 gap-3">
        <div className="col-span-2"><label className="text-xs font-bold text-gray-700 mb-1 block">Nombre *</label><input value={f.name} onChange={e=>setF(p=>({...p,name:e.target.value}))} className={inp} autoFocus/></div>
        <div><label className="text-xs font-bold text-gray-700 mb-1 block">Tipo</label>
          <select value={f.type} onChange={e=>setF(p=>({...p,type:e.target.value}))} className={inp}>
            <option value="region">Región</option><option value="city">Ciudad</option><option value="country">País</option></select></div>
        <div><label className="text-xs font-bold text-gray-700 mb-1 block">Color</label>
          <div className="flex gap-2 items-center"><input type="color" value={f.color_hex} onChange={e=>setF(p=>({...p,color_hex:e.target.value}))} className="w-10 h-9 border rounded-lg cursor-pointer p-1"/>
          <input value={f.color_hex} onChange={e=>setF(p=>({...p,color_hex:e.target.value}))} className={inp+' flex-1'} placeholder="#2d8a45"/></div></div>
      </div>
      <div className="flex gap-2">
        <button onClick={()=>onSave(f)} disabled={!f.name.trim()} className="flex items-center gap-1.5 text-white px-4 py-2 rounded-lg text-sm font-semibold disabled:opacity-40" style={{background:'linear-gradient(135deg,#2d8a45,#1a5c2a)'}}><Save size={13}/>Guardar</button>
        <button onClick={onCancel} className="px-4 py-2 border border-gray-300 rounded-lg text-sm text-gray-600">Cancelar</button>
      </div>
    </div>
  );
}

export default function Settings() {
  const [dates, setDates] = useState([]);
  const [zones, setZones] = useState([]);
  const [team, setTeam] = useState([]);
  const [stats, setStats] = useState(null);
  const [tab, setTab] = useState('dates');
  const [editingDate, setEditingDate] = useState(null);
  const [showNewDate, setShowNewDate] = useState(false);
  const [editingZone, setEditingZone] = useState(null);
  const [showNewZone, setShowNewZone] = useState(false);
  const [editingMember, setEditingMember] = useState(null);
  const [showNewMember, setShowNewMember] = useState(false);
  const [newMember, setNewMember] = useState({ name:'', email:'', role:'diseñador', password:'' });
  const [showPass, setShowPass] = useState(false);
  const PERM_KEYS = [
    { key:'canEdit',        label:'Editar campañas'      },
    { key:'canDelete',      label:'Eliminar campañas'    },
    { key:'canUpload',      label:'Subir materiales'     },
    { key:'canAssignTasks', label:'Asignar tareas'       },
    { key:'canViewAll',     label:'Ver todo'             },
    { key:'canManageTeam',  label:'Gestionar equipo'     },
  ];
  const NAV_PAGES = [
    { href:'/',           label:'Calendario'    },
    { href:'/campaigns',  label:'Campañas'      },
    { href:'/materials',  label:'Materiales'    },
    { href:'/checklists', label:'Checklists'    },
    { href:'/products',   label:'Productos'     },
    { href:'/settings',   label:'Configuración' },
  ];
  // Permissions enforced server-side via JWT role
  useEffect(() => {
    try { setCustomPerms(JSON.parse(localStorage.getItem('customPerms') || '{}')); } catch {}
  }, []);
  function saveCustomPerms(newPerms) {
    setCustomPerms(newPerms);
    // localStorage perms removed - server enforces roles via JWT
  }
  const DEFAULT_PERMS = {
    diseñador:   { canEdit:false, canDelete:false, canManageTeam:false, canViewAll:false, canUpload:true,  canAssignTasks:false },
    editor:      { canEdit:true,  canDelete:false, canManageTeam:false, canViewAll:true,  canUpload:true,  canAssignTasks:false },
    planificador:{ canEdit:true,  canDelete:false, canManageTeam:false, canViewAll:true,  canUpload:false, canAssignTasks:true  },
  };
  function togglePerm(role, key) {
    const base = customPerms[role] || {};
    // Use the actual role default if no custom value set yet
    const defaultVal = DEFAULT_PERMS[role]?.[key] ?? false;
    const current = base[key] !== undefined ? base[key] : defaultVal;
    saveCustomPerms({ ...customPerms, [role]: { ...base, [key]: !current } });
    toast('Los permisos por rol se gestionan en el servidor.'); return;
  }
  function toggleNav(role, href) {
    const base = customPerms[role] || {};
    const currentNav = base.navItems || null;
    // Get default navItems for this role from UserContext
    const defaultNav = { admin:['/','/campaigns','/materials','/checklists','/products','/settings'], diseñador:['/','/campaigns','/materials','/checklists'], editor:['/','/campaigns','/materials','/checklists'], planificador:['/','/campaigns','/checklists','/products'] };
    const nav = currentNav || defaultNav[role] || [];
    const newNav = nav.includes(href) ? nav.filter(x=>x!==href) : [...nav,href];
    saveCustomPerms({ ...customPerms, [role]: { ...(base), navItems: newNav } });
    toast('La navegación se controla por rol de servidor.'); return;
  }
  const DISPLAY_ROLES = ['diseñador','editor','planificador'];

  useEffect(() => {
    api.get('/config/predefined-dates').then(r=>setDates(r.data)).catch(()=>{});
    api.get('/zones').then(r=>setZones(r.data)).catch(()=>{});
    api.get('/team').then(r=>setTeam(r.data)).catch(()=>{});
    api.get('/config/stats').then(r=>setStats(r.data)).catch(()=>{});
  }, []);

  async function saveDate(f) {
    try {
      if (editingDate?.id) { const {data}=await api.put(`/config/predefined-dates/${editingDate.id}`,f); setDates(d=>d.map(x=>x.id===editingDate.id?data:x)); toast.success('Fecha actualizada'); }
      else { const {data}=await api.post('/config/predefined-dates',f); setDates(d=>[...d,data].sort((a,b)=>a.month-b.month||a.day-b.day)); toast.success('Fecha agregada'); }
      setEditingDate(null); setShowNewDate(false);
    } catch { toast.error('Error al guardar'); }
  }

  async function toggleDateActive(date) {
    const {data}=await api.put(`/config/predefined-dates/${date.id}`,{is_active:!date.is_active});
    setDates(d=>d.map(x=>x.id===date.id?data:x)); toast.success(data.is_active?'Activada':'Desactivada');
  }
  async function deleteDate(id, name) { if(!confirm(`¿Eliminar "${name}"?`)) return; await api.delete(`/config/predefined-dates/${id}`); setDates(d=>d.filter(x=>x.id!==id)); toast.success('Eliminada'); }

  async function saveZone(f) {
    try {
      if (editingZone?.id) { const {data}=await api.put(`/zones/${editingZone.id}`,f); setZones(z=>z.map(x=>x.id===editingZone.id?data:x)); toast.success('Zona actualizada'); }
      else { const {data}=await api.post('/zones',f); setZones(z=>[...z,data]); toast.success('Zona agregada'); }
      setEditingZone(null); setShowNewZone(false);
    } catch(e) { toast.error(e.response?.data?.error||'Error al guardar'); }
  }

  async function toggleZoneActive(zone) {
    const {data}=await api.put(`/zones/${zone.id}`,{is_active:!zone.is_active}); setZones(z=>z.map(x=>x.id===zone.id?data:x));
    toast.success(data.is_active?'Zona activada':'Zona desactivada');
  }
  async function deleteZone(id, name) { if(!confirm(`¿Eliminar zona "${name}"?`)) return; await api.delete(`/zones/${id}`); setZones(z=>z.filter(x=>x.id!==id)); toast.success('Zona eliminada'); }

  async function saveMember() {
    if (!newMember.name.trim()) return;
    try {
      const { data } = await api.post('/team', newMember);
      setTeam(t=>[...t,data]); setNewMember({name:'',email:'',role:'diseñador',password:''}); setShowNewMember(false);
      toast.success(`Usuario creado. Contraseña temporal: ${data.temp_password}`);
    } catch(e) { toast.error(e.response?.data?.error||'Error al crear usuario'); }
  }
  async function toggleMemberActive(m) { const {data}=await api.put(`/team/${m.id}`,{is_active:!m.is_active}); setTeam(t=>t.map(x=>x.id===m.id?data:x)); toast.success(data.is_active?'Activado':'Desactivado'); }
  async function deleteMember(id, name) { if(!confirm(`¿Desactivar a "${name}"? Sus datos y tareas se conservan.`)) return; await api.delete(`/team/${id}`); setTeam(t=>t.map(x=>x.id===id?{...x,is_active:false}:x)); toast.success('Usuario desactivado'); }
  async function doBackup() { toast('Creando backup...'); try { const token=localStorage.getItem('token'); const resp=await fetch('/api/v1/config/backup',{method:'POST',headers:{Authorization:`Bearer ${token}`}}); const blob=await resp.blob(); const url=URL.createObjectURL(blob); const a=document.createElement('a'); a.href=url; a.download=`backup-${new Date().toISOString().split('T')[0]}.db`; a.click(); URL.revokeObjectURL(url); toast.success('Backup descargado'); } catch { toast.error('Error'); } }

  const inp = "w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-green-500 focus:outline-none";
  const TABS = [['dates','📅 Fechas Ecuador'],['zones','🗺️ Zonas'],['team','👥 Equipo'],['perms','🔐 Permisos'],['system','⚙️ Sistema']];
  const ROLE_COLORS = { admin:'bg-red-100 text-red-700', diseñador:'bg-purple-100 text-purple-700', editor:'bg-blue-100 text-blue-700', planificador:'bg-yellow-100 text-yellow-700' };

  return (
    <Layout>
      <div className="max-w-4xl mx-auto p-5">
        <h1 className="text-2xl font-bold text-gray-900 mb-5">Configuración</h1>
        <div className="flex gap-1 mb-5 bg-white rounded-xl border p-1.5 shadow-sm">
          {TABS.map(([k,l])=><button key={k} onClick={()=>setTab(k)} className={`flex-1 py-2.5 px-3 rounded-lg text-sm font-semibold transition-colors ${tab===k?'text-white shadow':'text-gray-500 hover:text-gray-700'}`} style={tab===k?{background:'linear-gradient(135deg,#2d8a45,#1a5c2a)'}:{}}>{l}</button>)}
        </div>

        {/* FECHAS */}
        {tab==='dates' && (<div>
          <div className="flex items-center justify-between mb-4">
            <div><h2 className="text-lg font-bold text-gray-800">Fechas Comerciales Ecuador</h2>
              <p className="text-sm text-gray-500">{dates.filter(d=>d.is_active).length} activas · {dates.length} total</p></div>
            <button onClick={()=>{setShowNewDate(true);setEditingDate(null);}} className="flex items-center gap-2 text-white px-4 py-2 rounded-lg text-sm font-semibold" style={{background:'linear-gradient(135deg,#2d8a45,#1a5c2a)'}}><Plus size={14}/>Nueva</button>
          </div>
          {showNewDate&&!editingDate&&<DateForm onSave={saveDate} onCancel={()=>setShowNewDate(false)}/>}
          <div className="space-y-0.5">
            {MONTHS.slice(1).map((mn,mi) => {
              const mDates = dates.filter(d=>d.month===mi+1);
              if (!mDates.length) return null;
              return (<div key={mi+1}>
                <p className="text-xs font-bold text-gray-400 uppercase tracking-widest px-1 py-2">{mn}</p>
                {mDates.map(d=>(<div key={d.id}>
                  {editingDate?.id===d.id?<DateForm initial={d} onSave={saveDate} onCancel={()=>setEditingDate(null)}/>:(
                    <div className={`flex items-center gap-3 bg-white border rounded-xl px-4 py-3 shadow-sm mb-1.5 ${!d.is_active?'opacity-50':''}`}>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <p className="font-semibold text-sm text-gray-800">{d.name}</p>
                          {d.day&&<span className="text-xs text-gray-400">día {d.day}</span>}
                          <span className="text-xs bg-blue-100 text-blue-700 px-2 py-0.5 rounded-full">{d.campaign_type}</span>
                        </div>
                        <div className="flex gap-1.5 mt-1 flex-wrap">
                          {(d.default_zones||[]).map(z=><span key={z} className="text-xs bg-green-100 text-green-700 px-1.5 py-0.5 rounded">{z}</span>)}
                          <span className="text-xs text-gray-400">{d.suggested_duration_days}d</span>
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5 flex-shrink-0">
                        <button onClick={()=>toggleDateActive(d)} className={`text-xs px-2.5 py-1 rounded-full font-semibold border ${d.is_active?'bg-green-100 text-green-700 border-green-200':'bg-gray-100 text-gray-500 border-gray-200'}`}>{d.is_active?'Activa':'Inactiva'}</button>
                        <button onClick={()=>setEditingDate(d)} className="p-1.5 hover:bg-blue-50 rounded-lg text-blue-500"><Edit2 size={13}/></button>
                        <button onClick={()=>deleteDate(d.id,d.name)} className="p-1.5 hover:bg-red-50 rounded-lg text-red-400"><Trash2 size={13}/></button>
                      </div>
                    </div>)}
                </div>))}
              </div>);
            })}
          </div>
        </div>)}

        {/* ZONAS */}
        {tab==='zones' && (<div>
          <div className="flex items-center justify-between mb-4">
            <div><h2 className="text-lg font-bold text-gray-800">Zonas geográficas</h2>
              <p className="text-sm text-gray-500">{zones.filter(z=>z.is_active).length} activas · {zones.length} total</p></div>
            <button onClick={()=>{setShowNewZone(true);setEditingZone(null);}} className="flex items-center gap-2 text-white px-4 py-2 rounded-lg text-sm font-semibold" style={{background:'linear-gradient(135deg,#2d8a45,#1a5c2a)'}}><Plus size={14}/>Nueva zona</button>
          </div>
          {showNewZone&&!editingZone&&<ZoneForm onSave={saveZone} onCancel={()=>setShowNewZone(false)}/>}
          <div className="space-y-2">
            {zones.map(z=>(<div key={z.id}>
              {editingZone?.id===z.id?<ZoneForm initial={z} onSave={saveZone} onCancel={()=>setEditingZone(null)}/>:(
                <div className={`flex items-center gap-3 bg-white border rounded-xl px-4 py-3 shadow-sm ${!z.is_active?'opacity-50':''}`}>
                  <div className="w-5 h-5 rounded-full border-2 border-white shadow flex-shrink-0" style={{backgroundColor:z.color_hex}}/>
                  <div className="flex-1"><p className="font-semibold text-sm text-gray-800">{z.name}</p><p className="text-xs text-gray-400">{z.type} · {z.color_hex}</p></div>
                  <div className="flex items-center gap-1.5">
                    <button onClick={()=>toggleZoneActive(z)} className={`text-xs px-2.5 py-1 rounded-full font-semibold border ${z.is_active?'bg-green-100 text-green-700 border-green-200':'bg-gray-100 text-gray-500 border-gray-200'}`}>{z.is_active?'Activa':'Inactiva'}</button>
                    <button onClick={()=>setEditingZone(z)} className="p-1.5 hover:bg-blue-50 rounded-lg text-blue-500"><Edit2 size={13}/></button>
                    <button onClick={()=>deleteZone(z.id,z.name)} className="p-1.5 hover:bg-red-50 rounded-lg text-red-400"><Trash2 size={13}/></button>
                  </div>
                </div>)}
            </div>))}
          </div>
        </div>)}

        {/* EQUIPO */}
        {tab==='team' && (<div>
          <div className="flex items-center justify-between mb-4">
            <div><h2 className="text-lg font-bold text-gray-800">Equipo de Marketing</h2>
              <p className="text-sm text-gray-500">{team.filter(m=>m.is_active).length} activos · {team.length} usuarios</p></div>
            <button onClick={()=>setShowNewMember(!showNewMember)} className="flex items-center gap-2 text-white px-4 py-2 rounded-lg text-sm font-semibold" style={{background:'linear-gradient(135deg,#2d8a45,#1a5c2a)'}}><Plus size={14}/>Nuevo usuario</button>
          </div>
          {showNewMember && (
            <div className="bg-green-50 border border-green-200 rounded-xl p-4 mb-4 space-y-3">
              <h3 className="font-bold text-gray-800 text-sm">Nuevo usuario</h3>
              <div className="grid grid-cols-2 gap-3">
                <div><label className="text-xs font-bold text-gray-700 mb-1 block">Nombre *</label><input value={newMember.name} onChange={e=>setNewMember(m=>({...m,name:e.target.value}))} className={inp} placeholder="Nombre completo"/></div>
                <div><label className="text-xs font-bold text-gray-700 mb-1 block">Email</label><input value={newMember.email} onChange={e=>setNewMember(m=>({...m,email:e.target.value}))} className={inp} placeholder="Auto-generado si se deja vacío"/></div>
                <div><label className="text-xs font-bold text-gray-700 mb-1 block">Rol</label>
                  <select value={newMember.role} onChange={e=>setNewMember(m=>({...m,role:e.target.value}))} className={inp}>
                    {ROLES.map(r=><option key={r} value={r}>{r.charAt(0).toUpperCase()+r.slice(1)}</option>)}</select></div>
                <div><label className="text-xs font-bold text-gray-700 mb-1 block">Contraseña inicial</label>
                  <div className="relative"><input type={showPass?'text':'password'} value={newMember.password} onChange={e=>setNewMember(m=>({...m,password:e.target.value}))} className={inp+' pr-10'} placeholder="Dejar vacío = password123"/>
                  <button onClick={()=>setShowPass(!showPass)} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400">{showPass?<EyeOff size={14}/>:<Eye size={14}/>}</button></div></div>
              </div>
              <div className="flex gap-2">
                <button onClick={saveMember} className="flex items-center gap-1.5 text-white px-4 py-2 rounded-lg text-sm font-semibold" style={{background:'linear-gradient(135deg,#2d8a45,#1a5c2a)'}}><Save size={13}/>Crear usuario</button>
                <button onClick={()=>setShowNewMember(false)} className="px-4 py-2 border border-gray-300 rounded-lg text-sm text-gray-600">Cancelar</button>
              </div>
            </div>
          )}
          <div className="space-y-2">
            {team.map(m=>(
              <div key={m.id} className={`flex items-center gap-3 bg-white border rounded-xl px-4 py-3 shadow-sm ${!m.is_active?'opacity-50':''}`}>
                <div className="w-9 h-9 rounded-full flex items-center justify-center text-white text-sm font-bold flex-shrink-0" style={{background:'linear-gradient(135deg,#2d8a45,#1a5c2a)'}}>{m.name[0].toUpperCase()}</div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2"><p className="font-semibold text-sm text-gray-800">{m.name}</p>
                    <span className={`text-xs px-2 py-0.5 rounded-full font-semibold ${ROLE_COLORS[m.role]||'bg-gray-100 text-gray-600'}`}>{m.role}</span></div>
                  <p className="text-xs text-gray-400">{m.email}</p>
                </div>
                <div className="flex items-center gap-1.5 flex-shrink-0">
                  <button onClick={()=>toggleMemberActive(m)} className={`text-xs px-2.5 py-1 rounded-full font-semibold border ${m.is_active?'bg-green-100 text-green-700 border-green-200':'bg-gray-100 text-gray-500 border-gray-200'}`}>{m.is_active?'Activo':'Inactivo'}</button>
                  <button onClick={()=>deleteMember(m.id,m.name)} className="p-1.5 hover:bg-red-50 rounded-lg text-red-400"><Trash2 size={13}/></button>
                </div>
              </div>
            ))}
            {team.length===0&&<div className="text-center py-8 text-gray-400"><p className="text-4xl mb-2">👥</p><p>No hay usuarios en el equipo</p></div>}
          </div>
        </div>)}

        {/* PERMISOS */}
        {tab==='perms' && (<div className="space-y-4">
          <div>
            <h2 className="text-lg font-bold text-gray-800">Configurar permisos por rol</h2>
            <p className="text-sm text-gray-500 mt-1">Los cambios se guardan localmente y se aplican en esta computadora. El rol Admin siempre tiene acceso total.</p>
          </div>
          <div className="bg-white border rounded-2xl shadow-sm overflow-hidden">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-gray-50 border-b">
                  <th className="px-4 py-3 text-left text-xs font-bold text-gray-500 uppercase tracking-wide">Permiso</th>
                  {DISPLAY_ROLES.map(r => <th key={r} className="px-4 py-3 text-center text-xs font-bold text-gray-500 uppercase">{r}</th>)}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {PERM_KEYS.map(({key,label}) => (
                  <tr key={key} className="hover:bg-gray-50">
                    <td className="px-4 py-3 text-sm font-medium text-gray-700">{label}</td>
                    {DISPLAY_ROLES.map(role => {
                      const base = customPerms[role] || {};
                      const val = base[key] !== undefined ? base[key] : {diseñador:{canEdit:false,canDelete:false,canManageTeam:false,canViewAll:false,canUpload:true,canAssignTasks:false},editor:{canEdit:true,canDelete:false,canManageTeam:false,canViewAll:true,canUpload:true,canAssignTasks:false},planificador:{canEdit:true,canDelete:false,canManageTeam:false,canViewAll:true,canUpload:false,canAssignTasks:true}}[role]?.[key] ?? false;
                      return (
                        <td key={role} className="px-4 py-3 text-center">
                          <button onClick={() => togglePerm(role, key)}
                            className={`w-8 h-8 rounded-full border-2 flex items-center justify-center mx-auto transition-colors ${val?'border-green-500 bg-green-500':'border-gray-300 hover:border-green-400'}`}>
                            {val && <span className="text-white text-xs font-bold">✓</span>}
                          </button>
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="bg-white border rounded-2xl shadow-sm overflow-hidden">
            <div className="px-4 py-3 bg-gray-50 border-b">
              <p className="text-sm font-bold text-gray-700">Páginas visibles en el menú</p>
            </div>
            <table className="w-full text-sm">
              <thead><tr className="border-b">
                <th className="px-4 py-2.5 text-left text-xs font-bold text-gray-500">Página</th>
                {DISPLAY_ROLES.map(r=><th key={r} className="px-4 py-2.5 text-center text-xs font-bold text-gray-500">{r}</th>)}
              </tr></thead>
              <tbody className="divide-y divide-gray-100">
                {NAV_PAGES.map(({href,label}) => (
                  <tr key={href} className="hover:bg-gray-50">
                    <td className="px-4 py-2.5 text-sm text-gray-700">{label}</td>
                    {DISPLAY_ROLES.map(role => {
                      const base = customPerms[role] || {};
                      const defNav = {diseñador:['/','/campaigns','/materials','/checklists'],editor:['/','/campaigns','/materials','/checklists'],planificador:['/','/campaigns','/checklists','/products']};
                      const nav = base.navItems || defNav[role] || [];
                      const visible = nav.includes(href);
                      return (
                        <td key={role} className="px-4 py-2.5 text-center">
                          <button onClick={() => toggleNav(role, href)}
                            className={`w-7 h-7 rounded border-2 flex items-center justify-center mx-auto transition-colors ${visible?'border-green-500 bg-green-500':'border-gray-300 hover:border-gray-400'}`}>
                            {visible && <span className="text-white text-xs font-bold">✓</span>}
                          </button>
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="bg-yellow-50 border border-yellow-200 rounded-xl p-3 text-xs text-yellow-800">
            ⚠️ Los permisos se guardan en esta computadora. Para aplicarlos en otras computadoras, exporta la configuración o configúralos en cada equipo.
          </div>
        </div>)}

        {/* SISTEMA */}
        {tab==='system' && (<div className="space-y-4">
          <h2 className="text-lg font-bold text-gray-800">Sistema</h2>
          {stats&&(<div className="grid grid-cols-3 gap-3">
            <div className="bg-white border rounded-xl p-4 text-center shadow-sm"><p className="text-3xl font-bold" style={{color:'#2d8a45'}}>{stats.total}</p><p className="text-sm text-gray-500 mt-1">Campañas {stats.year}</p></div>
            <div className="bg-white border rounded-xl p-4 text-center shadow-sm"><p className="text-3xl font-bold text-green-600">{stats.active}</p><p className="text-sm text-gray-500 mt-1">Activas ahora</p></div>
            <div className="bg-white border rounded-xl p-4 text-center shadow-sm"><p className="text-3xl font-bold text-blue-600">{team.length}</p><p className="text-sm text-gray-500 mt-1">Usuarios</p></div>
          </div>)}
          <div className="bg-white border rounded-xl p-5 shadow-sm">
            <h3 className="font-bold text-gray-800 mb-1">Backup de datos</h3>
            <p className="text-sm text-gray-500 mb-4">Descarga una copia de seguridad de toda tu base de datos.</p>
            <button onClick={doBackup} className="flex items-center gap-2 text-white px-5 py-2.5 rounded-lg text-sm font-semibold" style={{background:'linear-gradient(135deg,#2d8a45,#1a5c2a)'}}><Download size={15}/>Crear y descargar backup</button>
          </div>
          <div className="bg-white border rounded-xl p-5 shadow-sm">
            <h3 className="font-bold text-gray-800 mb-3">Información</h3>
            <div className="space-y-2 text-sm">
              {[['Aplicación','Marketing Planner MAD ALFIN'],['Versión','3.2'],['Base de datos','SQLite (local)'],['Usuarios','Multiusuario con roles']].map(([k,v])=>(
                <div key={k} className="flex justify-between py-2 border-b last:border-0"><span className="text-gray-500">{k}</span><span className="font-semibold">{v}</span></div>
              ))}
            </div>
          </div>
        </div>)}
      </div>
    </Layout>
  );
}

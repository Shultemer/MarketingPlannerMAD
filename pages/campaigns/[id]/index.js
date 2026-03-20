import { useState, useEffect, useRef } from 'react';
import Layout from '../../../components/Layout';
import api from '../../../lib/api';
import { useRouter } from 'next/router';
import toast from 'react-hot-toast';
import { Edit2, Copy, Trash2, Upload, Check, X, ChevronDown, Download, Plus, Package, Search, Eye } from 'lucide-react';

const STATUSES = ['IDEA','PLANIFICANDO','PREPARANDO','ACTIVA','FINALIZADA'];
const STATUS_COLORS = { IDEA:'bg-gray-100 text-gray-600', PLANIFICANDO:'bg-blue-100 text-blue-700', PREPARANDO:'bg-yellow-100 text-yellow-700', ACTIVA:'bg-green-600 text-white', FINALIZADA:'bg-purple-100 text-purple-700' };
const ROL_COLORS = { principal:'bg-blue-100 text-blue-700', regalo:'bg-pink-100 text-pink-700', combo:'bg-purple-100 text-purple-700', destacado:'bg-yellow-100 text-yellow-700' };
const ROLES = ['principal','regalo','combo','destacado'];

const DESIGN_FORMATS = [
  { key:'1080x1080', label:'Cuadrado',          size:'1080×1080', ratio:'1:1'   },
  { key:'1080x1350', label:'Vertical feed',      size:'1080×1350', ratio:'4:5'  },
  { key:'1080x1920', label:'Historia / Reels',   size:'1080×1920', ratio:'9:16' },
  { key:'1280x720',  label:'Video horizontal',   size:'1280×720',  ratio:'16:9' },
  { key:'1200x628',  label:'Banner / Link',       size:'1200×628',  ratio:'1.91:1'},
  { key:'851x315',   label:'Portada META',        size:'851×315',   ratio:'2.7:1'},
];

const EMPTY_DESIGN = { name:'', description:'', formats:[], total_price:'', cuota:'', designer_notes:'', assigned_to_id:'', products:[] };

export default function CampaignDetail() {
  const router = useRouter();
  const { id, tab: tabQuery } = router.query;
  const [campaign, setCampaign] = useState(null);
  const [assets, setAssets] = useState([]);
  const [checklist, setChecklist] = useState([]);
  const [designs, setDesigns] = useState([]);
  const [teamMembers, setTeamMembers] = useState([]);
  const [tab, setTab] = useState('materials');
  const [uploading, setUploading] = useState(false);
  const [uploadCategory, setUploadCategory] = useState('referencia');
  const [newTask, setNewTask] = useState('');
  const [statusOpen, setStatusOpen] = useState(false);
  const [renaming, setRenaming] = useState(null);
  const [renameVal, setRenameVal] = useState('');
  const [lightbox, setLightbox] = useState(null);
  // Designs
  const [showDesignForm, setShowDesignForm] = useState(false);
  const [editingDesign, setEditingDesign] = useState(null); // null = new, object = editing
  const [designForm, setDesignForm] = useState(EMPTY_DESIGN);
  const [designProductSearch, setDesignProductSearch] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  // @mention
  const [mentionOpen, setMentionOpen] = useState(false);
  const [mentionQuery, setMentionQuery] = useState('');
  const taskInputRef = useRef();

  useEffect(() => { if (tabQuery) setTab(tabQuery); }, [tabQuery]);
  useEffect(() => { if (id) loadAll(); }, [id]);
  useEffect(() => {
    const h = e => { if (statusOpen) setStatusOpen(false); };
    document.addEventListener('click', h);
    return () => document.removeEventListener('click', h);
  }, [statusOpen]);

  // Lightbox keyboard navigation
  useEffect(() => {
    if (!lightbox) return;
    const imgAssets = assets.filter(a => a.file_type?.startsWith('image'));
    const h = e => {
      if (e.key === 'Escape') setLightbox(null);
      if (e.key === 'ArrowRight') {
        const idx = imgAssets.findIndex(a => a.id === lightbox.id);
        if (idx < imgAssets.length - 1) setLightbox(imgAssets[idx + 1]);
      }
      if (e.key === 'ArrowLeft') {
        const idx = imgAssets.findIndex(a => a.id === lightbox.id);
        if (idx > 0) setLightbox(imgAssets[idx - 1]);
      }
    };
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, [lightbox, assets]);

  async function loadAll() {
    try { const { data } = await api.get(`/campaigns/${id}`); setCampaign(data); } catch { router.push('/campaigns'); return; }
    try { const { data } = await api.get(`/campaigns/${id}/assets`); setAssets(data); } catch {}
    try { const { data } = await api.get(`/campaigns/${id}/checklist`); setChecklist(data); } catch {}
    try { const { data } = await api.get(`/designs/campaign/${id}`); setDesigns(data); } catch {}
    try {
      const token = localStorage.getItem('token');
      const r = await fetch('/api/v1/team', { headers: { Authorization: `Bearer ${token}` }});
      const d = await r.json();
      setTeamMembers(Array.isArray(d) ? d.filter(m => m.is_active) : []);
    } catch {}
  }
  async function loadAssets() { try { const { data } = await api.get(`/campaigns/${id}/assets`); setAssets(data); } catch {} }
  async function loadChecklist() { try { const { data } = await api.get(`/campaigns/${id}/checklist`); setChecklist(data); } catch {} }
  async function loadDesigns() { try { const { data } = await api.get(`/designs/campaign/${id}`); setDesigns(data); } catch {} }

  // ── ASSETS ──────────────────────────────────────────────────────────────────
  async function handleUpload(files) {
    setUploading(true);
    for (const file of files) {
      const fd = new FormData();
      fd.append('file', file);
      fd.append('label', file.name);
      fd.append('channel', 'general');
      fd.append('asset_category', uploadCategory);
      await api.post(`/campaigns/${id}/assets`, fd);
    }
    await loadAssets();
    setUploading(false);
    toast.success('Archivo(s) subidos');
  }

  async function deleteAsset(assetId) { await api.delete(`/assets/${assetId}`); loadAssets(); toast.success('Eliminado'); }

  async function renameAsset(assetId) {
    if (!renameVal.trim()) return;
    await api.put(`/assets/${assetId}`, { display_name: renameVal });
    setRenaming(null); loadAssets(); toast.success('Renombrado');
  }

  async function moveCategory(assetId, newCat) {
    await api.put(`/assets/${assetId}`, { asset_category: newCat });
    loadAssets();
  }

  async function downloadAsset(assetId, filename) {
    const token = localStorage.getItem('token');
    const resp = await fetch(`/api/v1/assets/${assetId}/file`, { headers: { Authorization: `Bearer ${token}` }});
    const blob = await resp.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a'); a.href = url; a.download = filename; a.click(); URL.revokeObjectURL(url);
  }

  async function downloadAll() {
    toast(`Descargando ${assets.length} archivos...`);
    for (const a of assets) await downloadAsset(a.id, a.display_name || a.filename);
  }

  // ── STATUS ───────────────────────────────────────────────────────────────────
  async function changeStatus(s) {
    await api.put(`/campaigns/${id}`, { status: s });
    setCampaign(c => ({...c, status: s})); setStatusOpen(false); toast.success(`Estado: ${s}`);
  }

  // ── CHECKLIST with @mention ──────────────────────────────────────────────────
  function handleTaskInput(e) {
    const val = e.target.value;
    setNewTask(val);
    const atIdx = val.lastIndexOf('@');
    if (atIdx >= 0 && !val.slice(atIdx+1).includes(' ')) {
      setMentionOpen(true);
      setMentionQuery(val.slice(atIdx+1));
    } else {
      setMentionOpen(false);
    }
  }

  function insertMention(member) {
    const atIdx = newTask.lastIndexOf('@');
    setNewTask(newTask.slice(0, atIdx) + `@${member.name} `);
    setMentionOpen(false);
    taskInputRef.current?.focus();
  }

  async function addTask() {
    if (!newTask.trim()) return;
    // Find ALL @mentions - create one task per person mentioned
    const allMentions = [...newTask.matchAll(/@([^@\s][^@\s]*)/g)];
    const assignedIds = [];
    allMentions.forEach(match => {
      const name = match[1].trim();
      const found = teamMembers.find(m => m.name.toLowerCase() === name.toLowerCase());
      if (found && !assignedIds.includes(found.id)) assignedIds.push(found.id);
    });
    if (assignedIds.length > 1) {
      // Multiple mentions: create one task per person
      for (const uid of assignedIds) {
        await api.post(`/campaigns/${id}/checklist`, { task: newTask.trim(), assigned_to_id: uid });
      }
    } else {
      // Single or no mention
      const assignedToId = assignedIds[0] || null;
      await api.post(`/campaigns/${id}/checklist`, { task: newTask.trim(), assigned_to_id: assignedToId });
    }
    setNewTask(''); setMentionOpen(false); loadChecklist();
  }

  async function toggleTask(taskId, isDone) { await api.put(`/checklist/${taskId}`, { is_done: !isDone }); loadChecklist(); }
  async function deleteTask(taskId) { await api.delete(`/checklist/${taskId}`); loadChecklist(); }
  async function deleteCampaign() {
    if (!confirm(`¿Eliminar "${campaign.name}"?`)) return;
    await api.delete(`/campaigns/${id}`); toast.success('Eliminada'); router.push('/campaigns');
  }

  // ── DESIGNS ──────────────────────────────────────────────────────────────────
  async function searchProductsForDesign(q) {
    setDesignProductSearch(q);
    if (!q.trim()) { setSearchResults([]); return; }
    try { const { data } = await api.get(`/products?search=${encodeURIComponent(q)}`); setSearchResults(data); } catch {}
  }

  function addProductToDesignForm(product) {
    const already = designForm.products.find(p => p.product_id === product.id);
    if (already) return toast('Ya está en este diseño');
    setDesignForm(f => ({
      ...f,
      products: [...f.products, { product_id: product.id, product_name: product.name, sku: product.sku, catalog_price: product.price, quantity: 1, rol: 'principal', notes: '' }]
    }));
    setDesignProductSearch(''); setSearchResults([]);
  }

  function updateDesignProduct(idx, field, val) {
    setDesignForm(f => ({
      ...f,
      products: f.products.map((p, i) => i === idx ? {...p, [field]: val} : p)
    }));
  }

  function removeDesignProduct(idx) {
    setDesignForm(f => ({ ...f, products: f.products.filter((_, i) => i !== idx) }));
  }

  async function saveDesign() {
    if (!designForm.name.trim()) { toast.error('El diseño necesita un nombre'); return; }
    try {
      if (editingDesign) {
        // Edit existing design - save format and products too
        const fmt = designForm.formats.length > 0 ? designForm.formats[0] : (editingDesign.format || null);
        await api.put(`/designs/${editingDesign.id}`, {
          name: designForm.name, description: designForm.description,
          format: fmt,
          total_price: designForm.total_price, cuota: designForm.cuota,
          designer_notes: designForm.designer_notes,
          assigned_to_id: designForm.assigned_to_id || null,
          products: designForm.products
        });
        toast.success('Diseño actualizado');
      } else {
        // Create new - if multiple formats selected, create one per format
        const formats = designForm.formats.length > 0 ? designForm.formats : [''];
        for (const fmt of formats) {
          const suffix = formats.length > 1 && fmt ? ` (${DESIGN_FORMATS.find(f=>f.key===fmt)?.label||fmt})` : '';
          await api.post(`/designs/campaign/${id}`, { ...designForm, format: fmt, name: designForm.name + suffix });
        }
        toast.success(formats.length > 1 ? `${formats.length} diseños creados` : 'Diseño creado');
      }
      setShowDesignForm(false); setEditingDesign(null);
      setDesignForm(EMPTY_DESIGN); setDesignProductSearch(''); setSearchResults([]);
      loadDesigns(); loadChecklist();
    } catch(e) { toast.error(e.response?.data?.error || 'Error al guardar'); }
  }

  function startEditDesign(design) {
    setEditingDesign(design);
    setDesignForm({
      name: design.name, description: design.description || '',
      formats: design.format ? [design.format] : [],
      total_price: design.total_price || '', cuota: design.cuota || '',
      designer_notes: design.designer_notes || '',
      assigned_to_id: design.assigned_to_id || '',
      products: design.products || []
    });
    setShowDesignForm(true);
  }

  async function duplicateDesign(design) {
    try {
      await api.post(`/designs/${design.id}/duplicate`, {});
      toast.success('Diseño duplicado');
      loadDesigns(); loadChecklist();
    } catch { toast.error('Error al duplicar'); }
  }

  async function deleteDesign(designId, name) {
    if (!confirm(`¿Eliminar diseño "${name}"?`)) return;
    await api.delete(`/designs/${designId}`);
    toast.success('Diseño eliminado'); loadDesigns();
  }

  if (!campaign) return <Layout><div className="flex items-center justify-center h-full text-gray-400 text-lg">Cargando...</div></Layout>;

  const done = checklist.filter(t => t.is_done).length;
  const pct = checklist.length ? Math.round((done/checklist.length)*100) : 0;
  const refs = assets.filter(a => (a.asset_category||'referencia') === 'referencia');
  const finalDesigns = assets.filter(a => a.asset_category === 'disenio');
  const dn = a => a.display_name || a.filename;
  const filteredMentions = teamMembers.filter(m => m.name.toLowerCase().includes(mentionQuery.toLowerCase()));

  function AssetThumb({ asset, category }) {
    const isImg = asset.file_type?.startsWith('image');
    const [imgError, setImgError] = useState(false);
    const showFallback = !isImg || imgError;
    return (
      <div className="bg-white border rounded-xl overflow-hidden group hover:shadow-lg transition-all">
        <div className="h-32 bg-gray-100 flex items-center justify-center relative overflow-hidden cursor-pointer"
          onClick={() => isImg && !imgError && setLightbox(asset)}>
          {isImg && !imgError
            ? <img src={`/assets/${asset.file_path.replace(/^assets\//,'')}`}
                alt={dn(asset)} className="w-full h-full object-cover"
                onError={() => setImgError(true)}/>
            : null}
          {showFallback && (
            <div className="absolute inset-0 flex items-center justify-center text-4xl">
              {asset.file_type?.includes('pdf')?'📄':asset.file_type?.includes('video')?'🎬':'🖼️'}
            </div>
          )}
          <div className="absolute inset-0 bg-black/0 group-hover:bg-black/25 transition-colors flex items-center justify-center gap-2 opacity-0 group-hover:opacity-100">
            {isImg && <button onClick={e=>{e.stopPropagation();setLightbox(asset);}} className="bg-white text-gray-800 text-xs font-bold px-2 py-1.5 rounded-lg shadow flex items-center gap-1"><Eye size={11}/>Ver</button>}
            <button onClick={e=>{e.stopPropagation();downloadAsset(asset.id,dn(asset));}} className="bg-white text-green-700 text-xs font-bold px-2 py-1.5 rounded-lg shadow flex items-center gap-1"><Download size={11}/>DL</button>
            <button onClick={e=>{e.stopPropagation();moveCategory(asset.id,category==='referencia'?'disenio':'referencia');}} title="Mover" className="bg-white text-blue-600 text-xs font-bold px-2 py-1.5 rounded-lg shadow">↔</button>
          </div>
        </div>
        <div className="p-2">
          {renaming === asset.id
            ? <div className="flex gap-1">
                <input value={renameVal} onChange={e=>setRenameVal(e.target.value)}
                  onKeyDown={e=>{if(e.key==='Enter')renameAsset(asset.id);if(e.key==='Escape')setRenaming(null);}}
                  className="text-xs border rounded px-1.5 py-1 flex-1 focus:outline-none focus:ring-1 focus:ring-green-400" autoFocus/>
                <button onClick={()=>renameAsset(asset.id)} className="text-green-600"><Check size={13}/></button>
                <button onClick={()=>setRenaming(null)} className="text-gray-400"><X size={13}/></button>
              </div>
            : <div className="flex items-center gap-1">
                <p className="text-xs font-medium text-gray-700 truncate flex-1">{dn(asset)}</p>
                <button onClick={()=>{setRenaming(asset.id);setRenameVal(dn(asset));}} className="opacity-0 group-hover:opacity-100 text-gray-400 hover:text-gray-600 flex-shrink-0"><Edit2 size={11}/></button>
                <button onClick={()=>deleteAsset(asset.id)} className="opacity-0 group-hover:opacity-100 text-red-400 flex-shrink-0"><Trash2 size={11}/></button>
              </div>
          }
          <p className="text-xs text-gray-400">{asset.file_size_kb?`${Math.round(asset.file_size_kb)}KB`:''}</p>
        </div>
      </div>
    );
  }

  return (
    <Layout>
      {/* LIGHTBOX */}
      {lightbox && (() => {
        const imgAssets = assets.filter(a => a.file_type?.startsWith('image'));
        const idx = imgAssets.findIndex(a => a.id === lightbox.id);
        const hasPrev = idx > 0;
        const hasNext = idx < imgAssets.length - 1;
        return (
          <div className="fixed inset-0 bg-black/90 z-50 flex items-center justify-center p-4" onClick={()=>setLightbox(null)}>
            <div className="relative flex items-center gap-4 max-w-6xl w-full" onClick={e=>e.stopPropagation()}>
              {/* Prev arrow */}
              <button onClick={()=>hasPrev&&setLightbox(imgAssets[idx-1])}
                className={`flex-shrink-0 w-10 h-10 rounded-full flex items-center justify-center text-white text-xl transition-all ${hasPrev?'bg-white/20 hover:bg-white/40 cursor-pointer':'opacity-20 cursor-default'}`}>
                ‹
              </button>
              {/* Image */}
              <div className="flex-1 flex flex-col items-center">
                <button onClick={()=>setLightbox(null)} className="self-end mb-2 text-white text-sm flex items-center gap-2 hover:text-gray-300">
                  <X size={18}/> Cerrar (Esc)
                </button>
                <img src={`/assets/${lightbox.file_path.replace(/^assets\//,'')}`}
                  alt={dn(lightbox)} className="max-w-full max-h-[80vh] object-contain rounded-xl shadow-2xl"/>
                <div className="mt-3 flex items-center justify-between w-full max-w-2xl">
                  <div>
                    <p className="text-white text-sm font-medium">{dn(lightbox)}</p>
                    {imgAssets.length > 1 && <p className="text-gray-400 text-xs mt-0.5">{idx+1} de {imgAssets.length} · usa ← → para navegar</p>}
                  </div>
                  <a href={`/assets/${lightbox.file_path.replace(/^assets\//,'')}`} target="_blank" rel="noopener noreferrer"
                    className="text-green-400 text-xs hover:underline">Abrir en nueva pestaña ↗</a>
                </div>
              </div>
              {/* Next arrow */}
              <button onClick={()=>hasNext&&setLightbox(imgAssets[idx+1])}
                className={`flex-shrink-0 w-10 h-10 rounded-full flex items-center justify-center text-white text-xl transition-all ${hasNext?'bg-white/20 hover:bg-white/40 cursor-pointer':'opacity-20 cursor-default'}`}>
                ›
              </button>
            </div>
          </div>
        );
      })()}

      <div className="max-w-5xl mx-auto p-5">
        {/* ── HEADER ── */}
        <div className="bg-white rounded-2xl border shadow-sm overflow-hidden mb-5">
          <div className="h-1.5 w-full" style={{background:'linear-gradient(90deg,#2d8a45,#1a5c2a)'}}/>
          <div className="p-5">
            <div className="flex items-start justify-between gap-4">
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-2 flex-wrap">
                  <span className="text-xs bg-blue-100 text-blue-700 px-2.5 py-1 rounded-full font-semibold">{campaign.campaign_type}</span>
                  <div className="relative" onClick={e=>e.stopPropagation()}>
                    <button onClick={()=>setStatusOpen(!statusOpen)}
                      className={`flex items-center gap-1.5 text-xs px-2.5 py-1 rounded-full font-semibold ${STATUS_COLORS[campaign.status]||'bg-gray-100 text-gray-600'}`}>
                      {campaign.status} <ChevronDown size={12}/>
                    </button>
                    {statusOpen && (
                      <div className="absolute top-full left-0 mt-1 bg-white border rounded-xl shadow-xl z-20 py-1 min-w-44">
                        {STATUSES.map(s => (
                          <button key={s} onClick={()=>changeStatus(s)}
                            className={`w-full text-left px-3 py-2 text-sm hover:bg-green-50 flex items-center gap-2 ${campaign.status===s?'font-bold':''}`}>
                            {campaign.status===s&&<Check size={13} className="text-green-600"/>}
                            <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${STATUS_COLORS[s]}`}>{s}</span>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
                <h1 className="text-2xl font-bold text-gray-900 mb-1">{campaign.name}</h1>
                {campaign.description && <p className="text-gray-500 text-sm mb-2">{campaign.description}</p>}
                <div className="flex items-center gap-4 text-sm text-gray-500 flex-wrap">
                  {campaign.start_date && <span>📅 {campaign.start_date} → {campaign.end_date||'?'}</span>}
                  <div className="flex gap-1.5 flex-wrap">
                    {(campaign.zones||[]).map(z=><span key={z} className="bg-green-100 text-green-700 text-xs px-2 py-0.5 rounded-full font-medium">{z}</span>)}
                  </div>
                  {(campaign.channels||[]).map(ch=><span key={ch} className="text-xs bg-gray-100 text-gray-600 px-2 py-0.5 rounded-full">{ch==='facebook'?'📘':ch==='instagram'?'📷':'💬'} {ch}</span>)}
                </div>
                {campaign.start_date && campaign.end_date && (() => {
                  const p = Math.max(0,Math.min(100,Math.round((new Date()-new Date(campaign.start_date+'T00:00:00'))/(new Date(campaign.end_date+'T00:00:00')-new Date(campaign.start_date+'T00:00:00'))*100)));
                  return (<div className="mt-3"><div className="flex justify-between text-xs text-gray-400 mb-1"><span>{campaign.start_date}</span><span className="font-medium text-gray-600">{p}%</span><span>{campaign.end_date}</span></div><div className="h-1.5 bg-gray-200 rounded-full"><div className="h-full bg-green-500 rounded-full" style={{width:`${p}%`}}/></div></div>);
                })()}
              </div>
              <div className="flex gap-2 flex-shrink-0">
                <button onClick={()=>router.push(`/campaigns/${id}/edit`)} className="p-2 hover:bg-green-50 rounded-lg text-green-600 border border-green-200"><Edit2 size={15}/></button>
                <button onClick={()=>{const yr=prompt('Duplicar para el año:',String(new Date().getFullYear()+1));if(yr)api.post(`/campaigns/${id}/duplicate`,{year:parseInt(yr)}).then(r=>router.push(`/campaigns/${r.data.id}`));}} className="p-2 hover:bg-blue-50 rounded-lg text-blue-500 border border-blue-200"><Copy size={15}/></button>
                <button onClick={deleteCampaign} className="p-2 hover:bg-red-50 rounded-lg text-red-400 border border-red-200"><Trash2 size={15}/></button>
              </div>
            </div>
          </div>
        </div>

        {/* ── TABS ── */}
        <div className="flex gap-1 mb-4 bg-white rounded-xl border p-1 shadow-sm">
          {[
            ['materials', `📁 Materiales (${assets.length})`],
            ['checklist', `✅ Checklist (${done}/${checklist.length})`],
            ['designs',   `🎨 Diseños (${designs.length})`],
          ].map(([key,label]) => (
            <button key={key} onClick={()=>setTab(key)}
              className={`flex-1 py-2 px-3 rounded-lg text-sm font-semibold transition-colors ${tab===key?'text-white shadow':'text-gray-500 hover:text-gray-700'}`}
              style={tab===key?{background:'linear-gradient(135deg,#2d8a45,#1a5c2a)'}:{}}>
              {label}
            </button>
          ))}
        </div>

        {/* ── MATERIALS ── */}
        {tab==='materials' && (
          <div className="space-y-5">
            <div className="bg-white border rounded-2xl shadow-sm p-4">
              <div className="flex items-center gap-3 mb-3">
                <span className="text-sm font-bold text-gray-700">Subir como:</span>
                <div className="flex gap-2">
                  {[['referencia','📌 Referencia'],['disenio','🎨 Diseño Final']].map(([val,label])=>(
                    <button key={val} onClick={()=>setUploadCategory(val)}
                      className={`px-3 py-1.5 rounded-lg text-sm font-semibold border-2 transition-colors ${uploadCategory===val?val==='referencia'?'border-blue-500 bg-blue-50 text-blue-700':'border-purple-500 bg-purple-50 text-purple-700':'border-gray-200 text-gray-500'}`}>
                      {label}
                    </button>
                  ))}
                </div>
                {assets.length>0 && <button onClick={downloadAll} className="ml-auto flex items-center gap-1.5 text-sm font-semibold text-white px-3 py-1.5 rounded-lg" style={{background:'linear-gradient(135deg,#2d8a45,#1a5c2a)'}}><Download size={13}/>Descargar todos</button>}
              </div>
              <div onDragOver={e=>e.preventDefault()} onDrop={e=>{e.preventDefault();handleUpload(Array.from(e.dataTransfer.files));}}
                onClick={()=>document.getElementById('assetInput').click()}
                className={`border-2 border-dashed rounded-xl p-6 text-center cursor-pointer transition-colors ${uploadCategory==='referencia'?'border-blue-200 hover:border-blue-400 hover:bg-blue-50':'border-purple-200 hover:border-purple-400 hover:bg-purple-50'}`}>
                <Upload size={24} className={`mx-auto mb-2 ${uploadCategory==='referencia'?'text-blue-400':'text-purple-400'}`}/>
                <p className="font-semibold text-gray-600 text-sm">Arrastra o haz click · {uploadCategory==='referencia'?'📌 Referencia':'🎨 Diseño Final'}</p>
                <input id="assetInput" type="file" multiple className="hidden" onChange={e=>handleUpload(Array.from(e.target.files))}/>
              </div>
              {uploading && <p className="text-center text-green-600 animate-pulse text-sm mt-2">Subiendo...</p>}
            </div>
            {/* References */}
            <div>
              <div className="flex items-center gap-2 mb-2">
                <span className="text-sm font-bold text-blue-700">📌 Referencias <span className="bg-blue-100 text-blue-700 text-xs px-1.5 py-0.5 rounded-full">{refs.length}</span></span>
                <span className="text-xs text-gray-400">Inspiración y brief para el diseñador</span>
              </div>
              {refs.length===0?<div className="text-center py-5 text-gray-300 border-2 border-dashed border-gray-100 rounded-xl text-sm">Sin referencias</div>
              :<div className="grid grid-cols-4 gap-3">{refs.map(a=><AssetThumb key={a.id} asset={a} category="referencia"/>)}</div>}
            </div>
            {/* Final designs */}
            <div>
              <div className="flex items-center gap-2 mb-2">
                <span className="text-sm font-bold text-purple-700">🎨 Diseños Finales <span className="bg-purple-100 text-purple-700 text-xs px-1.5 py-0.5 rounded-full">{finalDesigns.length}</span></span>
                <span className="text-xs text-gray-400">Artes aprobados listos para publicar</span>
              </div>
              {finalDesigns.length===0?<div className="text-center py-5 text-gray-300 border-2 border-dashed border-gray-100 rounded-xl text-sm">Sin diseños finales</div>
              :<div className="grid grid-cols-4 gap-3">{finalDesigns.map(a=><AssetThumb key={a.id} asset={a} category="disenio"/>)}</div>}
            </div>
          </div>
        )}

        {/* ── CHECKLIST ── */}
        {tab==='checklist' && (
          <div className="space-y-4">
            <div className="bg-white rounded-xl border p-4 shadow-sm">
              <div className="flex items-center justify-between mb-2">
                <h3 className="font-bold text-gray-800">Progreso</h3>
                <span className="text-2xl font-bold text-green-600">{pct}%</span>
              </div>
              <div className="h-3 bg-gray-200 rounded-full overflow-hidden">
                <div className="h-full rounded-full transition-all" style={{width:`${pct}%`,background:'linear-gradient(90deg,#2d8a45,#1a5c2a)'}}/>
              </div>
              <p className="text-xs text-gray-500 mt-1">{done} de {checklist.length} completadas</p>
            </div>
            <div className="space-y-2">
              {checklist.map(task => (
                <div key={task.id} className={`flex items-center gap-3 bg-white border rounded-xl p-3 shadow-sm ${task.is_done?'opacity-60':''}`}>
                  <button onClick={()=>toggleTask(task.id,task.is_done)}
                    className={`w-6 h-6 rounded-full border-2 flex items-center justify-center flex-shrink-0 transition-colors ${task.is_done?'border-green-500 bg-green-500':'border-gray-300 hover:border-green-400'}`}>
                    {task.is_done&&<Check size={12} className="text-white"/>}
                  </button>
                  <div className="flex-1 min-w-0">
                    <p className={`text-sm ${task.is_done?'line-through text-gray-400':'text-gray-800'}`}>{task.task}</p>
                    {task.assignee_name && <p className="text-xs text-green-600 font-medium mt-0.5">👤 {task.assignee_name}</p>}
                  </div>
                  <button onClick={()=>deleteTask(task.id)} className="text-gray-300 hover:text-red-400 flex-shrink-0"><X size={14}/></button>
                </div>
              ))}
            </div>
            {/* Add task + @mention */}
            <div className="relative">
              <div className="flex gap-2">
                <div className="relative flex-1">
                  <input ref={taskInputRef} value={newTask} onChange={handleTaskInput}
                    onKeyDown={e=>{if(e.key==='Enter'&&!mentionOpen)addTask();if(e.key==='Escape')setMentionOpen(false);}}
                    placeholder="Nueva tarea... escribe @ para asignar"
                    className="w-full border border-gray-300 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-green-500"/>
                  {mentionOpen && filteredMentions.length > 0 && (
                    <div className="absolute bottom-full left-0 mb-1 bg-white border rounded-xl shadow-xl z-20 py-1 min-w-52">
                      <p className="text-xs text-gray-400 px-3 py-1.5 font-semibold">Asignar a:</p>
                      {filteredMentions.map(m => (
                        <button key={m.id} onClick={()=>insertMention(m)}
                          className="w-full text-left px-3 py-2 hover:bg-green-50 flex items-center gap-2 text-sm">
                          <div className="w-7 h-7 rounded-full bg-green-600 flex items-center justify-center text-white text-xs font-bold">{m.name[0]}</div>
                          <span className="font-medium flex-1">{m.name}</span>
                          <span className="text-xs text-gray-400">{m.role}</span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
                <button onClick={addTask} className="text-white px-5 py-2.5 rounded-xl text-sm font-semibold" style={{background:'linear-gradient(135deg,#2d8a45,#1a5c2a)'}}>Agregar</button>
              </div>
              <p className="text-xs text-gray-400 mt-1.5 ml-1">Tip: escribe <code className="bg-gray-100 px-1 rounded">@nombre</code> para asignar al equipo</p>
            </div>
          </div>
        )}

        {/* ── DISEÑOS / BRIEF ── */}
        {tab==='designs' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-bold text-gray-800">Brief de Diseños</h3>
                <p className="text-xs text-gray-400 mt-0.5">Cada diseño tiene sus productos, precio y guía para el diseñador. Al guardar se crea automáticamente una tarea.</p>
              </div>
              <button onClick={()=>{setShowDesignForm(true);setEditingDesign(null);setDesignForm(EMPTY_DESIGN);}}
                className="flex items-center gap-2 text-white px-4 py-2 rounded-xl text-sm font-semibold"
                style={{background:'linear-gradient(135deg,#2d8a45,#1a5c2a)'}}>
                <Plus size={14}/> Nuevo diseño
              </button>
            </div>

            {/* Design form */}
            {showDesignForm && (
              <div className="bg-green-50 border-2 border-green-300 rounded-2xl p-5 space-y-4">
                {editingDesign ? <h4 className="font-bold text-gray-800">✏️ Editar diseño</h4> : <h4 className="font-bold text-gray-800">📋 Nuevo diseño</h4>}
                <div className="grid grid-cols-2 gap-3">
                  <div className="col-span-2">
                    <label className="text-xs font-bold text-gray-600 mb-1 block">Nombre del diseño *</label>
                    <input value={designForm.name} onChange={e=>setDesignForm(f=>({...f,name:e.target.value}))}
                      className="w-full border rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-green-500"
                      placeholder="Ej: Combo TV 65 + Soporte"/>
                  </div>
                  <div className="col-span-2">
                    <label className="text-xs font-bold text-gray-600 mb-1 block">
                      📐 Formato(s) del diseño
                      {!editingDesign && designForm.formats.length > 1 && (
                        <span className="ml-2 text-green-600 font-normal">→ Se crearán {designForm.formats.length} diseños</span>
                      )}
                    </label>
                    <div className="grid grid-cols-3 gap-2">
                      {DESIGN_FORMATS.map(f=>{
                        const sel = designForm.formats.includes(f.key);
                        return (
                          <button key={f.key} onClick={()=>setDesignForm(d=>({
                            ...d, formats: sel ? d.formats.filter(x=>x!==f.key) : [...d.formats, f.key]
                          }))}
                          className={`p-2.5 rounded-xl border-2 text-left transition-all ${sel?'border-green-500 bg-green-50':'border-gray-200 hover:border-green-300'}`}>
                            {sel && <span className="text-green-600 text-xs font-bold">✓ </span>}
                            <span className={`text-xs font-bold ${sel?'text-green-700':'text-gray-700'}`}>{f.label}</span>
                            <p className="text-xs text-gray-400 font-mono">{f.size}</p>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                  <div>
                    <label className="text-xs font-bold text-gray-600 mb-1 block">Precio final</label>
                    <input type="number" value={designForm.total_price} onChange={e=>setDesignForm(f=>({...f,total_price:e.target.value}))}
                      className="w-full border rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-green-500" placeholder="$0.00"/>
                  </div>
                  <div>
                    <label className="text-xs font-bold text-gray-600 mb-1 block">Cuota / financiamiento</label>
                    <input value={designForm.cuota} onChange={e=>setDesignForm(f=>({...f,cuota:e.target.value}))}
                      className="w-full border rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-green-500" placeholder="Ej: 12×$25"/>
                  </div>
                  <div className="col-span-2">
                    <label className="text-xs font-bold text-gray-600 mb-1 block">Instrucciones para el diseñador</label>
                    <textarea value={designForm.designer_notes} onChange={e=>setDesignForm(f=>({...f,designer_notes:e.target.value}))} rows={2}
                      className="w-full border rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-green-500 resize-none"
                      placeholder="Ej: Mostrar precio en grande, usar colores azul y blanco, los regalos deben ser lo más visible..."/>
                  </div>
                  <div className="col-span-2">
                    <label className="text-xs font-bold text-gray-600 mb-1 block">Asignar a diseñador</label>
                    <select value={designForm.assigned_to_id} onChange={e=>setDesignForm(f=>({...f,assigned_to_id:e.target.value}))}
                      className="w-full border rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-green-500">
                      <option value="">Sin asignar</option>
                      {teamMembers.map(m=><option key={m.id} value={m.id}>{m.name} ({m.role})</option>)}
                    </select>
                  </div>
                </div>

                {/* Products for this design */}
                <div>
                  <label className="text-xs font-bold text-gray-600 mb-2 block">Productos en este diseño</label>
                  {designForm.products.length > 0 && (
                    <div className="space-y-2 mb-3">
                      {designForm.products.map((p, idx) => (
                        <div key={idx} className="bg-white border rounded-xl p-3 flex items-start gap-3">
                          <Package size={15} className="text-gray-400 flex-shrink-0 mt-1"/>
                          <div className="flex-1 min-w-0">
                            <p className="font-semibold text-sm text-gray-800 truncate">{p.product_name}</p>
                            <div className="flex items-center gap-2 mt-1.5 flex-wrap">
                              <div className="flex gap-1">
                                {ROLES.map(r=><button key={r} onClick={()=>updateDesignProduct(idx,'rol',r)}
                                  className={`text-xs px-2 py-0.5 rounded-full font-semibold border transition-colors ${p.rol===r?ROL_COLORS[r]+' border-transparent':'border-gray-200 text-gray-400'}`}>{r}</button>)}
                              </div>
                              <input type="number" value={p.quantity} min={1} onChange={e=>updateDesignProduct(idx,'quantity',e.target.value)}
                                className="w-14 border rounded px-2 py-0.5 text-xs focus:outline-none focus:ring-1 focus:ring-green-400" title="Cantidad"/>
                              <input value={p.notes} onChange={e=>updateDesignProduct(idx,'notes',e.target.value)}
                                placeholder="Nota..." className="flex-1 border rounded px-2 py-0.5 text-xs focus:outline-none focus:ring-1 focus:ring-green-400"/>
                            </div>
                          </div>
                          <button onClick={()=>removeDesignProduct(idx)} className="text-red-400 hover:text-red-600 flex-shrink-0"><X size={14}/></button>
                        </div>
                      ))}
                    </div>
                  )}
                  {/* Product search for design */}
                  <div className="relative">
                    <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"/>
                    <input value={designProductSearch} onChange={e=>searchProductsForDesign(e.target.value)}
                      className="w-full pl-9 pr-4 py-2.5 border rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-green-400"
                      placeholder="Buscar producto para agregar..."/>
                  </div>
                  {searchResults.length > 0 && (
                    <div className="border rounded-xl mt-1 bg-white shadow-sm divide-y max-h-48 overflow-y-auto">
                      {searchResults.map(p=>(
                        <button key={p.id} onClick={()=>addProductToDesignForm(p)}
                          className="w-full text-left px-3 py-2.5 hover:bg-green-50 flex items-start gap-2 text-sm border-b border-gray-50">
                          <Plus size={14} className="text-green-500 flex-shrink-0 mt-1"/>
                          <div className="flex-1 min-w-0">
                            <p className="font-medium text-gray-800 truncate">{p.name}</p>
                            <div className="flex items-center gap-2 mt-0.5 flex-wrap">
                              {p.category && <span className="text-xs text-gray-400">{p.category}</span>}
                              {p.price && <span className="text-xs text-green-700 font-bold">Base: ${p.price}</span>}
                              {p.convention_prices && Object.entries(p.convention_prices).slice(0,2).map(([k,v])=>(
                                <span key={k} className="text-xs bg-blue-50 text-blue-600 px-1.5 py-0.5 rounded">{k.split(' ')[0]}: ${v}</span>
                              ))}
                            </div>
                          </div>
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                <div className="flex gap-2 pt-1">
                  <button onClick={saveDesign} disabled={!designForm.name.trim()}
                    className="text-white px-6 py-2.5 rounded-lg text-sm font-semibold disabled:opacity-40"
                    style={{background:'linear-gradient(135deg,#2d8a45,#1a5c2a)'}}>
                    {editingDesign ? '💾 Guardar cambios' : designForm.formats.length > 1 ? `✅ Crear ${designForm.formats.length} diseños` : '✅ Guardar diseño'}
                    {!editingDesign && designForm.assigned_to_id && <span className="ml-1 opacity-80">+ tarea</span>}
                  </button>
                  <button onClick={()=>{setShowDesignForm(false);setEditingDesign(null);setDesignForm(EMPTY_DESIGN);setDesignProductSearch('');setSearchResults([]);}}
                    className="px-5 py-2.5 border border-gray-300 rounded-lg text-sm text-gray-600 hover:bg-gray-50">
                    Cancelar
                  </button>
                </div>
              </div>
            )}

            {/* Designs list */}
            {designs.length === 0 && !showDesignForm && (
              <div className="text-center py-12 text-gray-400">
                <p className="text-5xl mb-3">🎨</p>
                <p className="font-semibold mb-1">Sin diseños creados</p>
                <p className="text-sm">Crea un brief de diseño con productos y guías para el diseñador</p>
              </div>
            )}

            {designs.map(design => (
              <div key={design.id} className="bg-white border rounded-2xl shadow-sm overflow-hidden">
                <div className="px-5 py-4 flex items-start justify-between gap-3">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 flex-wrap mb-2">
                      <p className="font-bold text-gray-900">{design.name}</p>
                      {design.format && (() => { const f = DESIGN_FORMATS.find(x=>x.key===design.format); return f ? <span className="text-xs bg-gray-100 text-gray-600 px-2 py-0.5 rounded-full font-mono">{f.size} · {f.label}</span> : null; })()}
                      {design.status && <span className={`text-xs px-2 py-0.5 rounded-full font-semibold ${design.status==='completada'?'bg-green-100 text-green-700':design.status==='en_proceso'?'bg-blue-100 text-blue-700':'bg-gray-100 text-gray-600'}`}>{design.status}</span>}
                      {design.assignee_name && <span className="text-xs bg-purple-100 text-purple-700 px-2 py-0.5 rounded-full font-semibold">👤 {design.assignee_name}</span>}
                    </div>
                    <div className="flex items-center gap-4 flex-wrap text-sm">
                      {design.total_price && <span className="font-bold text-green-700">${Number(design.total_price).toFixed(2)}</span>}
                      {design.cuota && <span className="text-blue-700 font-semibold bg-blue-50 px-2 py-0.5 rounded">Cuota: {design.cuota}</span>}
                    </div>
                    {design.designer_notes && (
                      <div className="mt-2 bg-yellow-50 border border-yellow-200 rounded-lg px-3 py-2">
                        <p className="text-xs text-yellow-800"><span className="font-bold">📝 Para el diseñador: </span>{design.designer_notes}</p>
                      </div>
                    )}
                    {design.products && design.products.length > 0 && (
                      <div className="mt-3 flex flex-wrap gap-2">
                        {design.products.map((p,i) => (
                          <div key={i} className={`flex items-center gap-1.5 text-xs px-2.5 py-1 rounded-full font-medium ${ROL_COLORS[p.rol]||'bg-gray-100 text-gray-600'}`}>
                            <Package size={11}/>
                            <span>{p.quantity > 1 ? `${p.quantity}× ` : ''}{p.product_name}</span>
                            <span className="opacity-60">({p.rol})</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                  <div className="flex gap-1 flex-shrink-0">
                    <button onClick={()=>startEditDesign(design)} title="Editar" className="p-1.5 hover:bg-blue-50 rounded-lg text-blue-500"><Edit2 size={14}/></button>
                    <button onClick={()=>duplicateDesign(design)} title="Duplicar" className="p-1.5 hover:bg-green-50 rounded-lg text-green-500"><Copy size={14}/></button>
                    <button onClick={()=>deleteDesign(design.id,design.name)} title="Eliminar" className="p-1.5 hover:bg-red-50 rounded-lg text-red-400"><Trash2 size={14}/></button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </Layout>
  );
}

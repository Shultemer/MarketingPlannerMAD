import { useState, useEffect } from 'react';
import Layout from '../components/Layout';
import api from '../lib/api';
import { Download, Search, Eye, X } from 'lucide-react';
import toast from 'react-hot-toast';

export default function Materials() {
  const [campaigns, setCampaigns] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [year, setYear] = useState(new Date().getFullYear());
  const [selectedCampaign, setSelectedCampaign] = useState(null);
  const [lightbox, setLightbox] = useState(null);
  const [lightboxList, setLightboxList] = useState([]);

  useEffect(() => { setSelectedCampaign(null); load(); }, [year]);

  useEffect(() => {
    if (!lightbox) return;
    const h = e => {
      if (e.key === 'Escape') setLightbox(null);
      if (e.key === 'ArrowRight') {
        const idx = lightboxList.findIndex(a => a.id === lightbox.id);
        if (idx < lightboxList.length - 1) setLightbox(lightboxList[idx + 1]);
      }
      if (e.key === 'ArrowLeft') {
        const idx = lightboxList.findIndex(a => a.id === lightbox.id);
        if (idx > 0) setLightbox(lightboxList[idx - 1]);
      }
    };
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, [lightbox, lightboxList]);

  async function load() {
    setLoading(true);
    try {
      const { data } = await api.get(`/campaigns?year=${year}`);
      const withAssets = await Promise.all(data.map(async c => {
        try { const { data: assets } = await api.get(`/campaigns/${c.id}/assets`); return { ...c, assets }; }
        catch { return { ...c, assets: [] }; }
      }));
      const withFiles = withAssets.filter(c => c.assets.length > 0);
      setCampaigns(withFiles);
      if (withFiles.length > 0 && !selectedCampaign) setSelectedCampaign(withFiles[0].id);
    } finally { setLoading(false); }
  }

  async function downloadAsset(assetId, filename) {
    const token = localStorage.getItem('token');
    const resp = await fetch(`/api/v1/assets/${assetId}/file`, { headers: { Authorization: `Bearer ${token}` }});
    const blob = await resp.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a'); a.href = url; a.download = filename; a.click(); URL.revokeObjectURL(url);
    toast.success(`Descargando: ${filename}`);
  }

  async function downloadGroup(assets, label) {
    toast(`Descargando ${assets.length} ${label}...`);
    for (const a of assets) await downloadAsset(a.id, a.display_name || a.filename);
  }

  function openLightbox(asset, imageList) {
    setLightboxList(imageList);
    setLightbox(asset);
  }

  const fileIcon = t => t?.startsWith('image') ? '🖼️' : t?.includes('pdf') ? '📄' : t?.includes('video') ? '🎬' : '📁';
  const dn = a => a.display_name || a.filename;
  const filtered = campaigns.filter(c => !search ||
    c.name.toLowerCase().includes(search.toLowerCase()) ||
    c.assets.some(a => dn(a).toLowerCase().includes(search.toLowerCase()))
  );
  const totalAssets = campaigns.reduce((n, c) => n + c.assets.length, 0);

  function AssetThumb({ asset, imageList }) {
    const [imgErr, setImgErr] = useState(false);
    const isImg = asset.file_type?.startsWith('image');
    return (
      <div className="bg-white border rounded-xl overflow-hidden group hover:shadow-lg transition-all">
        <div className="h-28 bg-gray-100 flex items-center justify-center relative overflow-hidden cursor-pointer"
          onClick={() => isImg && !imgErr && openLightbox(asset, imageList.filter(a => a.file_type?.startsWith('image')))}>
          {isImg && !imgErr
            ? <img src={`/assets/${asset.file_path?.replace(/^assets\//,'')}`} alt={dn(asset)} className="w-full h-full object-cover"
                onError={() => setImgErr(true)}/>
            : <span className="text-4xl">{fileIcon(asset.file_type)}</span>
          }
          <div className="absolute inset-0 bg-black/0 group-hover:bg-black/25 transition-colors flex items-center justify-center gap-2 opacity-0 group-hover:opacity-100">
            {isImg && !imgErr && (
              <button onClick={e=>{e.stopPropagation();openLightbox(asset, imageList.filter(a=>a.file_type?.startsWith('image')));}}
                className="bg-white text-gray-800 text-xs font-bold px-2 py-1.5 rounded-lg shadow flex items-center gap-1">
                <Eye size={11}/>Ver
              </button>
            )}
            <button onClick={e=>{e.stopPropagation();downloadAsset(asset.id, dn(asset));}}
              className="bg-white text-green-700 text-xs font-bold px-2 py-1.5 rounded-lg shadow flex items-center gap-1">
              <Download size={11}/>DL
            </button>
          </div>
        </div>
        <div className="p-2">
          <p className="text-xs font-medium text-gray-700 truncate">{dn(asset)}</p>
          <p className="text-xs text-gray-400">{asset.file_size_kb ? `${Math.round(asset.file_size_kb)}KB` : ''}</p>
        </div>
      </div>
    );
  }

  function CampaignSection({ campaign }) {
    const refs = campaign.assets.filter(a => (a.asset_category || 'referencia') === 'referencia');
    const designs = campaign.assets.filter(a => a.asset_category === 'disenio');
    return (
      <div>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-bold text-gray-900">{campaign.name}</h2>
          {campaign.assets.length > 1 && (
            <button onClick={() => downloadGroup(campaign.assets, 'archivos')}
              className="flex items-center gap-1.5 text-white text-xs font-semibold px-3 py-1.5 rounded-lg"
              style={{background:'linear-gradient(135deg,#2d8a45,#1a5c2a)'}}>
              <Download size={12}/> Descargar todos ({campaign.assets.length})
            </button>
          )}
        </div>

        {/* Referencias */}
        {refs.length > 0 && (
          <div className="mb-5">
            <div className="flex items-center gap-2 mb-2">
              <span className="text-sm font-bold text-blue-700 flex items-center gap-1.5">
                📌 Referencias <span className="bg-blue-100 text-blue-700 text-xs px-1.5 py-0.5 rounded-full">{refs.length}</span>
              </span>
              {refs.length > 1 && (
                <button onClick={() => downloadGroup(refs, 'referencias')}
                  className="ml-auto text-xs text-blue-600 hover:underline font-medium flex items-center gap-1">
                  <Download size={11}/> Descargar ({refs.length})
                </button>
              )}
            </div>
            <div className="grid grid-cols-4 gap-3">
              {refs.map(a => <AssetThumb key={a.id} asset={a} imageList={refs}/>)}
            </div>
          </div>
        )}

        {/* Diseños Finales */}
        {designs.length > 0 && (
          <div className="mb-2">
            <div className="flex items-center gap-2 mb-2">
              <span className="text-sm font-bold text-purple-700 flex items-center gap-1.5">
                🎨 Diseños Finales <span className="bg-purple-100 text-purple-700 text-xs px-1.5 py-0.5 rounded-full">{designs.length}</span>
              </span>
              {designs.length > 1 && (
                <button onClick={() => downloadGroup(designs, 'diseños')}
                  className="ml-auto text-xs text-purple-600 hover:underline font-medium flex items-center gap-1">
                  <Download size={11}/> Descargar ({designs.length})
                </button>
              )}
            </div>
            <div className="grid grid-cols-4 gap-3">
              {designs.map(a => <AssetThumb key={a.id} asset={a} imageList={designs}/>)}
            </div>
          </div>
        )}

        {/* If all assets have no category (legacy) */}
        {refs.length === 0 && designs.length === 0 && campaign.assets.length > 0 && (
          <div className="grid grid-cols-4 gap-3">
            {campaign.assets.map(a => <AssetThumb key={a.id} asset={a} imageList={campaign.assets}/>)}
          </div>
        )}
      </div>
    );
  }

  return (
    <Layout>
      {/* LIGHTBOX */}
      {lightbox && (() => {
        const idx = lightboxList.findIndex(a => a.id === lightbox.id);
        const hasPrev = idx > 0;
        const hasNext = idx < lightboxList.length - 1;
        return (
          <div className="fixed inset-0 bg-black/90 z-50 flex items-center justify-center p-4" onClick={() => setLightbox(null)}>
            <div className="relative flex items-center gap-4 max-w-6xl w-full" onClick={e => e.stopPropagation()}>
              <button onClick={() => hasPrev && setLightbox(lightboxList[idx-1])}
                className={`flex-shrink-0 w-10 h-10 rounded-full flex items-center justify-center text-white text-2xl transition-all ${hasPrev?'bg-white/20 hover:bg-white/40':'opacity-20 cursor-default'}`}>
                ‹
              </button>
              <div className="flex-1 flex flex-col items-center">
                <button onClick={() => setLightbox(null)} className="self-end mb-2 text-white text-sm flex items-center gap-2 hover:text-gray-300">
                  <X size={18}/> Cerrar (Esc)
                </button>
                <img src={`/assets/${lightbox.file_path?.replace(/^assets\//,'')}`}
                  alt={dn(lightbox)} className="max-w-full max-h-[80vh] object-contain rounded-xl shadow-2xl"/>
                <div className="mt-3 flex items-center justify-between w-full max-w-2xl">
                  <div>
                    <p className="text-white text-sm font-medium">{dn(lightbox)}</p>
                    {lightboxList.length > 1 && <p className="text-gray-400 text-xs mt-0.5">{idx+1} de {lightboxList.length} · ← → para navegar</p>}
                  </div>
                  <a href={`/assets/${lightbox.file_path?.replace(/^assets\//,'')}`} target="_blank" rel="noopener noreferrer"
                    className="text-green-400 text-xs hover:underline">Abrir en nueva pestaña ↗</a>
                </div>
              </div>
              <button onClick={() => hasNext && setLightbox(lightboxList[idx+1])}
                className={`flex-shrink-0 w-10 h-10 rounded-full flex items-center justify-center text-white text-2xl transition-all ${hasNext?'bg-white/20 hover:bg-white/40':'opacity-20 cursor-default'}`}>
                ›
              </button>
            </div>
          </div>
        );
      })()}

      <div className="flex h-full overflow-hidden">
        {/* Sidebar */}
        <div className="w-64 bg-white border-r flex flex-col flex-shrink-0">
          <div className="p-3 border-b">
            <div className="relative">
              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"/>
              <input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Buscar campaña o archivo..."
                className="w-full pl-8 pr-3 py-2 border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-green-400"/>
            </div>
          </div>
          <div className="px-3 pt-2 pb-1">
            <select value={year} onChange={e=>setYear(Number(e.target.value))} className="w-full border rounded-lg px-3 py-1.5 text-sm focus:outline-none focus:ring-1 focus:ring-green-400">
              {[2024,2025,2026,2027].map(y=><option key={y}>{y}</option>)}
            </select>
          </div>
          <div className="flex-1 overflow-y-auto">
            {loading && <p className="text-xs text-gray-400 text-center py-8">Cargando...</p>}
            {filtered.map(c => {
              const refs = c.assets.filter(a => (a.asset_category||'referencia')==='referencia');
              const designs = c.assets.filter(a => a.asset_category==='disenio');
              return (
                <button key={c.id} onClick={() => setSelectedCampaign(c.id)}
                  className={`w-full text-left px-4 py-3 border-b border-gray-100 hover:bg-gray-50 transition-colors ${selectedCampaign===c.id?'bg-green-50 border-l-4 border-l-green-500':''}`}>
                  <p className={`font-semibold text-sm truncate ${selectedCampaign===c.id?'text-green-700':'text-gray-800'}`}>{c.name}</p>
                  <div className="flex items-center gap-2 mt-0.5">
                    {refs.length > 0 && <span className="text-xs text-blue-500">📌 {refs.length}</span>}
                    {designs.length > 0 && <span className="text-xs text-purple-500">🎨 {designs.length}</span>}
                    {refs.length === 0 && designs.length === 0 && <span className="text-xs text-gray-400">{c.assets.length} archivos</span>}
                  </div>
                </button>
              );
            })}
            {!loading && filtered.length === 0 && <p className="text-xs text-gray-400 text-center py-8">Sin materiales</p>}
          </div>
          <div className="p-3 border-t bg-gray-50 text-xs text-gray-500">
            <p><strong>{campaigns.length}</strong> campañas · <strong>{totalAssets}</strong> archivos</p>
          </div>
        </div>

        {/* Main */}
        <div className="flex-1 overflow-auto p-5">
          {!selectedCampaign && <div className="text-center py-16 text-gray-400"><p className="text-5xl mb-3">📁</p><p>Selecciona una campaña</p></div>}
          {campaigns.filter(c => c.id === selectedCampaign).map(campaign => (
            <CampaignSection key={campaign.id} campaign={campaign}/>
          ))}
        </div>
      </div>
    </Layout>
  );
}

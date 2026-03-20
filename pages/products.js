import { useState, useEffect, useRef } from 'react';
import Layout from '../components/Layout';
import api from '../lib/api';
import { Plus, Edit2, Trash2, Save, X, Upload, Package, Search, ChevronDown, ChevronRight } from 'lucide-react';
import toast from 'react-hot-toast';

export default function Products() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [categories, setCategories] = useState([]);
  const [editing, setEditing] = useState(null);
  const [showNew, setShowNew] = useState(false);
  const [form, setForm] = useState({ name:'', sku:'', category:'', description:'', price:'', convention_prices:{} });
  const [showImporter, setShowImporter] = useState(false);
  const [importing, setImporting] = useState(false);
  const [importResult, setImportResult] = useState(null);
  const [expandedProduct, setExpandedProduct] = useState(null);
  const fileRef = useRef();

  useEffect(() => {
    load();
    api.get('/products/categories').then(r => setCategories(r.data)).catch(() => {});
  }, []);

  async function load(cat) {
    setLoading(true);
    try {
      const q = cat !== undefined ? cat : categoryFilter;
      const url = q ? `/products?category=${encodeURIComponent(q)}` : '/products';
      const { data } = await api.get(url);
      setProducts(data);
    } finally { setLoading(false); }
  }

  async function save() {
    if (!form.name.trim()) return;
    try {
      const formData = { ...form, convention_prices: Object.keys(form.convention_prices).length > 0 ? JSON.stringify(form.convention_prices) : null };
      if (editing?.id) {
        const { data } = await api.put(`/products/${editing.id}`, formData);
        setProducts(p => p.map(x => x.id === editing.id ? data : x));
        toast.success('Producto actualizado');
      } else {
        const { data } = await api.post('/products', form);
        setProducts(p => [...p, data]);
        toast.success('Producto creado');
        // Refresh categories
        api.get('/products/categories').then(r => setCategories(r.data)).catch(() => {});
      }
      setEditing(null); setShowNew(false);
      setForm({ name:'', sku:'', category:'', description:'', price:'', convention_prices:{} });
    } catch { toast.error('Error al guardar'); }
  }

  async function deleteProduct(id, name) {
    if (!confirm(`¿Inhabilitar "${name}"?\n\nEl producto se desactivará pero toda la información de campañas que lo usen se mantendrá intacta.`)) return;
    await api.delete(`/products/${id}`);
    setProducts(p => p.filter(x => x.id !== id));
    toast.success('Producto desactivado');
  }

  function startEdit(p) {
    setEditing(p);
    setForm({ name:p.name, sku:p.sku||'', category:p.category||'', description:p.description||'', price:p.price||'', convention_prices: p.convention_prices || {} });
    setShowNew(false);
  }
  function cancelEdit() {
    setEditing(null); setShowNew(false);
    setForm({ name:'', sku:'', category:'', description:'', price:'', convention_prices:{} });
  }

  // ── IMPORTER ────────────────────────────────────────────────────────────────
  async function handleImportFile(file) {
    if (!file) return;
    const ext = file.name.split('.').pop().toLowerCase();
    if (!['xlsx','xls'].includes(ext)) {
      toast.error('Solo se aceptan archivos .xlsx o .xls');
      return;
    }
    setImporting(true);
    setImportResult(null);
    try {
      const fd = new FormData();
      fd.append('file', file);
      const token = localStorage.getItem('token');
      const resp = await fetch('/api/v1/products/import', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
        body: fd
      });
      const result = await resp.json();
      if (!resp.ok) throw new Error(result.error || 'Error en importación');
      setImportResult(result);
      toast.success(`${result.imported} productos importados`);
      load(); // Reload list
      api.get('/products/categories').then(r => setCategories(r.data)).catch(() => {});
    } catch(e) {
      toast.error(e.message || 'Error al importar');
    } finally {
      setImporting(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  }

  const inp = "w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-green-500 focus:outline-none";
  const filtered = products.filter(p =>
    !search ||
    p.name.toLowerCase().includes(search.toLowerCase()) ||
    p.sku?.toLowerCase().includes(search.toLowerCase()) ||
    p.category?.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <Layout>
      <div className="p-5 max-w-5xl mx-auto">
        {/* Header */}
        <div className="flex items-center justify-between mb-5">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Productos</h1>
            <p className="text-gray-500 text-sm">{products.length} productos · {categories.length} categorías</p>
          </div>
          <div className="flex gap-2">
            <button onClick={() => setShowImporter(!showImporter)}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold border-2 transition-colors ${showImporter ? 'border-blue-500 bg-blue-50 text-blue-700' : 'border-gray-200 text-gray-600 hover:border-blue-300'}`}>
              <Upload size={15}/> Importar Excel
            </button>
            <button onClick={() => { setShowNew(true); setEditing(null); setForm({ name:'', sku:'', category:'', description:'', price:'', convention_prices:{} }); }}
              className="flex items-center gap-2 text-white px-4 py-2.5 rounded-xl text-sm font-semibold"
              style={{ background: 'linear-gradient(135deg,#2d8a45,#1a5c2a)' }}>
              <Plus size={15}/> Nuevo
            </button>
          </div>
        </div>

        {/* ── IMPORTER ── */}
        {showImporter && (
          <div className="bg-blue-50 border-2 border-blue-200 rounded-2xl p-5 mb-5">
            <h3 className="font-bold text-gray-800 mb-1">Importar desde Excel</h3>
            <p className="text-sm text-gray-500 mb-4">
              Sube tu reporte de productos. El sistema detecta automáticamente las columnas:
              <strong> Descripción, Sku, Precio Base, Activo</strong> y los precios por convenio
              (FCME, ISSFA, Banco Solidario, etc.)
            </p>
            <div
              onDragOver={e => e.preventDefault()}
              onDrop={e => { e.preventDefault(); handleImportFile(e.dataTransfer.files[0]); }}
              onClick={() => fileRef.current?.click()}
              className="border-2 border-dashed border-blue-300 rounded-xl p-8 text-center cursor-pointer hover:border-blue-500 hover:bg-blue-100/50 transition-colors">
              <Upload size={28} className="mx-auto text-blue-400 mb-2"/>
              <p className="font-semibold text-gray-700">Arrastra tu Excel aquí o haz click</p>
              <p className="text-xs text-gray-400 mt-1">Formatos: .xlsx · .xls · Solo se importan productos con Activo = SI</p>
              <input ref={fileRef} type="file" accept=".xlsx,.xls" className="hidden"
                onChange={e => handleImportFile(e.target.files[0])}/>
            </div>
            {importing && (
              <div className="mt-4 text-center">
                <div className="inline-flex items-center gap-2 text-blue-600 font-medium">
                  <div className="w-4 h-4 border-2 border-blue-600 border-t-transparent rounded-full animate-spin"/>
                  Procesando productos...
                </div>
              </div>
            )}
            {importResult && (
              <div className="mt-4 bg-white rounded-xl border border-blue-200 p-4">
                <p className="font-bold text-gray-800 mb-2">Resultado de la importación</p>
                <div className="grid grid-cols-3 gap-3 text-center">
                  <div className="bg-green-50 rounded-lg p-3">
                    <p className="text-2xl font-bold text-green-600">{importResult.imported}</p>
                    <p className="text-xs text-gray-500">Nuevos</p>
                  </div>
                  <div className="bg-blue-50 rounded-lg p-3">
                    <p className="text-2xl font-bold text-blue-600">{importResult.updated}</p>
                    <p className="text-xs text-gray-500">Actualizados</p>
                  </div>
                  <div className="bg-gray-50 rounded-lg p-3">
                    <p className="text-2xl font-bold text-gray-600">{importResult.errors}</p>
                    <p className="text-xs text-gray-500">Errores</p>
                  </div>
                </div>
                {importResult.categories && (
                  <div className="mt-3">
                    <p className="text-xs font-semibold text-gray-500 mb-1.5">Categorías detectadas:</p>
                    <div className="flex flex-wrap gap-1.5">
                      {Object.entries(importResult.categories).map(([cat, n]) => (
                        <span key={cat} className="text-xs bg-green-100 text-green-700 px-2 py-0.5 rounded-full font-medium">{cat}: {n}</span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* Product form */}
        {(showNew || editing) && (
          <div className="bg-green-50 border border-green-200 rounded-2xl p-5 mb-5 space-y-4">
            <h3 className="font-bold text-gray-800">{editing ? 'Editar producto' : 'Nuevo producto'}</h3>
            <div className="grid grid-cols-2 gap-4">
              <div className="col-span-2">
                <label className="text-xs font-bold text-gray-700 mb-1 block">Nombre *</label>
                <input value={form.name} onChange={e => setForm(f => ({...f, name:e.target.value}))} className={inp} autoFocus/>
              </div>
              <div>
                <label className="text-xs font-bold text-gray-700 mb-1 block">SKU / Código</label>
                <input value={form.sku} onChange={e => setForm(f => ({...f, sku:e.target.value}))} className={inp} placeholder="Ej: TV-LG-55"/>
              </div>
              <div>
                <label className="text-xs font-bold text-gray-700 mb-1 block">Categoría</label>
                <select value={form.category} onChange={e => setForm(f => ({...f, category: e.target.value === '__nueva__' ? '' : e.target.value}))} className={inp}>
                  <option value="">Sin categoría</option>
                  {categories.map(c => <option key={c} value={c}>{c}</option>)}
                  <option value="__nueva__">+ Nueva categoría...</option>
                </select>
                {(!form.category || !categories.includes(form.category)) && form.category !== '__nueva__' && (
                  <input value={form.category} onChange={e => setForm(f => ({...f, category:e.target.value}))} className={inp+' mt-1'} placeholder="Escribe la categoría nueva"/>
                )}
              </div>
              <div>
                <label className="text-xs font-bold text-gray-700 mb-1 block">Precio base</label>
                <input type="number" value={form.price} onChange={e => setForm(f => ({...f, price:e.target.value}))} className={inp} placeholder="$0.00"/>
              </div>
              <div>
                <label className="text-xs font-bold text-gray-700 mb-1 block">Descripción</label>
                <input value={form.description} onChange={e => setForm(f => ({...f, description:e.target.value}))} className={inp} placeholder="Descripción breve"/>
              </div>
              <div className="col-span-2">
                <label className="text-xs font-bold text-gray-700 mb-2 block">💳 Precios por convenio <span className="font-normal text-gray-400">(opcional — deja vacío si no aplica)</span></label>
                <div className="grid grid-cols-2 gap-2">
                  {["FCME", "CREDITO DIRECTO BANCO SOLIDARIO", "UPHONE", "CREDITO DIRECTO PROJEX-BANCO ATLANTIDA", "EFECTIVO", "Tarjeta de Credito", "FCME PRENDARIO", "ISSFA", "ISSPOL", "ALFIN EFECTIVO", "ALFIN TARJETA DE CREDITO1"].map(conv => (
                    <div key={conv} className="flex items-center gap-1.5">
                      <label className="text-xs text-gray-500 w-28 truncate flex-shrink-0" title={conv}>{conv.split(' ')[0]}{conv.split(' ').length > 1 ? '…' : ''}</label>
                      <input
                        type="number"
                        value={form.convention_prices[conv] || ''}
                        onChange={e => {
                          const val = e.target.value;
                          setForm(f => ({
                            ...f,
                            convention_prices: val
                              ? { ...f.convention_prices, [conv]: parseFloat(val) }
                              : Object.fromEntries(Object.entries(f.convention_prices).filter(([k]) => k !== conv))
                          }));
                        }}
                        placeholder="$0.00"
                        className="flex-1 border border-gray-200 rounded-lg px-2 py-1.5 text-xs focus:outline-none focus:ring-1 focus:ring-green-400 min-w-0"
                      />
                    </div>
                  ))}
                </div>
              </div>
            </div>
            <div className="flex gap-2">
              <button onClick={save} disabled={!form.name.trim()}
                className="flex items-center gap-1.5 text-white px-5 py-2 rounded-lg text-sm font-semibold disabled:opacity-40"
                style={{ background:'linear-gradient(135deg,#2d8a45,#1a5c2a)' }}>
                <Save size={13}/>{editing ? 'Guardar cambios' : 'Crear producto'}
              </button>
              <button onClick={cancelEdit} className="px-5 py-2 border border-gray-300 rounded-lg text-sm text-gray-600 hover:bg-gray-50">Cancelar</button>
            </div>
          </div>
        )}

        {/* Filters */}
        <div className="flex gap-3 mb-4">
          <div className="relative flex-1">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"/>
            <input value={search} onChange={e => setSearch(e.target.value)}
              placeholder="Buscar por nombre, SKU o categoría..."
              className="w-full pl-9 pr-4 border-2 border-gray-200 rounded-xl py-2.5 text-sm focus:outline-none focus:border-green-400"/>
          </div>
          <select value={categoryFilter} onChange={e => { setCategoryFilter(e.target.value); load(e.target.value); }}
            className="border-2 border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:border-green-400 min-w-48">
            <option value="">Todas las categorías ({products.length})</option>
            {categories.map(c => {
              const n = products.filter(p => p.category === c).length;
              return <option key={c} value={c}>{c} ({n})</option>;
            })}
          </select>
        </div>

        {loading ? <div className="text-center py-16 text-gray-400">Cargando...</div>
        : filtered.length === 0 ? (
          <div className="text-center py-16">
            <Package size={48} className="mx-auto text-gray-300 mb-3"/>
            <p className="text-gray-500 text-lg">{search || categoryFilter ? 'Sin resultados' : 'No hay productos'}</p>
            {!search && !categoryFilter && (
              <button onClick={() => setShowImporter(true)}
                className="mt-3 text-white px-5 py-2 rounded-lg text-sm font-semibold"
                style={{ background:'linear-gradient(135deg,#2d8a45,#1a5c2a)' }}>
                Importar desde Excel
              </button>
            )}
          </div>
        ) : (
          <div className="bg-white rounded-2xl border overflow-hidden shadow-sm">
            <table className="w-full">
              <thead>
                <tr className="bg-gray-50 border-b text-xs font-bold text-gray-500 uppercase tracking-wide">
                  <th className="px-4 py-3 text-left">Producto</th>
                  <th className="px-4 py-3 text-left">SKU</th>
                  <th className="px-4 py-3 text-left">Categoría</th>
                  <th className="px-4 py-3 text-right">Precio / Convenios</th>
                  <th className="px-4 py-3 text-center">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {filtered.map(p => (
                  <tr key={p.id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-4 py-3">
                      <p className="font-semibold text-sm text-gray-800">{p.name}</p>
                      {p.description && <p className="text-xs text-gray-400 truncate max-w-xs">{p.description}</p>}
                    </td>
                    <td className="px-4 py-3">
                      <code className="text-xs bg-gray-100 px-2 py-0.5 rounded text-gray-600">{p.sku || '—'}</code>
                    </td>
                    <td className="px-4 py-3">
                      {p.category
                        ? <span className="text-xs bg-green-100 text-green-700 px-2 py-0.5 rounded-full font-medium">{p.category}</span>
                        : <span className="text-gray-300 text-xs">—</span>}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <p className="text-sm font-semibold text-gray-700">{p.price ? `$${Number(p.price).toFixed(2)}` : '—'}</p>
                      {p.convention_prices && Object.keys(p.convention_prices).length > 0 && (
                        <div>
                          <button onClick={() => setExpandedProduct(expandedProduct === p.id ? null : p.id)}
                            className="text-xs text-blue-500 hover:underline flex items-center gap-0.5 ml-auto mt-0.5">
                            {expandedProduct === p.id ? <ChevronDown size={11}/> : <ChevronRight size={11}/>}
                            {Object.keys(p.convention_prices).length} convenios
                          </button>
                          {expandedProduct === p.id && (
                            <div className="mt-1.5 space-y-0.5">
                              {Object.entries(p.convention_prices).map(([k,v]) => (
                                <div key={k} className="flex items-center justify-between gap-2 text-xs">
                                  <span className="text-gray-500 truncate max-w-28" title={k}>{k}</span>
                                  <span className="font-semibold text-green-700">${Number(v).toFixed(2)}</span>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-center gap-2">
                        <button onClick={() => startEdit(p)} className="p-1.5 hover:bg-blue-50 rounded-lg text-blue-500"><Edit2 size={14}/></button>
                        <button onClick={() => deleteProduct(p.id, p.name)} className="p-1.5 hover:bg-red-50 rounded-lg text-red-400"><Trash2 size={14}/></button>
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

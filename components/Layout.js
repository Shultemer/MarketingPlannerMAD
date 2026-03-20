import { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/router';
import Link from 'next/link';
import api from '../lib/api';
import Logo from './Logo';
import { useUser, ROLE_PERMISSIONS, getPermissions } from '../lib/UserContext';
import { Calendar, Layers, FolderOpen, CheckSquare, Settings, LogOut, Search, X, Bell, Package, ChevronDown, User, ClipboardList } from 'lucide-react';

const ALL_NAV = [
  { href:'/',           icon:Calendar,       label:'Calendario'    },
  { href:'/campaigns',  icon:Layers,         label:'Campañas'      },
  { href:'/materials',  icon:FolderOpen,     label:'Materiales'    },
  { href:'/checklists', icon:CheckSquare,    label:'Checklists'    },
  { href:'/products',   icon:Package,        label:'Productos'     },
  { href:'/tasks',      icon:ClipboardList,  label:'Tareas'        },
  { href:'/settings',   icon:Settings,       label:'Configuración' },
];

const ROLE_COLORS = {
  admin:'bg-red-500', 'diseñador':'bg-purple-500',
  planificador:'bg-yellow-500', editor:'bg-blue-500',
};
const ROLE_BADGE = {
  admin:'bg-red-100 text-red-700', 'diseñador':'bg-purple-100 text-purple-700',
  planificador:'bg-yellow-100 text-yellow-700', editor:'bg-blue-100 text-blue-700',
};

export default function Layout({ children }) {
  const router = useRouter();
  const { activeUser, switchUser, teamMembers, permissions, reloadTeam, loaded } = useUser();
  const [searchOpen, setSearchOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [results, setResults] = useState(null);
  const [alertCount, setAlertCount] = useState(0);
  const inputRef = useRef();
  const userMenuRef = useRef();

  useEffect(() => {
    const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
    if (!token) { router.push('/login'); return; }
    // Sync campaign statuses on every app load (replaces the hourly cron)
    api.post('/config?action=sync-statuses').catch(() => {});
  }, []);

  useEffect(() => {
    const h = (e) => {
      if ((e.ctrlKey||e.metaKey)&&e.key==='k') { e.preventDefault(); openSearch(); }
      if (e.key==='Escape') { closeSearch(); setUserMenuOpen(false); }
    };
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, []);

  useEffect(() => {
    const h = (e) => { if (userMenuRef.current && !userMenuRef.current.contains(e.target)) setUserMenuOpen(false); };
    document.addEventListener('mousedown', h);
    return () => document.removeEventListener('mousedown', h);
  }, []);

  useEffect(() => {
    api.get('/calendar?action=suggestions&days=30').then(r => setAlertCount(r.data.filter(s=>!s.campaign_exists).length)).catch(()=>{});
  }, []);

  useEffect(() => {
    if (!query.trim()||query.length<2) { setResults(null); return; }
    const t = setTimeout(() => api.get(`/search?q=${encodeURIComponent(query)}`).then(r=>setResults(r.data)).catch(()=>{}), 300);
    return () => clearTimeout(t);
  }, [query]);

  function openSearch() { setSearchOpen(true); setTimeout(()=>inputRef.current?.focus(), 50); }
  function closeSearch() { setSearchOpen(false); setQuery(''); setResults(null); }
  function logout() {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    localStorage.removeItem('activeUserId');
    router.push('/login');
  }

  const visibleNav = ALL_NAV.filter(item => permissions.navItems.includes(item.href));

  // Read logged-in user from localStorage for display name
  const loggedUser = typeof window !== 'undefined'
    ? (() => { try { return JSON.parse(localStorage.getItem('user') || 'null'); } catch { return null; } })()
    : null;

  const displayUser = activeUser || loggedUser || { name: 'Admin', role: 'admin' };
  const displayPerms = getPermissions(displayUser.role);
  const roleColor = ROLE_COLORS[displayUser.role] || 'bg-gray-800';
  const roleBadge = displayPerms.badge || ROLE_BADGE[displayUser.role] || 'bg-gray-100 text-gray-600';
  const roleLabel = displayPerms.label || displayUser.role;

  return (
    <div className="flex h-screen overflow-hidden bg-gray-50">

      {/* SIDEBAR */}
      <aside className="w-56 flex flex-col flex-shrink-0" style={{background:'linear-gradient(180deg,#1a5c2a 0%,#0f3d1a 100%)'}}>
        <div className="p-4 border-b border-green-800/50">
          <div className="flex items-center gap-2.5">
            <Logo size={36}/>
            <div>
              <p className="text-white font-bold text-sm leading-tight">Marketing Planner</p>
              <p className="text-green-300 font-bold text-xs">AniscaTech</p>
            </div>
          </div>
        </div>

        <div className="mx-3 mt-3 mb-1 bg-green-800/40 rounded-xl px-3 py-2.5">
          <div className="flex items-center gap-2.5">
            <div className={`w-7 h-7 rounded-full ${roleColor} flex items-center justify-center text-white text-xs font-bold flex-shrink-0`}>
              {(displayUser.name||'A')[0].toUpperCase()}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-white text-xs font-bold truncate">{displayUser.name}</p>
              <p className="text-green-300 text-xs truncate">{roleLabel}</p>
            </div>
          </div>
        </div>

        <nav className="flex-1 p-3 space-y-0.5 overflow-y-auto">
          {visibleNav.map(({href, icon:Icon, label}) => {
            const active = router.pathname === href || (href !== '/' && router.pathname.startsWith(href));
            return (
              <Link key={href} href={href}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all ${active ? 'bg-green-600/70 text-white shadow-sm' : 'text-green-100 hover:bg-green-800/60 hover:text-white'}`}>
                <Icon size={16} className="flex-shrink-0"/>{label}
              </Link>
            );
          })}
        </nav>

        <div className="p-3 border-t border-green-800/50">
          <button onClick={logout} className="flex items-center gap-2 text-green-300 hover:text-white text-sm px-3 py-2 w-full rounded-lg hover:bg-green-800/60 transition-colors">
            <LogOut size={15}/> Cerrar sesión
          </button>
        </div>
      </aside>

      {/* MAIN */}
      <div className="flex-1 flex flex-col overflow-hidden">

        {/* TOPBAR */}
        <header className="bg-white border-b px-5 py-2.5 flex items-center gap-4 flex-shrink-0">
          <button onClick={openSearch}
            className="flex items-center gap-2 bg-gray-100 hover:bg-gray-200 text-gray-500 px-4 py-2 rounded-lg text-sm flex-1 max-w-sm transition-colors">
            <Search size={15}/><span>Buscar...</span>
            <kbd className="ml-auto bg-white border border-gray-300 rounded px-1.5 py-0.5 text-xs">Ctrl+K</kbd>
          </button>

          {alertCount > 0 && (
            <div className="flex items-center gap-2 text-sm text-orange-600 bg-orange-50 border border-orange-200 rounded-lg px-3 py-1.5">
              <Bell size={14}/><span>{alertCount} fechas sin campaña</span>
            </div>
          )}

          {/* USER SWITCHER */}
          <div className="ml-auto relative" ref={userMenuRef}>
            <button onClick={(e) => { e.stopPropagation(); setUserMenuOpen(o => { if (!o) reloadTeam(); return !o; }); }}
              className="flex items-center gap-2.5 bg-gray-50 hover:bg-gray-100 border border-gray-200 rounded-xl px-3 py-2 transition-colors">
              <div className={`w-7 h-7 rounded-full ${roleColor} flex items-center justify-center text-white text-xs font-bold flex-shrink-0`}>
                {(displayUser.name||'A')[0].toUpperCase()}
              </div>
              <div className="text-left hidden sm:block">
                <p className="text-sm font-semibold text-gray-800 leading-tight">{displayUser.name}</p>
                <p className={`text-xs px-1.5 rounded font-semibold inline-block ${roleBadge}`}>{roleLabel}</p>
              </div>
              <ChevronDown size={14} className={`text-gray-400 transition-transform ${userMenuOpen?'rotate-180':''}`}/>
            </button>

            {userMenuOpen && (
              <div className="absolute right-0 top-full mt-2 w-72 bg-white rounded-2xl shadow-xl border z-50 overflow-hidden">
                <div className="px-4 py-3 bg-gray-50 border-b">
                  <p className="text-xs font-bold text-gray-500 uppercase tracking-wide">Cambiar vista de rol</p>
                  <p className="text-xs text-gray-400 mt-0.5">Simula la interfaz de otro miembro del equipo</p>
                </div>

                <button
                  onClick={(e) => { e.stopPropagation(); switchUser(null); setUserMenuOpen(false); }}
                  className={`w-full flex items-center gap-3 px-4 py-3 hover:bg-gray-50 transition-colors border-b ${!activeUser ? 'bg-green-50' : ''}`}>
                  <div className="w-9 h-9 rounded-full bg-gray-800 flex items-center justify-center text-white text-sm font-bold flex-shrink-0">
                    {(loggedUser?.name||'A')[0].toUpperCase()}
                  </div>
                  <div className="flex-1 text-left">
                    <p className="font-semibold text-sm text-gray-800">{loggedUser?.name || 'Administrador'}</p>
                    <span className="text-xs bg-red-100 text-red-700 px-2 py-0.5 rounded-full font-semibold">Admin</span>
                  </div>
                  {!activeUser && <div className="w-2 h-2 rounded-full bg-green-500"/>}
                </button>

                {teamMembers.length > 0 && (
                  <div className="max-h-60 overflow-y-auto">
                    {teamMembers.map(member => {
                      const mPerms = getPermissions(member.role);
                      const mRoleColor = ROLE_COLORS[member.role] || 'bg-gray-500';
                      const mRoleBadge = mPerms.badge || 'bg-gray-100 text-gray-600';
                      const isActive = activeUser?.id === member.id;
                      return (
                        <button key={member.id}
                          onClick={(e) => { e.stopPropagation(); switchUser(member); setUserMenuOpen(false); }}
                          className={`w-full flex items-center gap-3 px-4 py-3 hover:bg-gray-50 transition-colors border-b last:border-0 ${isActive ? 'bg-green-50' : ''}`}>
                          <div className={`w-9 h-9 rounded-full ${mRoleColor} flex items-center justify-center text-white text-sm font-bold flex-shrink-0`}>
                            {member.name[0].toUpperCase()}
                          </div>
                          <div className="flex-1 text-left">
                            <p className="font-semibold text-sm text-gray-800">{member.name}</p>
                            <span className={`text-xs px-2 py-0.5 rounded-full font-semibold ${mRoleBadge}`}>{mPerms.label}</span>
                          </div>
                          {isActive && <div className="w-2 h-2 rounded-full bg-green-500 flex-shrink-0"/>}
                        </button>
                      );
                    })}
                  </div>
                )}

                {teamMembers.length === 0 && (
                  <div className="px-4 py-4 text-center">
                    <p className="text-sm text-gray-400">Sin miembros en el equipo</p>
                    <Link href="/settings" onClick={()=>setUserMenuOpen(false)} className="text-xs text-green-600 hover:underline font-medium">
                      Agregar en Configuración →
                    </Link>
                  </div>
                )}

                <div className="px-4 py-3 bg-gray-50 border-t">
                  <p className="text-xs font-bold text-gray-500 mb-1.5">Vista actual: <span className={`px-2 py-0.5 rounded-full font-bold ${roleBadge}`}>{roleLabel}</span></p>
                  <div className="grid grid-cols-2 gap-1">
                    {[
                      ['Editar', permissions.canEdit],
                      ['Eliminar', permissions.canDelete],
                      ['Subir archivos', permissions.canUpload],
                      ['Asignar tareas', permissions.canAssignTasks],
                    ].map(([label, allowed]) => (
                      <div key={label} className={`text-xs flex items-center gap-1 ${allowed ? 'text-green-600' : 'text-gray-300 line-through'}`}>
                        <span>{allowed ? '✓' : '✗'}</span> {label}
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
        </header>

        {/* Role banner when simulating */}
        {activeUser && (
          <div className={`px-5 py-2 text-xs font-medium flex items-center gap-2 border-b ${roleBadge}`} style={{borderColor:'rgba(0,0,0,0.06)'}}>
            <User size={13}/>
            <span>Simulando vista de: <strong>{activeUser.name}</strong> ({roleLabel})</span>
            <button onClick={() => switchUser(null)} className="ml-auto underline text-xs opacity-70 hover:opacity-100">
              Volver a mi vista
            </button>
          </div>
        )}

        <main className="flex-1 overflow-auto">{children}</main>
      </div>

      {/* SEARCH MODAL */}
      {searchOpen && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-start justify-center pt-20" onClick={closeSearch}>
          <div className="bg-white rounded-xl shadow-2xl w-full max-w-2xl mx-4" onClick={e=>e.stopPropagation()}>
            <div className="flex items-center gap-3 p-4 border-b">
              <Search size={20} className="text-gray-400"/>
              <input ref={inputRef} value={query} onChange={e=>setQuery(e.target.value)}
                placeholder="Buscar campañas, archivos..." className="flex-1 text-lg outline-none" autoComplete="off"/>
              <button onClick={closeSearch}><X size={20} className="text-gray-400"/></button>
            </div>
            <div className="max-h-96 overflow-y-auto p-2">
              {!results && !query && <p className="text-center text-gray-400 text-sm py-8">Escribe para buscar...</p>}
              {results && !results.campaigns?.length && !results.assets?.length && (
                <p className="text-center text-gray-400 text-sm py-8">Sin resultados para "{query}"</p>
              )}
              {results?.campaigns?.length > 0 && (
                <div>
                  <p className="text-xs font-bold text-gray-400 px-3 py-1.5 uppercase tracking-wide">Campañas</p>
                  {results.campaigns.map(c => (
                    <button key={c.id} onClick={() => { router.push(`/campaigns/${c.id}`); closeSearch(); }}
                      className="w-full text-left px-3 py-2.5 hover:bg-green-50 rounded-lg flex items-center gap-3">
                      <span className="text-xl">📅</span>
                      <div>
                        <p className="font-semibold text-sm text-gray-900">{c.name}</p>
                        <p className="text-xs text-gray-400">{c.campaign_type} · {c.status}</p>
                      </div>
                    </button>
                  ))}
                </div>
              )}
              {results?.assets?.length > 0 && (
                <div>
                  <p className="text-xs font-bold text-gray-400 px-3 py-1.5 uppercase tracking-wide">Archivos</p>
                  {results.assets.map(a => (
                    <button key={a.id} onClick={() => { router.push(`/campaigns/${a.campaign_id}?tab=materials`); closeSearch(); }}
                      className="w-full text-left px-3 py-2.5 hover:bg-green-50 rounded-lg flex items-center gap-3">
                      <span className="text-xl">📎</span>
                      <div>
                        <p className="font-semibold text-sm text-gray-900">{a.display_name || a.label || a.filename}</p>
                        <p className="text-xs text-gray-400">{a.file_type}</p>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

import { useState, useEffect, useRef } from 'react';
import dynamic from 'next/dynamic';
import Layout from '../components/Layout';
import api from '../lib/api';
import { useRouter } from 'next/router';
import { Plus, ChevronLeft, ChevronRight, Bell, LayoutGrid, Calendar, ClipboardList } from 'lucide-react';
import { useUser } from '../lib/UserContext';
import toast from 'react-hot-toast';

const FullCalendar = dynamic(() => import('@fullcalendar/react'), { ssr: false });

const STATUSES = ['IDEA','PLANIFICANDO','PREPARANDO','ACTIVA','FINALIZADA'];
const STATUS_BADGE = { IDEA:'bg-gray-100 text-gray-600', PLANIFICANDO:'bg-blue-100 text-blue-700', PREPARANDO:'bg-yellow-100 text-yellow-700', ACTIVA:'bg-green-600 text-white', FINALIZADA:'bg-purple-100 text-purple-700' };
const ZONE_COLORS = { Nacional:'#2d8a45', Costa:'#1B7A4A', Sierra:'#C05000', Amazonia:'#6B3F9E', Guayaquil:'#4A9A6A', Quito:'#4A7AB5', Cuenca:'#9A6A4A' };
const MONTHS = ['Enero','Febrero','Marzo','Abril','Mayo','Junio','Julio','Agosto','Septiembre','Octubre','Noviembre','Diciembre'];

export default function CalendarPage() {
  const router = useRouter();
  const { activeUser, loaded: userLoaded } = useUser() || {};
  const [events, setEvents] = useState([]);
  const [suggestions, setSuggestions] = useState([]);
  const [view, setView] = useState('annual');
  const [year, setYear] = useState(new Date().getFullYear());
  const [annualData, setAnnualData] = useState([]);
  const [annualFilter, setAnnualFilter] = useState('todos');
  const [currentMonth, setCurrentMonth] = useState(new Date().getMonth() + 1);
  const [monthSummary, setMonthSummary] = useState(null);
  const [filters, setFilters] = useState({ zone:'', campaign_type:'', status:'' });
  const [plugins, setPlugins] = useState(null);
  const [pendingTasks, setPendingTasks] = useState([]);

  useEffect(() => {
    Promise.all([import('@fullcalendar/daygrid'), import('@fullcalendar/interaction')])
      .then(([dg, int]) => setPlugins([dg.default, int.default]));
  }, []);

  useEffect(() => { if (view === 'monthly') loadEvents(); }, [year, filters, view]);
  useEffect(() => { if (view === 'annual') loadAnnual(); }, [view, year, annualFilter]);
  useEffect(() => { if (view === 'monthly') loadMonthSummary(); }, [year, currentMonth, view]);
  useEffect(() => {
    api.get('/calendar?action=suggestions&days=120').then(r => setSuggestions(r.data)).catch(() => {});
  }, []);

  // FIX: Single API call instead of N+1 loop
  useEffect(() => {
    if (userLoaded === false) return;
    const userId = activeUser?.id || null;
    const param = userId ? `?pending_for=${userId}` : '?pending_for=0';
    api.get(`/tasks${param}`).then(r => setPendingTasks(r.data || [])).catch(() => {});
  }, [activeUser, userLoaded]);

  async function loadEvents() {
    const p = new URLSearchParams({ year, ...Object.fromEntries(Object.entries(filters).filter(([,v]) => v)) });
    const { data } = await api.get(`/calendar?${p}`);
    setEvents(data);
  }

  async function loadAnnual() {
    const { data: raw } = await api.get(`/calendar?action=annual&year=${year}`);
    const allCampaigns = raw.flatMap(m => m.campaigns);
    const processed = raw.map(month => {
      const monthStart = new Date(year, month.month - 1, 1);
      const monthEnd = new Date(year, month.month, 0);
      const extra = allCampaigns.filter(c => {
        if (!c.start_date || !c.end_date) return false;
        const s = new Date(c.start_date + 'T00:00:00'), e = new Date(c.end_date + 'T00:00:00');
        return s <= monthEnd && e >= monthStart && !month.campaigns.some(mc => mc.id === c.id);
      });
      const all = [...month.campaigns, ...extra];
      const filtered = all.filter(c => {
        if (annualFilter === 'todos') return true;
        return c.status === annualFilter;
      });
      return { ...month, campaigns: filtered, total: filtered.length };
    });
    setAnnualData(processed);
  }

  async function loadMonthSummary() {
    try {
      const { data } = await api.get(`/calendar?year=${year}`);
      const monthCampaigns = data.filter(e => {
        const s = e.start?.split('T')[0];
        return s && new Date(s + 'T00:00:00').getMonth() + 1 === currentMonth;
      });
      const byStatus = {};
      monthCampaigns.forEach(e => { const s = e.extendedProps?.status || 'IDEA'; byStatus[s] = (byStatus[s]||0) + 1; });
      setMonthSummary({ total: monthCampaigns.length, byStatus });
    } catch {}
  }

  async function handleEventDrop(info) {
    try {
      await api.put(`/campaigns/${info.event.id}`, {
        start_date: info.event.startStr?.split('T')[0],
        end_date: info.event.endStr ? new Date(new Date(info.event.endStr)-86400000).toISOString().split('T')[0] : info.event.startStr?.split('T')[0],
      });
      toast.success('Fechas actualizadas');
    } catch { toast.error('Error'); info.revert(); }
  }

  const urgCfg = { red:{bar:'bg-red-500',badge:'bg-red-100 text-red-700',text:'text-red-700'}, orange:{bar:'bg-orange-400',badge:'bg-orange-100 text-orange-700',text:'text-orange-700'}, yellow:{bar:'bg-yellow-400',badge:'bg-yellow-100 text-yellow-700',text:'text-yellow-700'}, blue:{bar:'bg-blue-400',badge:'bg-blue-100 text-blue-700',text:'text-blue-700'} };
  const FILTER_OPTS = [
    { key:'todos', label:'Todos', color:'text-gray-700' },
    { key:'ACTIVA', label:'Activas', color:'text-green-700' },
    { key:'PLANIFICANDO', label:'Planificando', color:'text-blue-700' },
    { key:'PREPARANDO', label:'Preparando', color:'text-yellow-700' },
    { key:'IDEA', label:'Ideas', color:'text-gray-500' },
    { key:'FINALIZADA', label:'Finalizadas', color:'text-purple-700' },
  ];

  return (
    <Layout>
      <div className="flex h-full">
        <div className="flex-1 flex flex-col overflow-hidden">

          {/* TOOLBAR */}
          <div className="bg-white border-b px-5 py-3 flex items-center gap-4 flex-wrap flex-shrink-0">
            <div className="flex items-center gap-2 bg-gray-100 rounded-xl px-3 py-2">
              <button onClick={() => setYear(y => y-1)} className="p-1 hover:bg-white rounded-lg"><ChevronLeft size={18}/></button>
              <span className="font-bold text-gray-900 text-xl w-16 text-center">{year}</span>
              <button onClick={() => setYear(y => y+1)} className="p-1 hover:bg-white rounded-lg"><ChevronRight size={18}/></button>
            </div>

            <div className="flex bg-gray-100 rounded-xl p-1.5 gap-1.5">
              {[['annual','Anual',LayoutGrid],['monthly','Mensual',Calendar]].map(([v,l,Icon]) => (
                <button key={v} onClick={() => setView(v)}
                  className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold transition-all ${view===v ? 'bg-white shadow text-green-700' : 'text-gray-500 hover:text-gray-800'}`}>
                  <Icon size={15}/> {l}
                </button>
              ))}
            </div>

            {view === 'annual' && (
              <div className="flex bg-gray-100 rounded-xl p-1.5 gap-1">
                {FILTER_OPTS.map(f => (
                  <button key={f.key} onClick={() => setAnnualFilter(f.key)}
                    className={`px-3 py-2 rounded-lg text-sm font-semibold transition-all ${annualFilter===f.key ? 'bg-white shadow ' + f.color : 'text-gray-500 hover:text-gray-700'}`}>
                    {f.label}
                  </button>
                ))}
              </div>
            )}

            {view === 'monthly' && (
              <div className="flex items-center gap-3">
                {[
                  { key:'campaign_type', opts:['Fecha Comercial','Producto','Convenio','Liquidación','Especial'], placeholder:'Tipo' },
                  { key:'zone', opts:['Nacional','Costa','Sierra','Amazonia','Guayaquil','Quito','Cuenca'], placeholder:'Zona' },
                  { key:'status', opts:STATUSES, placeholder:'Estado' },
                ].map(({key,opts,placeholder}) => (
                  <select key={key} value={filters[key]} onChange={e => setFilters(f => ({...f,[key]:e.target.value}))}
                    className="text-sm font-medium border-2 border-gray-200 rounded-xl px-3 py-2 bg-white focus:outline-none focus:border-green-400">
                    <option value="">{placeholder}: Todos</option>
                    {opts.map(o => <option key={o} value={o}>{o}</option>)}
                  </select>
                ))}
              </div>
            )}

            <button onClick={() => router.push('/campaigns/new')}
              className="ml-auto flex items-center gap-2 text-white px-5 py-2.5 rounded-xl text-sm font-bold hover:opacity-90"
              style={{background:'linear-gradient(135deg,#2d8a45,#1a5c2a)'}}>
              <Plus size={16}/> Nueva Campaña
            </button>
          </div>

          {/* MONTHLY VIEW */}
          {view === 'monthly' && (
            <div className="flex flex-1 overflow-hidden">
              <div className="flex-1 overflow-auto p-4">
                {plugins && (
                  <div className="bg-white rounded-xl shadow-sm border p-3 h-full">
                    <FullCalendar plugins={plugins} initialView="dayGridMonth" locale="es" events={events}
                      editable droppable eventDrop={handleEventDrop}
                      eventClick={info => router.push(`/campaigns/${info.event.id}`)}
                      dateClick={info => router.push(`/campaigns/new?date=${info.dateStr}`)}
                      datesSet={info => setCurrentMonth(new Date(info.start).getMonth() + 1)}
                      height="100%"
                      headerToolbar={{ left:'prev,next today', center:'title', right:'dayGridMonth,dayGridWeek' }}
                      buttonText={{ today:'Hoy', month:'Mes', week:'Semana' }}
                      eventContent={arg => (
                        <div className="px-1 py-0.5">
                          <div className="font-semibold text-xs truncate">{arg.event.title}</div>
                          <div className="text-xs opacity-80">{arg.event.extendedProps?.campaign_type}</div>
                        </div>
                      )}
                    />
                  </div>
                )}
              </div>
              {monthSummary && monthSummary.total > 0 && (
                <div className="w-52 bg-white border-l flex-shrink-0 overflow-auto">
                  <div className="px-4 py-3 border-b bg-gray-50">
                    <p className="font-bold text-gray-800 text-sm">{MONTHS[currentMonth-1]}</p>
                    <p className="text-xs text-gray-400">{monthSummary.total} campañas</p>
                  </div>
                  <div className="p-3 space-y-2">
                    {Object.entries(monthSummary.byStatus).map(([s,n]) => (
                      <div key={s} className="flex items-center justify-between">
                        <span className={`text-xs px-2 py-1 rounded-full font-semibold ${STATUS_BADGE[s]||'bg-gray-100 text-gray-600'}`}>{s}</span>
                        <span className="font-bold text-gray-700 text-sm">{n}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* ANNUAL VIEW */}
          {view === 'annual' && (
            <div className="flex-1 overflow-auto p-4">
              <div className="flex items-center justify-between mb-3">
                <h2 className="text-lg font-bold text-gray-800">{year}</h2>
                <span className="text-sm text-gray-400 bg-gray-100 px-3 py-1 rounded-lg font-medium">
                  {annualData.reduce((a,m) => a+m.campaigns.length, 0)} campañas
                </span>
              </div>
              <div className="grid grid-cols-3 gap-3">
                {annualData.map(month => (
                  <div key={month.month} className="bg-white rounded-xl border shadow-sm overflow-hidden">
                    <div className="px-3 py-2.5 font-bold text-sm text-white flex items-center justify-between"
                      style={{background:'linear-gradient(135deg,#2d8a45,#1a5c2a)'}}>
                      <span>{month.month_name}</span>
                      {month.total > 0 && <span className="bg-white/20 text-white text-xs px-2 py-0.5 rounded-full">{month.total}</span>}
                    </div>
                    <div className="p-2 space-y-1.5 min-h-16">
                      {month.campaigns.length === 0 && <p className="text-xs text-gray-300 italic py-3 text-center">Sin campañas</p>}
                      {month.campaigns.map(c => {
                        const zColor = ZONE_COLORS[(c.zones||['Nacional'])[0]] || '#2d8a45';
                        return (
                          <button key={`${month.month}-${c.id}`} onClick={() => router.push(`/campaigns/${c.id}`)}
                            className="w-full text-left hover:bg-green-50 rounded-lg p-1.5 transition-colors group border border-transparent hover:border-green-100">
                            <div className="flex items-start gap-1.5">
                              <div className="w-2 h-2 rounded-full mt-1 flex-shrink-0" style={{backgroundColor:zColor}}/>
                              <div className="flex-1 min-w-0">
                                <p className="text-xs font-semibold text-gray-800 truncate group-hover:text-green-700">{c.name}</p>
                                <span className={`text-xs px-1.5 rounded font-medium ${STATUS_BADGE[c.status]||'bg-gray-100 text-gray-600'}`}>{c.status}</span>
                              </div>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* SIDE PANEL */}
        <aside className="w-60 bg-white border-l flex flex-col overflow-hidden flex-shrink-0">
          <div className="px-4 py-3 border-b bg-gray-50 flex items-center justify-between">
            <h2 className="font-bold text-gray-800 text-sm flex items-center gap-2"><Bell size={14}/>Próximas fechas</h2>
            <span className="text-xs bg-green-100 text-green-700 px-2 py-0.5 rounded-full font-bold">{suggestions.length}</span>
          </div>
          <div className="flex-1 overflow-y-auto">
            {suggestions.length === 0 && <p className="text-xs text-gray-400 text-center py-10">Sin fechas próximas</p>}
            {suggestions.map((s, i) => {
              const cfg = urgCfg[s.urgency] || urgCfg.blue;
              const dateStr = s.date ? new Date(s.date+'T00:00:00').toLocaleDateString('es-EC',{day:'numeric',month:'short'}) : '';
              return (
                <div key={i} className="flex border-b border-gray-100 hover:bg-gray-50">
                  <div className={`w-1 flex-shrink-0 ${cfg.bar}`}/>
                  <div className="flex-1 px-3 py-2.5">
                    <div className="flex items-start justify-between gap-1 mb-0.5">
                      <p className="font-semibold text-xs text-gray-800 leading-tight flex-1">{s.predefined_date.name}</p>
                      <span className={`text-xs font-bold px-1.5 py-0.5 rounded flex-shrink-0 ${cfg.badge}`}>{s.days_away}d</span>
                    </div>
                    <p className="text-xs text-gray-400 mb-1.5">{dateStr}</p>
                    {s.campaign_exists
                      ? <button onClick={() => router.push(`/campaigns/${s.existing_campaign_id}`)} className="text-xs text-green-600 font-medium">✓ Ver campaña →</button>
                      : <button onClick={() => router.push(`/campaigns/new?name=${encodeURIComponent(s.predefined_date.name)}`)} className={`text-xs font-semibold ${cfg.text} hover:underline`}>+ Crear campaña</button>
                    }
                  </div>
                </div>
              );
            })}
          </div>

          {/* PENDING TASKS — single query, no N+1 */}
          <div className="border-t">
            <div className="px-4 py-3 bg-gray-50 flex items-center justify-between">
              <h2 className="font-bold text-gray-800 text-sm flex items-center gap-2"><ClipboardList size={14}/>Tareas pendientes</h2>
              <span className="text-xs bg-orange-100 text-orange-700 px-2 py-0.5 rounded-full font-bold">
                {pendingTasks.reduce((n,g)=>n+g.count,0)}
              </span>
            </div>
            <div className="max-h-48 overflow-y-auto">
              {pendingTasks.length === 0 && <p className="text-xs text-gray-400 text-center py-4">Sin tareas pendientes 🎉</p>}
              {pendingTasks.map(group => (
                <button key={group.campaign_id} onClick={() => router.push(`/campaigns/${group.campaign_id}?tab=checklist`)}
                  className="w-full text-left px-4 py-2.5 border-b border-gray-100 hover:bg-green-50 transition-colors">
                  <div className="flex items-center justify-between gap-2 mb-0.5">
                    <p className="text-xs font-bold text-gray-800 truncate flex-1">{group.campaign_name}</p>
                    <span className="text-xs bg-orange-100 text-orange-700 px-1.5 py-0.5 rounded-full font-bold flex-shrink-0">{group.count}</span>
                  </div>
                  {group.items.map((t,i) => (
                    <p key={i} className="text-xs text-gray-500 truncate pl-1">· {t.task}</p>
                  ))}
                  {group.count > 3 && <p className="text-xs text-gray-400 pl-1">+{group.count-3} más...</p>}
                </button>
              ))}
            </div>
          </div>
        </aside>
      </div>
    </Layout>
  );
}

import { useState, useEffect } from 'react';
import Layout from '../components/Layout';
import api from '../lib/api';
import { useUser } from '../lib/UserContext';
import { useRouter } from 'next/router';
import { Check, Eye } from 'lucide-react';

export default function Checklists() {
  const router = useRouter();
  const { activeUser, loaded: userLoaded } = useUser() || {};
  const [campaigns, setCampaigns] = useState([]);
  const [loading, setLoading] = useState(true);
  const year = new Date().getFullYear();

  useEffect(() => { if (userLoaded !== false) load(); }, [activeUser, userLoaded]);

  async function load() {
    setLoading(true);
    try {
      const { data } = await api.get(`/campaigns?year=${year}`);
      const withChecklists = await Promise.all(data.map(async c => {
        try {
          const { data: items } = await api.get(`/campaigns/${c.id}/checklist`);
          // If viewing as a team member, only show tasks assigned to them
          const filtered = activeUser
            ? items.filter(i => !i.assigned_to_id || Number(i.assigned_to_id) === Number(activeUser.id))
            : items;
          return { ...c, checklist: filtered };
        } catch { return { ...c, checklist: [] }; }
      }));
      setCampaigns(withChecklists.filter(c => c.checklist.length > 0));
    } finally { setLoading(false); }
  }

  async function toggleTask(campaignId, item) {
    await api.put(`/checklist/${item.id}`, { is_done: !item.is_done });
    setCampaigns(prev => prev.map(c => c.id !== campaignId ? c : {
      ...c,
      checklist: c.checklist.map(t => t.id === item.id ? { ...t, is_done: !t.is_done } : t)
    }));
  }

  function getTaskDestination(campaign, item) {
    // If task starts with "Diseño:" it came from the designs tab
    if (item.task?.startsWith('Diseño:')) return `/campaigns/${campaign.id}?tab=designs`;
    return `/campaigns/${campaign.id}?tab=checklist`;
  }

  const pending = campaigns.reduce((acc, c) => acc + c.checklist.filter(t => !t.is_done).length, 0);

  return (
    <Layout>
      <div className="p-6 max-w-3xl mx-auto">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Checklists</h1>
            <p className="text-gray-500 text-sm mt-1">
              {pending} tareas pendientes en {campaigns.length} campaña{campaigns.length !== 1 ? 's' : ''}
              {activeUser && <span className="ml-2 text-purple-600 font-medium">· Vista de {activeUser.name}</span>}
            </p>
          </div>
        </div>

        {loading && <div className="text-center py-16 text-gray-400">Cargando...</div>}
        {!loading && campaigns.length === 0 && (
          <div className="text-center py-16 text-gray-400">
            <p className="text-5xl mb-3">✅</p>
            <p className="text-lg">{activeUser ? 'Sin tareas asignadas a ti' : 'No hay checklists activos'}</p>
          </div>
        )}

        <div className="space-y-5">
          {campaigns.map(c => {
            const done = c.checklist.filter(t => t.is_done).length;
            const total = c.checklist.length;
            const pct = Math.round((done/total)*100);
            return (
              <div key={c.id} className="bg-white rounded-2xl border shadow-sm overflow-hidden">
                {/* Campaign header */}
                <div className="px-5 py-4 border-b bg-gray-50 flex items-center justify-between">
                  <div>
                    <button onClick={() => router.push(`/campaigns/${c.id}`)}
                      className="font-bold text-gray-900 hover:text-green-700 hover:underline transition-colors">
                      {c.name}
                    </button>
                    <p className="text-xs text-gray-400 mt-0.5">{c.campaign_type} · {c.status}</p>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="w-24 h-2 bg-gray-200 rounded-full overflow-hidden">
                      <div className="h-full bg-green-500 rounded-full transition-all" style={{ width: `${pct}%` }}/>
                    </div>
                    <span className="text-sm font-semibold text-gray-600 w-10 text-right">{done}/{total}</span>
                  </div>
                </div>

                {/* Tasks */}
                <div className="divide-y">
                  {c.checklist.map(item => {
                    const isDesignTask = item.task?.startsWith('Diseño:');
                    const destination = getTaskDestination(c, item);
                    return (
                      <div key={item.id} className={`flex items-center gap-3 px-5 py-3 hover:bg-gray-50 transition-colors group ${item.is_done ? 'opacity-50' : ''}`}>
                        <button onClick={() => toggleTask(c.id, item)}
                          className={`w-5 h-5 rounded-full border-2 flex-shrink-0 flex items-center justify-center transition-colors ${item.is_done ? 'bg-green-500 border-green-500' : 'border-gray-300 hover:border-green-400'}`}>
                          {item.is_done && <Check size={11} className="text-white"/>}
                        </button>
                        <div className="flex-1 min-w-0">
                          <span className={`text-sm ${item.is_done ? 'line-through text-gray-400' : 'text-gray-700'}`}>
                            {item.task}
                          </span>
                          {item.assignee_name && (
                            <span className="ml-2 text-xs text-purple-600 font-medium">👤 {item.assignee_name}</span>
                          )}
                          {isDesignTask && (
                            <span className="ml-2 text-xs bg-purple-100 text-purple-600 px-1.5 py-0.5 rounded font-medium">diseño</span>
                          )}
                        </div>
                        {/* Eye icon - navigate to campaign/design */}
                        <button onClick={() => router.push(destination)}
                          title={isDesignTask ? 'Ver en Diseños' : 'Ver en campaña'}
                          className="opacity-0 group-hover:opacity-100 p-1.5 hover:bg-green-100 rounded-lg text-green-600 flex-shrink-0 transition-all">
                          <Eye size={14}/>
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </Layout>
  );
}

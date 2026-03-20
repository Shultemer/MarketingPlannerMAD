import { supabase } from '../../../lib/supabase';
import { withAuth } from '../../../lib/auth';

export default withAuth(async function handler(req, res, user) {
  const { assigned_to_id, campaign_id, status, pending_for } = req.query;

  // GET /api/v1/tasks?pending_for=:userId — FIX: single query instead of N+1
  if (req.method === 'GET' && pending_for) {
    const userId = parseInt(pending_for);
    const currentYear = new Date().getFullYear();

    // One SQL query to get all pending checklist items for a user with campaign info
    let query = supabase
      .from('checklist_items')
      .select('*, campaigns(id, name, status, year)')
      .eq('is_done', false)
      .not('campaigns', 'is', null)
      .eq('campaigns.year', currentYear);

    if (userId) query = query.eq('assigned_to_id', userId);
    query = query.order('order_index').limit(50);

    const { data, error } = await query;
    if (error) return res.status(500).json({ error: error.message });

    // Group by campaign
    const grouped = {};
    for (const item of data || []) {
      const cid = item.campaigns?.id;
      if (!cid) continue;
      if (!grouped[cid]) {
        grouped[cid] = {
          campaign_id: cid,
          campaign_name: item.campaigns.name,
          campaign_status: item.campaigns.status,
          count: 0,
          items: [],
        };
      }
      grouped[cid].count++;
      if (grouped[cid].items.length < 3) grouped[cid].items.push(item);
    }

    return res.json(Object.values(grouped).slice(0, 10));
  }

  // GET /api/v1/tasks (regular task_assignments)
  if (req.method === 'GET') {
    let query = supabase.from('task_assignments')
      .select('*, assignee:team!assigned_to_id(name), assigner:team!assigned_by_id(name), campaigns(name)')
      .order('due_date', { ascending: true, nullsFirst: false })
      .order('created_at', { ascending: false });

    if (assigned_to_id) query = query.eq('assigned_to_id', assigned_to_id);
    if (campaign_id)    query = query.eq('campaign_id', campaign_id);
    if (status)         query = query.eq('status', status);

    const { data, error } = await query;
    if (error) return res.status(500).json({ error: error.message });
    return res.json((data || []).map(t => ({
      ...t,
      assignee_name: t.assignee?.name || null,
      assigner_name: t.assigner?.name || null,
      campaign_name: t.campaigns?.name || null,
    })));
  }

  // POST /api/v1/tasks
  if (req.method === 'POST') {
    const { campaign_id: cid, assigned_to_id: aid, assigned_by_id: bid, title, description, due_date, checklist_item_id } = req.body;
    if (!title) return res.status(400).json({ error: 'Título requerido' });
    const { data, error } = await supabase.from('task_assignments').insert({
      campaign_id: cid || null, assigned_to_id: aid || null,
      assigned_by_id: bid || user.id,
      title, description: description || null,
      due_date: due_date || null,
      checklist_item_id: checklist_item_id || null,
    }).select().single();
    if (error) return res.status(500).json({ error: error.message });
    return res.status(201).json(data);
  }

  return res.status(405).json({ error: 'Método no permitido' });
});

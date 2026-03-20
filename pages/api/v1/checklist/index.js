import { supabase } from '../../../lib/supabase';
import { withAuth } from '../../../lib/auth';

export default withAuth(async function handler(req, res, user) {
  const { id, action } = req.query;

  // GET /api/v1/checklist/templates
  if (req.method === 'GET' && action === 'templates') {
    const { data, error } = await supabase.from('checklist_templates').select('*').order('is_default', { ascending: false }).order('name');
    if (error) return res.status(500).json({ error: error.message });
    return res.json(data || []);
  }

  // POST /api/v1/checklist/templates
  if (req.method === 'POST' && action === 'templates') {
    const { name, campaign_type, tasks, suggested_channels, expected_materials } = req.body;
    if (!name || !tasks) return res.status(400).json({ error: 'Nombre y tareas requeridos' });
    const { data, error } = await supabase.from('checklist_templates').insert({
      name, campaign_type: campaign_type || null,
      tasks: Array.isArray(tasks) ? tasks : JSON.parse(tasks),
      suggested_channels: suggested_channels || [],
      expected_materials: expected_materials || [],
    }).select().single();
    if (error) return res.status(500).json({ error: error.message });
    return res.status(201).json(data);
  }

  // PUT /api/v1/checklist/:id
  if (req.method === 'PUT' && id) {
    const { task, is_done, assigned_to, assigned_to_id, order_index } = req.body;
    const updates = {};
    if (task !== undefined) updates.task = task;
    if (is_done !== undefined) updates.is_done = Boolean(is_done);
    if (assigned_to !== undefined) updates.assigned_to = assigned_to;
    if (assigned_to_id !== undefined) updates.assigned_to_id = assigned_to_id || null;
    if (order_index !== undefined) updates.order_index = order_index;

    const { data, error } = await supabase.from('checklist_items').update(updates).eq('id', id)
      .select('*, team(name)').single();
    if (error) return res.status(500).json({ error: error.message });
    return res.json({ ...data, assignee_name: data.team?.name || null });
  }

  // DELETE /api/v1/checklist/:id
  if (req.method === 'DELETE' && id) {
    await supabase.from('checklist_items').delete().eq('id', id);
    return res.json({ success: true });
  }

  return res.status(405).json({ error: 'Método no permitido' });
});

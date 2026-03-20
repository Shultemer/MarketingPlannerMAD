import { supabase } from '../../../../lib/supabase';
import { withAuth } from '../../../../lib/auth';

export default withAuth(async function handler(req, res, user) {
  const { id: campaignId } = req.query;

  if (req.method === 'GET') {
    const { data, error } = await supabase
      .from('checklist_items')
      .select('*, team(name)')
      .eq('campaign_id', campaignId)
      .order('order_index');
    if (error) return res.status(500).json({ error: error.message });
    return res.json((data || []).map(i => ({ ...i, assignee_name: i.team?.name || null })));
  }

  if (req.method === 'POST') {
    const { task, assigned_to, assigned_to_id } = req.body;
    if (!task) return res.status(400).json({ error: 'Tarea es requerida' });

    const { data: max } = await supabase.from('checklist_items')
      .select('order_index').eq('campaign_id', campaignId)
      .order('order_index', { ascending: false }).limit(1).single();
    const order = (max?.order_index ?? -1) + 1;

    const { data, error } = await supabase.from('checklist_items').insert({
      campaign_id: campaignId, task, assigned_to: assigned_to || null,
      assigned_to_id: assigned_to_id || null, order_index: order,
    }).select('*, team(name)').single();

    if (error) return res.status(500).json({ error: error.message });
    return res.status(201).json({ ...data, assignee_name: data.team?.name || null });
  }

  // POST with ?action=apply-template
  if (req.method === 'POST' && req.query.action === 'apply-template') {
    const { template_id, selected_tasks } = req.body;
    const { data: template } = await supabase.from('checklist_templates').select('*').eq('id', template_id).single();
    if (!template) return res.status(404).json({ error: 'Plantilla no encontrada' });

    const allTasks = Array.isArray(template.tasks) ? template.tasks : JSON.parse(template.tasks || '[]');
    const tasksToAdd = Array.isArray(selected_tasks)
      ? allTasks.filter((_, i) => selected_tasks.includes(i))
      : allTasks;

    if (tasksToAdd.length) {
      await supabase.from('checklist_items').insert(
        tasksToAdd.map(t => ({ campaign_id: campaignId, task: t.task, order_index: t.order ?? 0 }))
      );
    }

    const channels = Array.isArray(template.suggested_channels) ? template.suggested_channels : [];
    if (channels.length > 0) {
      await supabase.from('campaigns').update({ channels }).eq('id', campaignId);
    }

    const { data: items } = await supabase.from('checklist_items').select('*').eq('campaign_id', campaignId).order('order_index');
    return res.json({ items: items || [], applied_channels: channels });
  }

  return res.status(405).json({ error: 'Método no permitido' });
});

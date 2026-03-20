import { supabase } from '../../../../lib/supabase';
import { withAuth } from '../../../../lib/auth';

export default withAuth(async function handler(req, res, user) {
  const { id } = req.query;

  if (req.method === 'PUT') {
    const { status, title, description, due_date, assigned_to_id } = req.body;
    const updates = { updated_at: new Date().toISOString() };
    if (status !== undefined)         updates.status = status;
    if (title !== undefined)          updates.title = title;
    if (description !== undefined)    updates.description = description;
    if (due_date !== undefined)       updates.due_date = due_date || null;
    if (assigned_to_id !== undefined) updates.assigned_to_id = assigned_to_id || null;
    const { data, error } = await supabase.from('task_assignments').update(updates).eq('id', id).select().single();
    if (error) return res.status(500).json({ error: error.message });
    return res.json(data);
  }

  if (req.method === 'DELETE') {
    await supabase.from('task_assignments').delete().eq('id', id);
    return res.json({ success: true });
  }

  return res.status(405).json({ error: 'Método no permitido' });
});

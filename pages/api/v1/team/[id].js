import { supabase } from '../../../../lib/supabase';
import { withAuth } from '../../../../lib/auth';
import bcrypt from 'bcryptjs';

export default withAuth(async function handler(req, res, user) {
  const { id } = req.query;
  if (user.role !== 'admin') return res.status(403).json({ error: 'Solo administradores' });

  if (req.method === 'PUT') {
    const { name, role, is_active, password } = req.body;
    const updates = {};
    if (name !== undefined) updates.name = name;
    if (role !== undefined) updates.role = role;
    if (is_active !== undefined) updates.is_active = Boolean(is_active);
    if (password) updates.password = bcrypt.hashSync(password, 10);

    const { data, error } = await supabase.from('team').update(updates)
      .eq('id', id).select('id, name, email, role, is_active').single();
    if (error) return res.status(500).json({ error: error.message });
    return res.json(data);
  }

  if (req.method === 'DELETE') {
    // Soft delete — never permanently delete users
    // Prevents data loss for tasks/designs assigned to this person
    if (String(id) === String(user.id)) {
      return res.status(400).json({ error: 'No puedes eliminar tu propia cuenta' });
    }
    const { error } = await supabase.from('team').update({ is_active: false }).eq('id', id);
    if (error) return res.status(500).json({ error: error.message });
    return res.json({ success: true, note: 'Usuario desactivado. Sus tareas y asignaciones se conservan.' });
  }

  return res.status(405).json({ error: 'Método no permitido' });
});

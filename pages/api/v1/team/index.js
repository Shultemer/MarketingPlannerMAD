import { supabase } from '../../../lib/supabase';
import { withAuth, withAdmin } from '../../../lib/auth';
import bcrypt from 'bcryptjs';

export default withAuth(async function handler(req, res, user) {
  // GET /api/v1/team — any authenticated user
  if (req.method === 'GET') {
    const { data, error } = await supabase
      .from('team').select('id, name, email, role, is_active, created_at').order('name');
    if (error) return res.status(500).json({ error: error.message });
    return res.json(data || []);
  }

  // POST /api/v1/team — admin only
  if (req.method === 'POST') {
    if (user.role !== 'admin') return res.status(403).json({ error: 'Solo administradores pueden crear usuarios' });

    const { name, email, role, password } = req.body;
    if (!name) return res.status(400).json({ error: 'Nombre requerido' });

    const finalEmail = email?.trim().toLowerCase() ||
      `${name.toLowerCase().replace(/\s+/g, '.').replace(/[^a-z0-9.]/g, '')}@interno.local`;
    const finalPass = password || 'Cambiar2026!';
    const hashed = bcrypt.hashSync(finalPass, 10);

    const { data, error } = await supabase.from('team').insert({
      name, email: finalEmail, password: hashed, role: role || 'diseñador',
    }).select('id, name, email, role, is_active').single();

    if (error) {
      if (error.code === '23505') return res.status(400).json({ error: 'Email ya existe' });
      return res.status(500).json({ error: error.message });
    }
    return res.status(201).json({ ...data, temp_password: finalPass });
  }

  return res.status(405).json({ error: 'Método no permitido' });
});

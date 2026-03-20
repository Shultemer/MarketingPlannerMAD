// ── /pages/api/v1/zones/index.js ─────────────────────────────
import { supabase } from '../../../lib/supabase';
import { withAuth } from '../../../lib/auth';

export default withAuth(async function handler(req, res) {
  if (req.method === 'GET') {
    const { data } = await supabase.from('zones').select('*').order('display_order').order('name');
    return res.json(data || []);
  }
  if (req.method === 'POST') {
    const { name, type, color_hex } = req.body;
    if (!name) return res.status(400).json({ error: 'Nombre requerido' });
    const { data, error } = await supabase.from('zones').insert({ name, type: type || 'region', color_hex: color_hex || '#2E75B6' }).select().single();
    if (error) {
      if (error.code === '23505') return res.status(400).json({ error: 'Ya existe una zona con ese nombre' });
      return res.status(500).json({ error: error.message });
    }
    return res.status(201).json(data);
  }
  return res.status(405).json({ error: 'Método no permitido' });
});

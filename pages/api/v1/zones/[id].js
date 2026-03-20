import { supabase } from '../../../../lib/supabase';
import { withAuth } from '../../../../lib/auth';

export default withAuth(async function handler(req, res) {
  const { id } = req.query;
  if (req.method === 'PUT') {
    const { name, type, color_hex, is_active, display_order } = req.body;
    const updates = {};
    if (name !== undefined)          updates.name = name;
    if (type !== undefined)          updates.type = type;
    if (color_hex !== undefined)     updates.color_hex = color_hex;
    if (is_active !== undefined)     updates.is_active = Boolean(is_active);
    if (display_order !== undefined) updates.display_order = display_order;
    const { data, error } = await supabase.from('zones').update(updates).eq('id', id).select().single();
    if (error) return res.status(500).json({ error: error.message });
    return res.json(data);
  }
  if (req.method === 'DELETE') {
    await supabase.from('zones').delete().eq('id', id);
    return res.json({ success: true });
  }
  return res.status(405).json({ error: 'Método no permitido' });
});

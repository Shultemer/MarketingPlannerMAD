import { supabase } from '../../../../lib/supabase';
import { withAuth } from '../../../../lib/auth';

export default withAuth(async function handler(req, res, user) {
  const { id } = req.query;

  // GET /api/v1/products/categories
  if (id === 'categories' && req.method === 'GET') {
    const { data } = await supabase.from('products').select('category')
      .eq('is_active', true).not('category', 'is', null).order('category');
    const unique = [...new Set((data || []).map(r => r.category))];
    return res.json(unique);
  }

  // GET /api/v1/products/campaign/:campaignId — handled separately
  // (see /products/campaign/[campaignId].js)

  // PUT /api/v1/products/:id
  if (req.method === 'PUT') {
    const { name, sku, category, description, price, is_active, convention_prices, tax_rate } = req.body;
    const updates = {};
    if (name !== undefined)               updates.name = name;
    if (sku !== undefined)                updates.sku = sku || null;
    if (category !== undefined)           updates.category = category || null;
    if (description !== undefined)        updates.description = description || null;
    if (price !== undefined)              updates.price = price || null;
    if (tax_rate !== undefined)           updates.tax_rate = tax_rate || null;
    if (is_active !== undefined)          updates.is_active = Boolean(is_active);
    if (convention_prices !== undefined)  updates.convention_prices = convention_prices || null;

    const { data, error } = await supabase.from('products').update(updates).eq('id', id).select().single();
    if (error) return res.status(500).json({ error: error.message });
    return res.json(data);
  }

  // DELETE /api/v1/products/:id — soft delete only
  if (req.method === 'DELETE') {
    await supabase.from('products').update({ is_active: false }).eq('id', id);
    return res.json({ success: true, note: 'Producto desactivado. Las campañas existentes conservan su información.' });
  }

  return res.status(405).json({ error: 'Método no permitido' });
});

import { supabase } from '../../../../../lib/supabase';
import { withAuth } from '../../../../../lib/auth';

export default withAuth(async function handler(req, res, user) {
  const { campaignId } = req.query;

  if (req.method === 'GET') {
    const { data, error } = await supabase
      .from('campaign_products')
      .select('*, products(id,name,sku,category,price,convention_prices,is_active)')
      .eq('campaign_id', campaignId)
      .order('rol').order('products(name)');
    if (error) return res.status(500).json({ error: error.message });
    return res.json((data || []).map(r => ({
      ...r.products,
      cp_id: r.id,
      promo_price: r.promo_price,
      cuota: r.cuota,
      rol: r.rol,
      promo_notes: r.promo_notes,
      is_inactive: !r.products?.is_active,
    })));
  }

  if (req.method === 'POST') {
    const { product_id, promo_price, cuota, rol, promo_notes } = req.body;
    if (!product_id) return res.status(400).json({ error: 'product_id requerido' });
    const { data, error } = await supabase.from('campaign_products').insert({
      campaign_id: campaignId, product_id,
      promo_price: promo_price || null, cuota: cuota || null,
      rol: rol || 'principal', promo_notes: promo_notes || null,
    }).select().single();
    if (error) {
      if (error.code === '23505') return res.status(409).json({ error: 'Producto ya agregado' });
      return res.status(500).json({ error: error.message });
    }
    return res.status(201).json(data);
  }

  return res.status(405).json({ error: 'Método no permitido' });
});

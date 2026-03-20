import { supabase } from '../../../lib/supabase';
import { withAuth } from '../../../lib/auth';

export default withAuth(async function handler(req, res, user) {
  const { campaignId, id, action } = req.query;

  // GET /api/v1/designs/campaign/:campaignId
  if (req.method === 'GET' && campaignId) {
    const { data: designs, error } = await supabase
      .from('campaign_designs')
      .select('*, team(name), design_products(*, products(name,sku,category,price))')
      .eq('campaign_id', campaignId)
      .order('created_at');
    if (error) return res.status(500).json({ error: error.message });
    return res.json((designs || []).map(d => ({
      ...d,
      assignee_name: d.team?.name || null,
      products: (d.design_products || []).map(dp => ({
        ...dp,
        product_name: dp.products?.name,
        sku: dp.products?.sku,
        category: dp.products?.category,
        catalog_price: dp.products?.price,
      })),
    })));
  }

  // POST /api/v1/designs/campaign/:campaignId
  if (req.method === 'POST' && campaignId) {
    const { name, description, format, total_price, cuota, designer_notes, assigned_to_id, products } = req.body;
    if (!name) return res.status(400).json({ error: 'Nombre del diseño requerido' });

    const { data: design, error } = await supabase.from('campaign_designs').insert({
      campaign_id: campaignId, name, description: description || null,
      format: format || null, total_price: total_price || null,
      cuota: cuota || null, designer_notes: designer_notes || null,
      assigned_to_id: assigned_to_id || null,
    }).select().single();
    if (error) return res.status(500).json({ error: error.message });

    if (Array.isArray(products) && products.length) {
      await supabase.from('design_products').insert(
        products.map(p => ({ design_id: design.id, product_id: p.product_id, quantity: p.quantity || 1, rol: p.rol || 'principal', notes: p.notes || null }))
      );
    }

    // Auto-create checklist task if assigned to designer
    if (assigned_to_id) {
      const { data: maxOrder } = await supabase.from('checklist_items')
        .select('order_index').eq('campaign_id', campaignId)
        .order('order_index', { ascending: false }).limit(1).single();
      await supabase.from('checklist_items').insert({
        campaign_id: campaignId, task: `Diseño: ${name}`,
        assigned_to_id, order_index: (maxOrder?.order_index ?? -1) + 1,
      });
    }

    return res.status(201).json({ ...design, products: products || [] });
  }

  // PUT /api/v1/designs/:id
  if (req.method === 'PUT' && id) {
    const { name, description, format, total_price, cuota, designer_notes, assigned_to_id, status, products } = req.body;
    const updates = {};
    if (name !== undefined)           updates.name = name;
    if (description !== undefined)    updates.description = description || null;
    if (format !== undefined)         updates.format = format || null;
    if (total_price !== undefined)    updates.total_price = total_price || null;
    if (cuota !== undefined)          updates.cuota = cuota || null;
    if (designer_notes !== undefined) updates.designer_notes = designer_notes || null;
    if (assigned_to_id !== undefined) updates.assigned_to_id = assigned_to_id || null;
    if (status !== undefined)         updates.status = status || null;

    if (Object.keys(updates).length) {
      await supabase.from('campaign_designs').update(updates).eq('id', id);
    }

    if (Array.isArray(products)) {
      await supabase.from('design_products').delete().eq('design_id', id);
      if (products.length) {
        await supabase.from('design_products').insert(
          products.map(p => ({ design_id: id, product_id: p.product_id, quantity: p.quantity || 1, rol: p.rol || 'principal', notes: p.notes || null }))
        );
      }
    }

    const { data: updated } = await supabase.from('campaign_designs')
      .select('*, team(name), design_products(*, products(name,sku))')
      .eq('id', id).single();
    return res.json({ ...updated, assignee_name: updated?.team?.name || null, products: updated?.design_products || [] });
  }

  // DELETE /api/v1/designs/:id
  if (req.method === 'DELETE' && id) {
    await supabase.from('campaign_designs').delete().eq('id', id);
    return res.json({ success: true });
  }

  return res.status(405).json({ error: 'Método no permitido' });
});

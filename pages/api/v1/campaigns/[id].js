import { supabase } from '../../../../lib/supabase';
import { withAuth } from '../../../../lib/auth';
import slugify from 'slugify';

function parseCampaign(c) {
  if (!c) return null;
  return {
    ...c,
    zones: Array.isArray(c.zones) ? c.zones : ['Nacional'],
    channels: Array.isArray(c.channels) ? c.channels : [],
  };
}

async function logActivity(campaign_id, user_id, action, description) {
  await supabase.from('activity_log').insert({ campaign_id, user_id, action, description });
}

export default withAuth(async function handler(req, res, user) {
  const { id } = req.query;
  if (!id) return res.status(400).json({ error: 'ID requerido' });

  // ── GET ──────────────────────────────────────────────────────
  if (req.method === 'GET') {
    const { data: campaign, error } = await supabase
      .from('campaigns').select('*').eq('id', id).single();
    if (error || !campaign) return res.status(404).json({ error: 'Campaña no encontrada' });

    const [{ data: assets }, { data: checklist }] = await Promise.all([
      supabase.from('campaign_assets').select('*').eq('campaign_id', id).order('uploaded_at', { ascending: false }),
      supabase.from('checklist_items').select('*, team(name)').eq('campaign_id', id).order('order_index'),
    ]);

    const cl = (checklist || []).map(i => ({ ...i, assignee_name: i.team?.name || null }));
    const doneTasks = cl.filter(c => c.is_done).length;
    const progress = cl.length > 0 ? Math.round((doneTasks / cl.length) * 100) : 0;

    return res.json({ ...parseCampaign(campaign), assets: assets || [], checklist: cl, progress });
  }

  // ── PUT ──────────────────────────────────────────────────────
  if (req.method === 'PUT') {
    const { data: existing } = await supabase.from('campaigns').select('id,name').eq('id', id).single();
    if (!existing) return res.status(404).json({ error: 'Campaña no encontrada' });

    const allowed = ['name','description','campaign_type','campaign_objective','status','zones','channels','start_date','end_date'];
    const updates = {};
    allowed.forEach(f => { if (req.body[f] !== undefined) updates[f] = req.body[f]; });
    if (req.body.start_date) updates.year = new Date(req.body.start_date).getFullYear();

    const { data, error } = await supabase.from('campaigns').update(updates).eq('id', id).select().single();
    if (error) return res.status(500).json({ error: error.message });
    if (updates.status) await logActivity(id, user.id, 'STATUS', `Estado: ${updates.status}`);
    return res.json(parseCampaign(data));
  }

  // ── DELETE ───────────────────────────────────────────────────
  if (req.method === 'DELETE') {
    if (user.role !== 'admin' && user.role !== 'planificador') {
      return res.status(403).json({ error: 'Sin permisos para eliminar campañas' });
    }
    const { data: campaign } = await supabase.from('campaigns').select('name').eq('id', id).single();
    await supabase.from('campaigns').delete().eq('id', id);
    return res.json({ success: true });
  }

  // ── DUPLICATE (POST with ?action=duplicate) ──────────────────
  if (req.method === 'POST' && req.query.action === 'duplicate') {
    const { year: newYear } = req.body;
    const { data: original } = await supabase.from('campaigns').select('*').eq('id', id).single();
    if (!original) return res.status(404).json({ error: 'Campaña no encontrada' });

    const year = newYear || (original.year ? original.year + 1 : new Date().getFullYear() + 1);
    const slug = slugify(original.name, { lower: true, strict: true });

    const { data: newCampaign, error } = await supabase.from('campaigns').insert({
      name: original.name, description: original.description,
      campaign_type: original.campaign_type, campaign_objective: original.campaign_objective,
      status: 'IDEA', zones: original.zones, channels: original.channels,
      folder_path: `${year}/${slug}`, parent_id: original.id, year,
    }).select().single();

    if (error) return res.status(500).json({ error: error.message });

    // Copy checklist items
    const { data: items } = await supabase.from('checklist_items')
      .select('*').eq('campaign_id', id).order('order_index');
    if (items?.length) {
      await supabase.from('checklist_items').insert(
        items.map(i => ({ campaign_id: newCampaign.id, task: i.task, is_done: false, assigned_to: i.assigned_to, order_index: i.order_index }))
      );
    }

    // Copy designs
    const { data: designs } = await supabase.from('campaign_designs').select('*, design_products(*)').eq('campaign_id', id);
    for (const d of designs || []) {
      const { data: newDesign } = await supabase.from('campaign_designs').insert({
        campaign_id: newCampaign.id, name: d.name, description: d.description,
        format: d.format, total_price: d.total_price, cuota: d.cuota,
        designer_notes: d.designer_notes, status: 'pendiente',
      }).select().single();
      if (newDesign && d.design_products?.length) {
        await supabase.from('design_products').insert(
          d.design_products.map(p => ({ design_id: newDesign.id, product_id: p.product_id, quantity: p.quantity, rol: p.rol, notes: p.notes }))
        );
      }
    }

    await logActivity(newCampaign.id, user.id, 'DUPLICATE', `Duplicada de campaña #${id}`);
    return res.status(201).json(parseCampaign(newCampaign));
  }

  return res.status(405).json({ error: 'Método no permitido' });
});

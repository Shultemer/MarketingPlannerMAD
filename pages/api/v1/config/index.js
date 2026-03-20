import { supabase } from '../../../lib/supabase';
import { withAuth } from '../../../lib/auth';

export default withAuth(async function handler(req, res, user) {
  const { action, id } = req.query;

  // ── PREDEFINED DATES ──────────────────────────────────────────
  if (action === 'predefined-dates') {
    if (req.method === 'GET') {
      const { data } = await supabase.from('predefined_dates').select('*').order('month').order('day');
      return res.json(data || []);
    }
    if (req.method === 'POST') {
      const { name, month, day, default_zones, default_channels, suggested_duration_days, campaign_type } = req.body;
      if (!name || !month) return res.status(400).json({ error: 'Nombre y mes requeridos' });
      const { data, error } = await supabase.from('predefined_dates').insert({
        name, month, day: day || null,
        default_zones: default_zones || ['Nacional'],
        default_channels: default_channels || ['facebook', 'instagram'],
        suggested_duration_days: suggested_duration_days || 15,
        campaign_type: campaign_type || 'Fecha Comercial',
      }).select().single();
      if (error) return res.status(500).json({ error: error.message });
      return res.status(201).json(data);
    }
  }

  if (action === 'predefined-dates-update' && id) {
    if (req.method === 'PUT') {
      const updates = {};
      const fields = ['name','month','day','default_zones','default_channels','suggested_duration_days','campaign_type','is_active'];
      fields.forEach(f => { if (req.body[f] !== undefined) updates[f] = req.body[f]; });
      const { data, error } = await supabase.from('predefined_dates').update(updates).eq('id', id).select().single();
      if (error) return res.status(500).json({ error: error.message });
      return res.json(data);
    }
    if (req.method === 'DELETE') {
      await supabase.from('predefined_dates').delete().eq('id', id);
      return res.json({ success: true });
    }
  }

  // ── STATS ─────────────────────────────────────────────────────
  if (action === 'stats') {
    const year = req.query.year || new Date().getFullYear();
    const [{ count: total }, { data: byStatus }, { data: byType }, { count: active }] = await Promise.all([
      supabase.from('campaigns').select('*', { count: 'exact', head: true }).eq('year', year),
      supabase.from('campaigns').select('status').eq('year', year),
      supabase.from('campaigns').select('campaign_type').eq('year', year),
      supabase.from('campaigns').select('*', { count: 'exact', head: true }).eq('status', 'ACTIVA'),
    ]);
    const statusCounts = {};
    (byStatus || []).forEach(r => { statusCounts[r.status] = (statusCounts[r.status] || 0) + 1; });
    const typeCounts = {};
    (byType || []).forEach(r => { typeCounts[r.campaign_type] = (typeCounts[r.campaign_type] || 0) + 1; });
    return res.json({
      year, total: total || 0, active: active || 0,
      by_status: Object.entries(statusCounts).map(([status, n]) => ({ status, n })),
      by_type: Object.entries(typeCounts).map(([campaign_type, n]) => ({ campaign_type, n })),
    });
  }

  // ── SYNC STATUSES (replaces cron — call on app start) ────────
  if (action === 'sync-statuses' && req.method === 'POST') {
    const today = new Date().toISOString().split('T')[0];
    await Promise.all([
      supabase.from('campaigns').update({ status: 'ACTIVA' })
        .lte('start_date', today).gte('end_date', today)
        .not('status', 'in', '("FINALIZADA","ACTIVA","IDEA")')
        .not('start_date', 'is', null),
      supabase.from('campaigns').update({ status: 'FINALIZADA' })
        .lt('end_date', today).neq('status', 'FINALIZADA').not('end_date', 'is', null),
    ]);
    return res.json({ success: true, synced_at: today });
  }

  return res.status(404).json({ error: 'Acción no encontrada' });
});

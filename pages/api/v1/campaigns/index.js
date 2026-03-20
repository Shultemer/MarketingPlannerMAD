import { supabase } from '../../../lib/supabase';
import { withAuth } from '../../../lib/auth';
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
  // GET /api/v1/campaigns
  if (req.method === 'GET') {
    const { year, status, campaign_type, zone, page, limit } = req.query;
    let query = supabase.from('campaigns').select('*');
    if (year) query = query.eq('year', parseInt(year));
    if (status) query = query.eq('status', status);
    if (campaign_type) query = query.eq('campaign_type', campaign_type);
    if (zone) query = query.contains('zones', [zone]);

    // Pagination
    const pageNum = parseInt(page) || 1;
    const pageSize = parseInt(limit) || 200;
    const from = (pageNum - 1) * pageSize;
    query = query.order('start_date', { ascending: true, nullsFirst: false })
                 .order('created_at', { ascending: false })
                 .range(from, from + pageSize - 1);

    const { data, error } = await query;
    if (error) return res.status(500).json({ error: error.message });
    return res.json((data || []).map(parseCampaign));
  }

  // POST /api/v1/campaigns
  if (req.method === 'POST') {
    const { name, description, campaign_type, campaign_objective, status, zones, start_date, end_date, channels } = req.body;
    if (!name) return res.status(400).json({ error: 'Nombre es requerido' });
    if (!campaign_type) return res.status(400).json({ error: 'Tipo de campaña es requerido' });

    const year = start_date ? new Date(start_date).getFullYear() : new Date().getFullYear();
    const slug = slugify(name, { lower: true, strict: true });
    const folder_path = `${year}/${slug}`;

    const { data, error } = await supabase.from('campaigns').insert({
      name, description: description || null,
      campaign_type, campaign_objective: campaign_objective || null,
      status: status || 'IDEA',
      zones: zones || ['Nacional'],
      start_date: start_date || null,
      end_date: end_date || null,
      channels: channels || [],
      folder_path, year,
    }).select().single();

    if (error) return res.status(500).json({ error: error.message });
    await logActivity(data.id, user.id, 'CREATE', `Campaña "${name}" creada`);
    return res.status(201).json(parseCampaign(data));
  }

  return res.status(405).json({ error: 'Método no permitido' });
});

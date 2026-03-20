import { supabase } from '../../../lib/supabase';
import { withAuth } from '../../../lib/auth';

const ZONE_COLORS = { Nacional:'#2E75B6', Costa:'#1B7A4A', Sierra:'#C05000', Amazonia:'#6B3F9E', Guayaquil:'#4A9A6A', Quito:'#4A7AB5', Cuenca:'#9A6A4A' };
const MONTHS = ['Enero','Febrero','Marzo','Abril','Mayo','Junio','Julio','Agosto','Septiembre','Octubre','Noviembre','Diciembre'];

export default withAuth(async function handler(req, res, user) {
  const { action, year: qYear, zone, campaign_type, status, days } = req.query;

  // GET /api/v1/calendar?action=annual
  if (action === 'annual') {
    const year = parseInt(qYear) || new Date().getFullYear();
    const { data: rows } = await supabase.from('campaigns').select('*').eq('year', year).order('start_date', { nullsFirst: false });
    const campaigns = rows || [];
    const annual = MONTHS.map((name, idx) => ({
      month: idx + 1, month_name: name,
      campaigns: campaigns.filter(c => {
        if (!c.start_date) return false;
        return new Date(c.start_date + 'T00:00:00').getMonth() === idx;
      }),
    }));
    return res.json(annual);
  }

  // GET /api/v1/calendar?action=suggestions
  if (action === 'suggestions') {
    const daysAhead = parseInt(days) || 60;
    const today = new Date();
    const future = new Date(today); future.setDate(today.getDate() + daysAhead);
    const todayStr = today.toISOString().split('T')[0];
    const futureStr = future.toISOString().split('T')[0];
    const currentYear = today.getFullYear();

    const { data: predefined } = await supabase.from('predefined_dates').select('*').eq('is_active', true);
    const suggestions = [];

    for (const pd of predefined || []) {
      const month = String(pd.month).padStart(2, '0');
      const day = String(pd.day || 1).padStart(2, '0');
      const checkStr = `${currentYear}-${month}-${day}`;
      if (checkStr < todayStr || checkStr > futureStr) continue;

      const diffDays = Math.round((new Date(checkStr + 'T00:00:00') - today) / 86400000);
      const { data: existing } = await supabase.from('campaigns')
        .select('id').ilike('name', `%${pd.name}%`).eq('year', currentYear).limit(1).single();

      suggestions.push({
        predefined_date: { ...pd },
        date: checkStr, days_away: diffDays,
        campaign_exists: !!existing,
        existing_campaign_id: existing?.id || null,
        urgency: diffDays <= 7 ? 'red' : diffDays <= 15 ? 'orange' : diffDays <= 30 ? 'yellow' : 'blue',
      });
    }
    suggestions.sort((a, b) => a.days_away - b.days_away);
    return res.json(suggestions);
  }

  // GET /api/v1/calendar (monthly FullCalendar view)
  const year = parseInt(qYear) || new Date().getFullYear();
  let query = supabase.from('campaigns').select('*').eq('year', year).not('start_date', 'is', null);
  if (zone)          query = query.contains('zones', [zone]);
  if (campaign_type) query = query.eq('campaign_type', campaign_type);
  if (status)        query = query.eq('status', status);
  query = query.order('start_date');

  const { data: campaigns } = await query;
  return res.json((campaigns || []).map(c => {
    const zones = Array.isArray(c.zones) ? c.zones : ['Nacional'];
    const color = ZONE_COLORS[zones[0]] || '#2E75B6';
    return {
      id: c.id, title: c.name,
      start: c.start_date, end: c.end_date,
      backgroundColor: color, borderColor: color,
      extendedProps: { campaign_type: c.campaign_type, status: c.status, zones, channels: c.channels || [] },
    };
  }));
});

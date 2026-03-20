import { supabase } from '../../../lib/supabase';
import { withAuth } from '../../../lib/auth';

export default withAuth(async function handler(req, res) {
  const { q } = req.query;
  if (!q || q.trim().length < 2) return res.json({ campaigns: [], assets: [] });

  const term = q.trim();

  const [{ data: campaigns }, { data: assets }] = await Promise.all([
    supabase.from('campaigns').select('id, name, campaign_type, status, start_date, end_date')
      .or(`name.ilike.%${term}%,description.ilike.%${term}%,campaign_type.ilike.%${term}%`)
      .limit(8),
    supabase.from('campaign_assets').select('id, filename, label, display_name, file_type, campaign_id')
      .or(`filename.ilike.%${term}%,label.ilike.%${term}%`)
      .limit(5),
  ]);

  return res.json({ campaigns: campaigns || [], assets: assets || [] });
});

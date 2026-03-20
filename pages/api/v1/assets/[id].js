import { supabase } from '../../../../lib/supabase';
import { withAuth } from '../../../../lib/auth';

export default withAuth(async function handler(req, res) {
  const { id } = req.query;

  if (req.method === 'PUT') {
    const { label, channel, asset_category, display_name } = req.body;
    const updates = {};
    if (label !== undefined)          updates.label = label;
    if (channel !== undefined)        updates.channel = channel;
    if (asset_category !== undefined) updates.asset_category = asset_category;
    if (display_name !== undefined)   updates.display_name = display_name;
    const { data, error } = await supabase.from('campaign_assets').update(updates).eq('id', id).select().single();
    if (error) return res.status(500).json({ error: error.message });
    return res.json(data);
  }

  if (req.method === 'DELETE') {
    const { data: asset } = await supabase.from('campaign_assets').select('file_path, filename').eq('id', id).single();
    if (!asset) return res.status(404).json({ error: 'Archivo no encontrado' });

    // Delete from Supabase Storage if it's a storage URL
    if (asset.file_path && asset.file_path.includes('campaign-files')) {
      const storagePath = asset.file_path.split('/campaign-files/')[1];
      if (storagePath) {
        await supabase.storage.from('campaign-files').remove([storagePath]);
      }
    }

    await supabase.from('campaign_assets').delete().eq('id', id);
    return res.json({ success: true });
  }

  return res.status(405).json({ error: 'Método no permitido' });
});

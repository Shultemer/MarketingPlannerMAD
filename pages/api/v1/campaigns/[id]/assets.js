import { supabase } from '../../../../lib/supabase';
import { withAuth } from '../../../../lib/auth';
import formidable from 'formidable';
import fs from 'fs';
import path from 'path';

export const config = { api: { bodyParser: false } };

const ALLOWED_MIME = [
  'image/jpeg','image/png','image/webp','image/gif','image/svg+xml',
  'video/mp4','video/quicktime','video/avi',
  'application/pdf',
  'application/vnd.ms-excel',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
];

export default withAuth(async function handler(req, res, user) {
  const { id: campaignId } = req.query;

  // GET - list assets for campaign
  if (req.method === 'GET') {
    const { data, error } = await supabase
      .from('campaign_assets').select('*')
      .eq('campaign_id', campaignId)
      .order('uploaded_at', { ascending: false });
    if (error) return res.status(500).json({ error: error.message });
    return res.json(data || []);
  }

  // POST - upload a file to Supabase Storage
  if (req.method === 'POST') {
    const { data: campaign } = await supabase.from('campaigns').select('folder_path,name').eq('id', campaignId).single();
    if (!campaign) return res.status(404).json({ error: 'Campaña no encontrada' });

    const form = formidable({ maxFileSize: 50 * 1024 * 1024 });
    const [fields, files] = await form.parse(req);
    const file = Array.isArray(files.file) ? files.file[0] : files.file;
    if (!file) return res.status(400).json({ error: 'No se recibió archivo' });

    // Validate MIME type — fix for upload-without-extension-validation bug
    if (!ALLOWED_MIME.includes(file.mimetype)) {
      return res.status(400).json({ error: `Tipo de archivo no permitido: ${file.mimetype}` });
    }

    const ext = path.extname(file.originalFilename || '').toLowerCase();
    const safeName = `${Date.now()}-${(file.originalFilename || 'file').replace(/\s/g, '_')}`;
    const storagePath = `campaigns/${campaign.folder_path || campaignId}/${safeName}`;

    // Upload to Supabase Storage bucket "campaign-files"
    const fileBuffer = fs.readFileSync(file.filepath);
    const { error: uploadError } = await supabase.storage
      .from('campaign-files')
      .upload(storagePath, fileBuffer, { contentType: file.mimetype, upsert: false });

    if (uploadError) return res.status(500).json({ error: 'Error subiendo archivo: ' + uploadError.message });

    // Get public URL
    const { data: urlData } = supabase.storage.from('campaign-files').getPublicUrl(storagePath);

    // Determine file type
    let file_type = 'text';
    if (file.mimetype.startsWith('image/')) file_type = 'image';
    else if (file.mimetype.startsWith('video/')) file_type = 'video';
    else if (file.mimetype === 'application/pdf') file_type = 'pdf';

    const asset_category = (Array.isArray(fields.asset_category) ? fields.asset_category[0] : fields.asset_category) || 'referencia';
    const label = (Array.isArray(fields.label) ? fields.label[0] : fields.label) || file.originalFilename;

    const { data: asset, error: dbError } = await supabase.from('campaign_assets').insert({
      campaign_id: campaignId,
      filename: file.originalFilename,
      file_path: urlData.publicUrl,
      file_type,
      channel: (Array.isArray(fields.channel) ? fields.channel[0] : fields.channel) || 'general',
      label,
      file_size_kb: Math.round(file.size / 1024),
      asset_category,
    }).select().single();

    if (dbError) return res.status(500).json({ error: dbError.message });
    return res.status(201).json(asset);
  }

  return res.status(405).json({ error: 'Método no permitido' });
});

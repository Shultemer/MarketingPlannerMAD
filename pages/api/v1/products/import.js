import { supabase } from '../../../../lib/supabase';
import { withAuth } from '../../../../lib/auth';
import formidable from 'formidable';

export const config = { api: { bodyParser: false } };

const CONVENTION_COLS = [
  'FCME','CREDITO DIRECTO BANCO SOLIDARIO','UPHONE',
  'CREDITO DIRECTO PROJEX-BANCO ATLANTIDA','EFECTIVO',
  'Tarjeta de Credito','CashPayment','FCME PRENDARIO',
  'CORPORACION FAMILIA','ISSFA','ISSPOL',
  'ALFIN EFECTIVO','ALFIN TARJETA DE CREDITO1',
];

function detectCategory(name) {
  const u = (name || '').toUpperCase();
  if (u.includes('REFRIGER'))     return 'Refrigeradoras';
  if (u.includes('LAVADORA'))     return 'Lavadoras';
  if (u.includes('COCINA') || (u.includes('HORNO') && !u.includes('MICROON'))) return 'Cocinas y Hornos';
  if (u.includes('TV') || u.includes('TELEVISOR') || u.includes('SMART TV'))   return 'Televisores';
  if (u.includes('LAPTOP') || u.includes('COMPUTADOR') || u.includes('PC '))   return 'Computadores';
  if (u.includes('IMPRESORA'))    return 'Impresoras';
  if (u.includes('MOTO') && !u.includes('MICROMOTOR')) return 'Motos';
  if (u.includes('AIRE ') || u.includes('SPLIT'))      return 'Aires Acondicionados';
  if (u.includes('CELULAR') || u.includes('IPHONE') || u.includes('XIAOMI') || u.includes('SAMSUNG G')) return 'Celulares';
  if (u.includes('CONGELADOR'))   return 'Congeladores';
  if (u.includes('MICROONDA'))    return 'Microondas';
  if (u.includes('LICUADORA') || u.includes('FREIDORA')) return 'Pequeños Electrodomésticos';
  if (u.includes('TABLET') || u.includes('IPAD'))       return 'Tablets';
  if (u.includes('AUDIFONO') || u.includes('PARLANTE')) return 'Audio';
  return 'General';
}

export default withAuth(async function handler(req, res, user) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Método no permitido' });

  const form = formidable({ maxFileSize: 20 * 1024 * 1024 });
  const [, files] = await form.parse(req);
  const file = Array.isArray(files.file) ? files.file[0] : files.file;
  if (!file) return res.status(400).json({ error: 'No se recibió archivo' });

  let XLSX;
  try { XLSX = require('xlsx'); } catch {
    return res.status(500).json({ error: 'xlsx no instalado. Ejecuta npm install' });
  }

  let rows;
  try {
    const wb = XLSX.readFile(file.filepath);
    const ws = wb.Sheets[wb.SheetNames[0]];
    rows = XLSX.utils.sheet_to_json(ws, { defval: null });
  } catch (e) {
    return res.status(400).json({ error: 'Archivo Excel inválido: ' + e.message });
  }

  // FIX: detect duplicate SKUs within the same Excel file before processing
  const skusSeen = new Map();
  const duplicatesInFile = [];
  rows.forEach((row, idx) => {
    const sku = String(row['Sku'] || row['SKU'] || '').trim();
    if (sku) {
      if (skusSeen.has(sku)) duplicatesInFile.push({ sku, rows: [skusSeen.get(sku) + 2, idx + 2] });
      else skusSeen.set(sku, idx);
    }
  });

  let imported = 0, updated = 0, errors = 0;
  const catCounts = {};
  const errorDetails = [];

  // Load existing SKUs from DB for efficient lookup
  const { data: existingProducts } = await supabase.from('products').select('id, sku').not('sku', 'is', null);
  const existingSkuMap = new Map((existingProducts || []).map(p => [p.sku, p.id]));

  for (const row of rows) {
    const activo = String(row['Activo'] || '').toUpperCase().trim();
    if (activo !== 'SI') continue;

    const name = String(row['Descripción'] || row['Descripcion'] || '').trim();
    const sku  = String(row['Sku'] || row['SKU'] || '').trim();
    if (!name) { errors++; errorDetails.push({ name: sku || '(sin nombre)', reason: 'Nombre vacío' }); continue; }

    const price   = parseFloat(row['Precio Base']) || null;
    const taxRate = parseFloat(row['Tasa']) || null;
    const category = detectCategory(name);
    catCounts[category] = (catCounts[category] || 0) + 1;

    const conventions = {};
    for (const col of CONVENTION_COLS) {
      const val = row[col];
      if (val !== null && val !== undefined && val !== '') {
        const num = parseFloat(val);
        if (!isNaN(num) && num > 0) conventions[col] = num;
      }
    }
    const convJson = Object.keys(conventions).length > 0 ? conventions : null;

    try {
      const existingId = sku ? existingSkuMap.get(sku) : null;
      if (existingId) {
        await supabase.from('products').update({ category, price, convention_prices: convJson, tax_rate: taxRate, is_active: true }).eq('id', existingId);
        updated++;
      } else {
        const { data: inserted } = await supabase.from('products').insert({
          name, sku: sku || null, category, price, convention_prices: convJson, tax_rate: taxRate,
        }).select('id, sku').single();
        if (inserted?.sku) existingSkuMap.set(inserted.sku, inserted.id);
        imported++;
      }
    } catch (e) {
      errors++;
      errorDetails.push({ name, reason: e.message });
    }
  }

  return res.json({
    imported, updated, errors,
    total: imported + updated,
    categories: catCounts,
    duplicates_in_file: duplicatesInFile,
    error_details: errorDetails.slice(0, 10),
  });
});

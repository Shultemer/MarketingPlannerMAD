import { supabase } from '../../../lib/supabase';
import { withAuth } from '../../../lib/auth';
import formidable from 'formidable';
import fs from 'fs';

export const config = { api: { bodyParser: true } };

function detectCategory(name) {
  const u = (name || '').toUpperCase();
  if (u.includes('REFRIGER'))                                                   return 'Refrigeradoras';
  if (u.includes('LAVADORA') || u.includes('LAVADO'))                           return 'Lavadoras';
  if (u.includes('COCINA') || (u.includes('HORNO') && !u.includes('MICROON'))) return 'Cocinas y Hornos';
  if (u.includes(' TV') || u.includes('TV ') || u.includes('TELEVISOR') || u.includes('SMART TV')) return 'Televisores';
  if (u.includes('LAPTOP') || u.includes('NOTEBOOK') || u.includes('COMPUTADOR') || u.includes('PC ')) return 'Computadores';
  if (u.includes('IMPRESORA'))                                                  return 'Impresoras';
  if (u.includes('MOTO') && !u.includes('MICROMOTOR'))                         return 'Motos';
  if (u.includes('AIRE ') || u.includes('ACONDICIONADO') || u.includes('SPLIT')) return 'Aires Acondicionados';
  if (u.includes('CELULAR') || u.includes('IPHONE') || u.includes('REDMI') || u.includes('XIAOMI')
      || u.includes('INFINIX') || u.includes('TECNO') || u.includes('HONOR') || u.includes('SAMSUNG G')) return 'Celulares';
  if (u.includes('CONGELADOR'))                                                 return 'Congeladores';
  if (u.includes('MICROONDA'))                                                  return 'Microondas';
  if (u.includes('LICUADORA') || u.includes('BATIDORA') || u.includes('FREIDORA') || u.includes('PLANCHA')) return 'Pequeños Electrodomésticos';
  if (u.includes('LLANTA') || u.includes('NEUMATICO'))                         return 'Llantas';
  if (u.includes('BICICLETA') || u.includes('SCOOTER'))                        return 'Bicicletas y Scooters';
  if (u.includes('CAMA') || u.includes('COLCH') || u.includes('ALMOHADA'))     return 'Muebles Dormitorio';
  if (u.includes('SALA') || u.includes('SOFA') || u.includes('COMEDOR') || u.includes('MESA')) return 'Muebles Sala';
  if (u.includes('SARTEN') || u.includes('SARTÉN') || u.includes('OLLA') || u.includes('WOK')) return 'Utensilios de Cocina';
  if (u.includes('TABLET') || u.includes('IPAD'))                              return 'Tablets';
  if (u.includes('AUDIFONO') || u.includes('PARLANTE') || u.includes('BOCINA')) return 'Audio';
  return 'General';
}

const CONVENTION_COLS = [
  'FCME','CREDITO DIRECTO BANCO SOLIDARIO','UPHONE',
  'CREDITO DIRECTO PROJEX-BANCO ATLANTIDA','EFECTIVO',
  'Tarjeta de Credito','CashPayment','FCME PRENDARIO',
  'CORPORACION FAMILIA','ISSFA','ISSPOL',
  'ALFIN EFECTIVO','ALFIN TARJETA DE CREDITO1',
];

export default withAuth(async function handler(req, res, user) {
  // GET /api/v1/products
  if (req.method === 'GET') {
    const { search, category } = req.query;
    let query = supabase.from('products').select('*').eq('is_active', true);
    if (search) query = query.or(`name.ilike.%${search}%,sku.ilike.%${search}%,category.ilike.%${search}%`);
    if (category) query = query.eq('category', category);
    query = query.order('category').order('name');
    const { data, error } = await query;
    if (error) return res.status(500).json({ error: error.message });
    return res.json(data || []);
  }

  // POST /api/v1/products
  if (req.method === 'POST') {
    const { name, sku, category, description, price } = req.body;
    if (!name) return res.status(400).json({ error: 'Nombre requerido' });
    const { data, error } = await supabase.from('products').insert({
      name, sku: sku || null, category: category || null,
      description: description || null, price: price || null,
    }).select().single();
    if (error) return res.status(500).json({ error: error.message });
    return res.status(201).json(data);
  }

  return res.status(405).json({ error: 'Método no permitido' });
});

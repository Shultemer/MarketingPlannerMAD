#!/usr/bin/env node
/**
 * Create Admin User Script
 * Run once after deploying: node scripts/create-admin.js
 * 
 * Requires env vars:
 *   NEXT_PUBLIC_SUPABASE_URL
 *   SUPABASE_SERVICE_ROLE_KEY
 */

require('dotenv').config({ path: '.env.local' });
const { createClient } = require('@supabase/supabase-js');
const bcrypt = require('bcryptjs');
const readline = require('readline');

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
const ask = (q) => new Promise(res => rl.question(q, res));

async function main() {
  console.log('\n╔══════════════════════════════════════╗');
  console.log('║  Marketing Planner — Crear Admin     ║');
  console.log('╚══════════════════════════════════════╝\n');

  const name  = await ask('Nombre completo del admin: ');
  const email = await ask('Email: ');
  const pass  = await ask('Contraseña (mín 8 caracteres): ');

  if (!name || !email || pass.length < 8) {
    console.error('\nError: Todos los campos son requeridos y la contraseña debe tener al menos 8 caracteres.');
    process.exit(1);
  }

  const hashed = bcrypt.hashSync(pass, 12);

  const { data, error } = await supabase.from('team').upsert({
    name, email: email.toLowerCase().trim(),
    password: hashed, role: 'admin', is_active: true,
  }, { onConflict: 'email' }).select('id, name, email, role').single();

  if (error) {
    console.error('\nError:', error.message);
    process.exit(1);
  }

  console.log('\n✅ Admin creado exitosamente:');
  console.log(`   ID:    ${data.id}`);
  console.log(`   Nombre: ${data.name}`);
  console.log(`   Email:  ${data.email}`);
  console.log(`   Rol:    ${data.role}`);
  console.log('\nYa puedes iniciar sesión en tu app.\n');
  rl.close();
}

main().catch(e => { console.error(e); process.exit(1); });

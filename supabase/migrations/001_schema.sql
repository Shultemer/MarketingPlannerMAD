-- ============================================================
-- Marketing Campaign Manager v4.0
-- Supabase Migration — Run once in SQL Editor
-- ============================================================

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ── TEAM ──────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS team (
  id         BIGSERIAL PRIMARY KEY,
  name       TEXT NOT NULL,
  email      TEXT UNIQUE NOT NULL,
  password   TEXT NOT NULL,
  role       TEXT NOT NULL DEFAULT 'editor',
  is_active  BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ── ZONES ─────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS zones (
  id            BIGSERIAL PRIMARY KEY,
  name          TEXT UNIQUE NOT NULL,
  type          TEXT NOT NULL DEFAULT 'region',
  color_hex     TEXT NOT NULL DEFAULT '#2E75B6',
  is_active     BOOLEAN DEFAULT true,
  display_order INT DEFAULT 99
);

-- ── CAMPAIGNS ─────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS campaigns (
  id                 BIGSERIAL PRIMARY KEY,
  name               TEXT NOT NULL,
  description        TEXT,
  campaign_type      TEXT NOT NULL DEFAULT 'Especial',
  campaign_objective TEXT,
  status             TEXT NOT NULL DEFAULT 'IDEA',
  zones              JSONB NOT NULL DEFAULT '["Nacional"]',
  start_date         DATE,
  end_date           DATE,
  channels           JSONB DEFAULT '[]',
  folder_path        TEXT,
  is_predefined      BOOLEAN DEFAULT false,
  parent_id          BIGINT REFERENCES campaigns(id),
  year               INT,
  created_at         TIMESTAMPTZ DEFAULT NOW(),
  updated_at         TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_campaigns_year ON campaigns(year);
CREATE INDEX IF NOT EXISTS idx_campaigns_status ON campaigns(status);
CREATE INDEX IF NOT EXISTS idx_campaigns_year_status ON campaigns(year, status);

-- ── CAMPAIGN ASSETS ───────────────────────────────────────────
CREATE TABLE IF NOT EXISTS campaign_assets (
  id             BIGSERIAL PRIMARY KEY,
  campaign_id    BIGINT NOT NULL REFERENCES campaigns(id) ON DELETE CASCADE,
  filename       TEXT NOT NULL,
  file_path      TEXT NOT NULL,
  file_type      TEXT DEFAULT 'image',
  channel        TEXT DEFAULT 'general',
  label          TEXT,
  display_name   TEXT,
  file_size_kb   INT DEFAULT 0,
  asset_category TEXT DEFAULT 'referencia',
  uploaded_at    TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_assets_campaign ON campaign_assets(campaign_id);

-- ── CHECKLIST ─────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS checklist_items (
  id             BIGSERIAL PRIMARY KEY,
  campaign_id    BIGINT NOT NULL REFERENCES campaigns(id) ON DELETE CASCADE,
  task           TEXT NOT NULL,
  is_done        BOOLEAN DEFAULT false,
  assigned_to    TEXT,
  assigned_to_id BIGINT REFERENCES team(id) ON DELETE SET NULL,
  order_index    INT DEFAULT 0
);

CREATE INDEX IF NOT EXISTS idx_checklist_campaign ON checklist_items(campaign_id);
CREATE INDEX IF NOT EXISTS idx_checklist_assignee ON checklist_items(assigned_to_id);

-- ── CHECKLIST TEMPLATES ───────────────────────────────────────
CREATE TABLE IF NOT EXISTS checklist_templates (
  id                BIGSERIAL PRIMARY KEY,
  name              TEXT NOT NULL,
  campaign_type     TEXT,
  tasks             JSONB NOT NULL DEFAULT '[]',
  suggested_channels JSONB DEFAULT '[]',
  expected_materials JSONB DEFAULT '[]',
  is_default        BOOLEAN DEFAULT false
);

-- ── PREDEFINED DATES ──────────────────────────────────────────
CREATE TABLE IF NOT EXISTS predefined_dates (
  id                      BIGSERIAL PRIMARY KEY,
  name                    TEXT NOT NULL,
  month                   INT NOT NULL,
  day                     INT,
  default_zones           JSONB DEFAULT '["Nacional"]',
  default_channels        JSONB DEFAULT '["facebook","instagram"]',
  suggested_duration_days INT DEFAULT 15,
  campaign_type           TEXT DEFAULT 'Fecha Comercial',
  is_active               BOOLEAN DEFAULT true
);

-- ── PRODUCTS ──────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS products (
  id                BIGSERIAL PRIMARY KEY,
  name              TEXT NOT NULL,
  sku               TEXT,
  category          TEXT,
  description       TEXT,
  price             NUMERIC(12,2),
  tax_rate          NUMERIC(5,2),
  convention_prices JSONB,
  is_active         BOOLEAN DEFAULT true,
  created_at        TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_products_category ON products(category);
CREATE INDEX IF NOT EXISTS idx_products_active ON products(is_active);

-- ── CAMPAIGN PRODUCTS ─────────────────────────────────────────
CREATE TABLE IF NOT EXISTS campaign_products (
  id          BIGSERIAL PRIMARY KEY,
  campaign_id BIGINT NOT NULL REFERENCES campaigns(id) ON DELETE CASCADE,
  product_id  BIGINT NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  promo_price NUMERIC(12,2),
  cuota       TEXT,
  rol         TEXT DEFAULT 'principal',
  promo_notes TEXT,
  notes       TEXT,
  UNIQUE(campaign_id, product_id)
);

-- ── CAMPAIGN DESIGNS ──────────────────────────────────────────
CREATE TABLE IF NOT EXISTS campaign_designs (
  id             BIGSERIAL PRIMARY KEY,
  campaign_id    BIGINT NOT NULL REFERENCES campaigns(id) ON DELETE CASCADE,
  name           TEXT NOT NULL,
  description    TEXT,
  format         TEXT,
  total_price    NUMERIC(12,2),
  cuota          TEXT,
  designer_notes TEXT,
  assigned_to_id BIGINT REFERENCES team(id) ON DELETE SET NULL,
  status         TEXT DEFAULT 'pendiente',
  created_at     TIMESTAMPTZ DEFAULT NOW()
);

-- ── DESIGN PRODUCTS ───────────────────────────────────────────
CREATE TABLE IF NOT EXISTS design_products (
  id         BIGSERIAL PRIMARY KEY,
  design_id  BIGINT NOT NULL REFERENCES campaign_designs(id) ON DELETE CASCADE,
  product_id BIGINT NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  quantity   INT DEFAULT 1,
  rol        TEXT DEFAULT 'principal',
  notes      TEXT
);

-- ── TASK ASSIGNMENTS ──────────────────────────────────────────
CREATE TABLE IF NOT EXISTS task_assignments (
  id                BIGSERIAL PRIMARY KEY,
  checklist_item_id BIGINT REFERENCES checklist_items(id) ON DELETE CASCADE,
  campaign_id       BIGINT REFERENCES campaigns(id) ON DELETE CASCADE,
  assigned_to_id    BIGINT REFERENCES team(id) ON DELETE SET NULL,
  assigned_by_id    BIGINT REFERENCES team(id),
  title             TEXT,
  description       TEXT,
  due_date          DATE,
  status            TEXT DEFAULT 'pendiente',
  created_at        TIMESTAMPTZ DEFAULT NOW(),
  updated_at        TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_tasks_assignee ON task_assignments(assigned_to_id);
CREATE INDEX IF NOT EXISTS idx_tasks_campaign ON task_assignments(campaign_id);

-- ── ACTIVITY LOG ──────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS activity_log (
  id          BIGSERIAL PRIMARY KEY,
  campaign_id BIGINT REFERENCES campaigns(id) ON DELETE CASCADE,
  user_id     BIGINT REFERENCES team(id) ON DELETE SET NULL,
  action      TEXT NOT NULL,
  description TEXT,
  created_at  TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_activity_campaign ON activity_log(campaign_id);

-- ── UPDATED_AT TRIGGER ────────────────────────────────────────
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN NEW.updated_at = NOW(); RETURN NEW; END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS campaigns_updated_at ON campaigns;
CREATE TRIGGER campaigns_updated_at
  BEFORE UPDATE ON campaigns
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

DROP TRIGGER IF EXISTS tasks_updated_at ON task_assignments;
CREATE TRIGGER tasks_updated_at
  BEFORE UPDATE ON task_assignments
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- ── STATUS AUTO-UPDATE FUNCTION ───────────────────────────────
CREATE OR REPLACE FUNCTION sync_campaign_statuses()
RETURNS void AS $$
BEGIN
  UPDATE campaigns
    SET status = 'ACTIVA', updated_at = NOW()
    WHERE start_date <= CURRENT_DATE
      AND end_date >= CURRENT_DATE
      AND status NOT IN ('FINALIZADA','ACTIVA','IDEA')
      AND start_date IS NOT NULL;

  UPDATE campaigns
    SET status = 'FINALIZADA', updated_at = NOW()
    WHERE end_date < CURRENT_DATE
      AND status != 'FINALIZADA'
      AND end_date IS NOT NULL;
END;
$$ LANGUAGE plpgsql;

-- ── ROW LEVEL SECURITY (disable for internal tool) ────────────
-- RLS is disabled since this is an internal tool with its own JWT auth.
-- Re-enable if you expose Supabase keys directly to the frontend.
ALTER TABLE campaigns        DISABLE ROW LEVEL SECURITY;
ALTER TABLE team             DISABLE ROW LEVEL SECURITY;
ALTER TABLE products         DISABLE ROW LEVEL SECURITY;
ALTER TABLE campaign_assets  DISABLE ROW LEVEL SECURITY;
ALTER TABLE checklist_items  DISABLE ROW LEVEL SECURITY;
ALTER TABLE task_assignments DISABLE ROW LEVEL SECURITY;
ALTER TABLE campaign_designs DISABLE ROW LEVEL SECURITY;
ALTER TABLE activity_log     DISABLE ROW LEVEL SECURITY;

-- ── SEED DATA ─────────────────────────────────────────────────
INSERT INTO zones (name, type, color_hex, display_order) VALUES
  ('Nacional',  'region', '#2E75B6', 1),
  ('Costa',     'region', '#1B7A4A', 2),
  ('Sierra',    'region', '#C05000', 3),
  ('Amazonia',  'region', '#6B3F9E', 4),
  ('Guayaquil', 'city',   '#4A9A6A', 5),
  ('Quito',     'city',   '#4A7AB5', 6),
  ('Cuenca',    'city',   '#9A6A4A', 7)
ON CONFLICT (name) DO NOTHING;

INSERT INTO predefined_dates (name, month, day, default_zones, default_channels, suggested_duration_days, campaign_type) VALUES
  ('Regreso a Clases Costa',  1,  5,  '["Costa"]',    '["facebook","instagram","whatsapp"]', 20, 'Fecha Comercial'),
  ('San Valentin',            2,  14, '["Nacional"]', '["facebook","instagram"]',            10, 'Fecha Comercial'),
  ('Dia de la Mujer',         3,  8,  '["Nacional"]', '["facebook","instagram"]',            7,  'Fecha Comercial'),
  ('Mes del Maestro',         4,  1,  '["Nacional"]', '["facebook","instagram","whatsapp"]', 30, 'Fecha Comercial'),
  ('Dia de la Madre',         5,  8,  '["Nacional"]', '["facebook","instagram","whatsapp"]', 15, 'Fecha Comercial'),
  ('Dia del Nino',            6,  1,  '["Nacional"]', '["facebook","instagram"]',            10, 'Fecha Comercial'),
  ('Dia del Padre',           6,  15, '["Nacional"]', '["facebook","instagram","whatsapp"]', 15, 'Fecha Comercial'),
  ('Vacaciones Costa',        7,  1,  '["Costa"]',    '["facebook","instagram"]',            20, 'Fecha Comercial'),
  ('Regreso a Clases Sierra', 8,  1,  '["Sierra"]',   '["facebook","instagram","whatsapp"]', 20, 'Fecha Comercial'),
  ('Independencia Guayaquil', 10, 1,  '["Costa"]',    '["facebook","instagram"]',            10, 'Fecha Comercial'),
  ('Black Friday',            11, 25, '["Nacional"]', '["facebook","instagram","whatsapp"]', 7,  'Fecha Comercial'),
  ('Navidad y Fin de Ano',    12, 5,  '["Nacional"]', '["facebook","instagram","whatsapp"]', 20, 'Fecha Comercial')
ON CONFLICT DO NOTHING;

INSERT INTO checklist_templates (name, campaign_type, tasks, suggested_channels, expected_materials, is_default) VALUES
  ('Meta Ads Completo', NULL,
   '[{"task":"Definir brief y productos a promocionar","order":1},{"task":"Diseno banner Facebook (1200x628px)","order":2},{"task":"Diseno banner Instagram (1080x1080px)","order":3},{"task":"Diseno Stories (1080x1920px)","order":4},{"task":"Escribir copy Facebook","order":5},{"task":"Escribir copy Instagram","order":6},{"task":"Revision y aprobacion de artes","order":7},{"task":"Configurar campana en Meta Ads","order":8},{"task":"Activar campana","order":9}]',
   '["facebook","instagram"]',
   '[{"label":"Banner Facebook","channel":"facebook"},{"label":"Banner Instagram","channel":"instagram"},{"label":"Stories","channel":"instagram"}]',
   true),
  ('WhatsApp Masivo', NULL,
   '[{"task":"Definir mensaje y oferta","order":1},{"task":"Disenar imagen adjunta (800x800px)","order":2},{"task":"Redactar copy del mensaje","order":3},{"task":"Revisar copy y ortografia","order":4},{"task":"Preparar lista de contactos","order":5},{"task":"Enviar campana","order":6},{"task":"Confirmar recepcion con muestra","order":7}]',
   '["whatsapp"]',
   '[{"label":"Imagen WhatsApp","channel":"whatsapp"},{"label":"Copy mensaje","channel":"whatsapp"}]',
   true),
  ('Campana Nacional Completa', NULL,
   '[{"task":"Brief de campana aprobado","order":1},{"task":"Diseno materiales Facebook","order":2},{"task":"Diseno materiales Instagram","order":3},{"task":"Copy WhatsApp redactado","order":4},{"task":"Revision final de todos los materiales","order":5},{"task":"Activar Meta Ads","order":6},{"task":"Enviar WhatsApp masivo","order":7}]',
   '["facebook","instagram","whatsapp"]',
   '[{"label":"Banner Facebook","channel":"facebook"},{"label":"Banner Instagram","channel":"instagram"},{"label":"Copy WhatsApp","channel":"whatsapp"}]',
   false),
  ('Lanzamiento de Producto', NULL,
   '[{"task":"Ficha tecnica del producto lista","order":1},{"task":"Fotografia del producto","order":2},{"task":"Definir precio y oferta","order":3},{"task":"Diseno banners","order":4},{"task":"Copy para todos los canales","order":5},{"task":"Revision final","order":6},{"task":"Activar campana","order":7}]',
   '["facebook","instagram","whatsapp"]',
   '[{"label":"Foto producto","channel":"general"},{"label":"Banner Facebook","channel":"facebook"},{"label":"Post Instagram","channel":"instagram"}]',
   false)
ON CONFLICT DO NOTHING;

-- ── ADMIN USER (change password after first login!) ───────────
-- Password below is bcrypt hash of 'Admin2026!' — CHANGE THIS
-- To generate a new hash: node -e "const b=require('bcryptjs'); console.log(b.hashSync('YourPass',10))"
INSERT INTO team (name, email, password, role) VALUES
  ('Administrador', 'admin@tuempresa.com', '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'admin')
ON CONFLICT (email) DO NOTHING;
-- NOTE: default password above is 'password' — run the CREATE ADMIN script to set a real one

# Marketing Campaign Manager v4.0

Sistema interno de planificación de campañas de marketing.
Stack: Next.js 14 · Supabase (PostgreSQL + Storage) · Vercel

---

## Despliegue inicial (una sola vez)

### 1. Supabase — crear proyecto y base de datos

1. Ir a [supabase.com](https://supabase.com) → New Project
2. Elegir región más cercana (US East o similar)
3. En el proyecto: **SQL Editor** → pegar y ejecutar el contenido de `supabase/migrations/001_schema.sql`
4. En **Storage** → crear un bucket llamado `campaign-files` → marcarlo como **Public**
5. Copiar las credenciales desde **Settings → API**:
   - `URL` → `NEXT_PUBLIC_SUPABASE_URL`
   - `anon public` → `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `service_role secret` → `SUPABASE_SERVICE_ROLE_KEY`

### 2. GitHub — subir el código

```bash
git init
git add .
git commit -m "feat: marketing planner v4.0"
git remote add origin https://github.com/TU_ORG/marketing-planner.git
git push -u origin main
```

### 3. Vercel — conectar y desplegar

1. Ir a [vercel.com](https://vercel.com) → New Project → importar el repo de GitHub
2. En **Environment Variables** agregar:

| Variable | Valor |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | URL de tu proyecto Supabase |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | anon key de Supabase |
| `SUPABASE_SERVICE_ROLE_KEY` | service_role key de Supabase |
| `JWT_SECRET` | String aleatorio de 64+ caracteres |

3. Click **Deploy** — Vercel detecta Next.js automáticamente

> **Generar JWT_SECRET:**
> ```bash
> node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"
> ```

### 4. Crear tu usuario administrador

Una vez desplegado, desde tu máquina local con el `.env.local` configurado:

```bash
npm install
node scripts/create-admin.js
```

Ingresa nombre, email y contraseña cuando lo pida.

---

## Variables de entorno locales (.env.local)

```env
NEXT_PUBLIC_SUPABASE_URL=https://XXXXX.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJ...
SUPABASE_SERVICE_ROLE_KEY=eyJ...
JWT_SECRET=tu-secreto-de-64-caracteres-minimo
```

> Copiar `.env.example` como `.env.local` y completar los valores.

---

## Desarrollo local

```bash
npm install
cp .env.example .env.local   # completar con tus credenciales
npm run dev                   # http://localhost:3000
```

---

## Actualizaciones sin perder datos

Los datos viven en **Supabase**, que es independiente del código.
Actualizar la app no toca la base de datos.

Para cambios de esquema (nuevas columnas o tablas):
1. Escribir el SQL en un nuevo archivo `supabase/migrations/002_....sql`
2. Ejecutarlo en el SQL Editor de Supabase
3. Hacer commit y push → Vercel redespliega automáticamente

---

## Estructura del proyecto

```
marketing-v4/
├── pages/
│   ├── api/v1/          → Endpoints del backend (Next.js API Routes)
│   │   ├── auth/        → Login
│   │   ├── campaigns/   → CRUD campañas + assets + checklist
│   │   ├── products/    → Catálogo + importador Excel
│   │   ├── designs/     → Briefs de diseño
│   │   ├── tasks/       → Asignaciones de tareas
│   │   ├── team/        → Gestión de equipo
│   │   ├── calendar/    → Vista calendario + sugerencias
│   │   ├── config/      → Fechas comerciales + stats
│   │   ├── zones/       → Zonas geográficas
│   │   ├── search/      → Búsqueda full-text
│   │   └── assets/      → Operaciones sobre archivos subidos
│   ├── campaigns/       → Lista, detalle, nuevo, editar
│   ├── index.js         → Dashboard + calendario anual
│   ├── login.js         → Autenticación
│   ├── products.js      → Catálogo de productos
│   ├── tasks.js         → Mis tareas
│   ├── checklists.js    → Checklists por campaña
│   ├── materials.js     → Galería de materiales
│   └── settings.js      → Configuración del sistema
├── components/
│   ├── Layout.js        → Sidebar + topbar
│   └── Logo.js
├── lib/
│   ├── api.js           → Cliente axios frontend
│   ├── auth.js          → Middleware JWT (withAuth, withAdmin)
│   ├── supabase.js      → Cliente Supabase server-side
│   └── UserContext.js   → Estado de usuario/rol en frontend
├── supabase/
│   └── migrations/
│       └── 001_schema.sql → Esquema completo PostgreSQL
├── scripts/
│   └── create-admin.js  → Crear primer admin
└── styles/globals.css
```

---

## Seguridad implementada (v4.0)

- ✅ JWT verificado en **todas** las rutas API mediante `withAuth()`
- ✅ Un solo `JWT_SECRET` en variable de entorno (no hardcodeado)
- ✅ Validación de tipo MIME en uploads (whitelist)
- ✅ Permisos de rol verificados en servidor, no solo en UI
- ✅ Soft delete de usuarios y productos (sin pérdida de datos)
- ✅ Sin credenciales por defecto visibles en frontend
- ✅ Archivos almacenados en Supabase Storage (no en disco local)
- ✅ Índices en columnas de búsqueda frecuente (year, status, campaign_id)
- ✅ Single-query para tareas pendientes (reemplaza N+1 loop)
- ✅ Detección de SKUs duplicados en importador Excel
- ✅ Log de actividad por campaña

---

## Usuarios y roles

Los usuarios **solo se crean internamente** por el administrador desde Configuración → Equipo.
No existe registro público.

| Rol | Puede |
|---|---|
| `admin` | Todo |
| `planificador` | Crear/editar campañas, asignar tareas |
| `editor` | Editar campañas, subir materiales |
| `diseñador` | Ver campañas, subir materiales, ver sus tareas |
"# MarketingPlannerMAD" 

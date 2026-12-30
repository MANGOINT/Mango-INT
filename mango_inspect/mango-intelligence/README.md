# Mango Intelligence

Aplicación Next.js instalable (PWA) para administrar negocios con autenticación Supabase.

## Requisitos
- Node.js 20+
- Proyecto Supabase con las tablas `profiles`, `businesses` y `audit_logs` y RLS configurado.

## Variables de entorno
Copiar `.env.example` a `.env.local` y completar:
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`

No incluir nunca claves `service_role` o secret keys en el navegador.

## Desarrollo
```bash
npm install
npm run dev
```

## Producción
```bash
npm run build
npm start
```

## Instalar en iPhone
Abrir la URL HTTPS en Safari → Compartir → Añadir a pantalla de inicio.

## Roles y seguridad
Los permisos no se confían al cliente: `profiles.role` y las políticas RLS de Supabase son la autoridad. El rol `gm` puede consultar todos los negocios, usuarios y auditoría; los usuarios estándar quedan limitados por `owner_id`.

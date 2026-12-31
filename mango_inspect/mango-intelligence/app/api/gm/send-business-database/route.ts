import { createClient } from '@supabase/supabase-js';
import { NextResponse } from 'next/server';

export const runtime = 'nodejs';

type BusinessRow = {
  id: string;
  owner_id: string;
  name: string;
  representative_name: string | null;
  contact_phone: string | null;
  categories: string[] | null;
  address: string | null;
  description: string | null;
  interested_in_app: boolean | null;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
};

function csvCell(value: unknown) {
  let text = value == null ? '' : String(value);
  if (/^[=+@\-\t\r]/.test(text)) text = "'" + text;
  return '"' + text.replace(/"/g, '""') + '"';
}

export async function POST(request: Request) {
  try {
    const authorization = request.headers.get('authorization') || '';
    const token = authorization.startsWith('Bearer ') ? authorization.slice(7) : '';
    if (!token) return NextResponse.json({ error: 'Sesión no válida. Volvé a ingresar.' }, { status: 401 });

    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
    if (!supabaseUrl || !supabaseKey) {
      return NextResponse.json({ error: 'Falta la configuración de conexión con Supabase en el servidor.' }, { status: 503 });
    }
    const supabase = createClient(supabaseUrl, supabaseKey, {
      auth: { persistSession: false, autoRefreshToken: false },
      global: { headers: { Authorization: authorization } }
    });

    const { data: authData, error: authError } = await supabase.auth.getUser(token);
    if (authError || !authData.user) {
      return NextResponse.json({ error: 'No se pudo validar tu sesión. Volvé a ingresar.' }, { status: 401 });
    }

    const { data: profile, error: profileError } = await supabase
      .from('profiles')
      .select('email,role')
      .eq('id', authData.user.id)
      .single();
    if (profileError || profile?.role !== 'gm' || !profile.email) {
      return NextResponse.json({ error: 'Esta función está disponible únicamente para el administrador GM.' }, { status: 403 });
    }

    const resendApiKey = process.env.RESEND_API_KEY;
    const mailFrom = process.env.MANGO_MAIL_FROM;
    if (!resendApiKey || !mailFrom) {
      return NextResponse.json({
        error: 'La función está preparada, pero falta configurar RESEND_API_KEY y MANGO_MAIL_FROM en las variables de entorno de Vercel.'
      }, { status: 503 });
    }

    const allBusinesses: BusinessRow[] = [];
    const pageSize = 1000;
    for (let offset = 0; ; offset += pageSize) {
      const { data, error } = await supabase
        .from('businesses')
        .select('id,owner_id,name,representative_name,contact_phone,categories,address,description,interested_in_app,created_at,updated_at,deleted_at')
        .order('name', { ascending: true })
        .range(offset, offset + pageSize - 1);
      if (error) {
        return NextResponse.json({ error: 'No se pudo leer la base completa de comercios: ' + error.message }, { status: 500 });
      }
      const batch = (data || []) as BusinessRow[];
      allBusinesses.push(...batch);
      if (batch.length < pageSize) break;
      if (allBusinesses.length > 100000) {
        return NextResponse.json({ error: 'La exportación supera el límite de seguridad de 100.000 registros.' }, { status: 413 });
      }
    }

    const rows = allBusinesses.flatMap(business => {
      const categories = business.categories?.length ? business.categories : ['Sin rubro'];
      return categories.map(category => [
        category,
        business.name,
        business.representative_name,
        business.contact_phone,
        business.address,
        business.description,
        business.interested_in_app === true ? 'Interesado' : business.interested_in_app === false ? 'No interesado' : 'Pendiente',
        business.deleted_at ? 'Eliminado' : 'Activo',
        business.created_at,
        business.updated_at,
        business.deleted_at,
        business.id,
        business.owner_id
      ]);
    });
    const headers = ['Rubro','Nombre del comercio','Representante','Teléfono','Dirección','Observaciones','Interés en Mango','Estado','Fecha de alta','Última actualización','Fecha de eliminación','ID del comercio','ID del propietario'];
    const csv = '\uFEFF' + [headers, ...rows].map(row => row.map(csvCell).join(',')).join('\r\n');
    const attachment = Buffer.from(csv, 'utf8').toString('base64');
    if (Buffer.byteLength(attachment, 'utf8') > 24 * 1024 * 1024) {
      return NextResponse.json({ error: 'El archivo es demasiado grande para enviarlo por correo. Dividí la exportación o descargala desde una función de archivos.' }, { status: 413 });
    }

    const grouped = new Map<string, number>();
    for (const business of allBusinesses) {
      for (const category of (business.categories?.length ? business.categories : ['Sin rubro'])) {
        grouped.set(category, (grouped.get(category) || 0) + 1);
      }
    }
    const summary = [...grouped.entries()].sort(([a], [b]) => a.localeCompare(b, 'es'));
    const summaryHtml = summary.length
      ? '<ul>' + summary.map(([category, count]) => '<li>' + category.replace(/[&<>"]/g, '') + ': ' + count + '</li>').join('') + '</ul>'
      : '<p>No hay comercios registrados.</p>';

    const mailResponse = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: 'Bearer ' + resendApiKey,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        from: mailFrom,
        to: [profile.email],
        subject: 'Mango Intelligence · Base completa de comercios',
        html: '<h2>Base de datos de Mango Intelligence</h2><p>Se adjunta la base completa, organizada por rubro. Un comercio asociado a más de un rubro aparece en cada categoría correspondiente.</p><p><strong>Comercios únicos:</strong> ' + allBusinesses.length + '</p><h3>Resumen por rubro</h3>' + summaryHtml,
        attachments: [{ filename: 'mango-comercios-por-rubro.csv', content: attachment }]
      })
    });
    if (!mailResponse.ok) {
      const details = await mailResponse.text();
      return NextResponse.json({ error: 'El servicio de correo rechazó el envío. Revisá el remitente verificado y la configuración de Resend.', details: details.slice(0, 500) }, { status: 502 });
    }

    return NextResponse.json({ success: true, recipient: profile.email, businessCount: allBusinesses.length });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Error inesperado.';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

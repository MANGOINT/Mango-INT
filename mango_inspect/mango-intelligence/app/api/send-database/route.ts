import { createClient } from '@supabase/supabase-js';
import { NextRequest, NextResponse } from 'next/server';

export const runtime = 'nodejs';

const GM_ACCOUNT_EMAIL = 'nickasscomer@outlook.com';
const DATABASE_RECIPIENT = 'Nicojaviasis@hotmail.com';
const HEADERS = ['ID del comercio', 'Nombre del local', 'Representante', 'Teléfono', 'Rubro', 'Dirección', 'Interés en Mango', 'Estado', 'Observaciones', 'Fecha de registro', 'Última actualización', 'Fecha de eliminación', 'ID del propietario'];

function xmlEscape(value: unknown) {
  return String(value ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&apos;');
}
function columnName(index: number) {
  let n = index + 1, out = '';
  while (n > 0) { const rem = (n - 1) % 26; out = String.fromCharCode(65 + rem) + out; n = Math.floor((n - 1) / 26); }
  return out;
}
function worksheetXml(rows: unknown[][]) {
  const rowXml = rows.map((row, rowIndex) => {
    const cells = row.map((value, colIndex) => {
      const ref = `${columnName(colIndex)}${rowIndex + 1}`;
      return `<c r="${ref}" t="inlineStr"><is><t xml:space="preserve">${xmlEscape(value)}</t></is></c>`;
    }).join('');
    return `<row r="${rowIndex + 1}">${cells}</row>`;
  }).join('');
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetViews><sheetView workbookViewId="0"/></sheetViews><sheetFormatPr defaultRowHeight="18"/><sheetData>${rowXml}</sheetData><autoFilter ref="A1:M${rows.length}"/></worksheet>`;
}
function crc32(data: Buffer) {
  let crc = 0xffffffff;
  for (const byte of data) {
    crc ^= byte;
    for (let bit = 0; bit < 8; bit++) crc = (crc >>> 1) ^ ((crc & 1) ? 0xedb88320 : 0);
  }
  return (crc ^ 0xffffffff) >>> 0;
}
function makeZip(files: Array<{ name: string; content: string }>) {
  const localParts: Buffer[] = [], centralParts: Buffer[] = [];
  let offset = 0;
  for (const file of files) {
    const name = Buffer.from(file.name, 'utf8'), data = Buffer.from(file.content, 'utf8'), crc = crc32(data);
    const local = Buffer.alloc(30);
    local.writeUInt32LE(0x04034b50, 0); local.writeUInt16LE(20, 4); local.writeUInt16LE(0, 6);
    local.writeUInt16LE(0, 8); local.writeUInt16LE(0, 10); local.writeUInt16LE(0, 12);
    local.writeUInt32LE(crc, 14); local.writeUInt32LE(data.length, 18); local.writeUInt32LE(data.length, 22);
    local.writeUInt16LE(name.length, 26); local.writeUInt16LE(0, 28);
    localParts.push(local, name, data);
    const central = Buffer.alloc(46);
    central.writeUInt32LE(0x02014b50, 0); central.writeUInt16LE(20, 4); central.writeUInt16LE(20, 6);
    central.writeUInt16LE(0, 8); central.writeUInt16LE(0, 10); central.writeUInt16LE(0, 12); central.writeUInt16LE(0, 14);
    central.writeUInt32LE(crc, 16); central.writeUInt32LE(data.length, 20); central.writeUInt32LE(data.length, 24);
    central.writeUInt16LE(name.length, 28); central.writeUInt16LE(0, 30); central.writeUInt16LE(0, 32);
    central.writeUInt16LE(0, 34); central.writeUInt16LE(0, 36); central.writeUInt32LE(0, 38); central.writeUInt32LE(offset, 42);
    centralParts.push(central, name);
    offset += local.length + name.length + data.length;
  }
  const centralSize = centralParts.reduce((sum, part) => sum + part.length, 0);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0); end.writeUInt16LE(0, 4); end.writeUInt16LE(0, 6);
  end.writeUInt16LE(files.length, 8); end.writeUInt16LE(files.length, 10);
  end.writeUInt32LE(centralSize, 12); end.writeUInt32LE(offset, 16); end.writeUInt16LE(0, 20);
  return Buffer.concat([...localParts, ...centralParts, end]);
}
function buildWorkbook(businesses: any[]) {
  const rows: unknown[][] = [HEADERS];
  for (const b of businesses) {
    const categories = Array.isArray(b.categories) && b.categories.length ? b.categories : ['Sin rubro'];
    for (const category of categories) {
      rows.push([
        b.id, b.name, b.representative_name || '', b.contact_phone || '', category, b.address || '',
        b.interested_in_app === true ? 'Sí' : b.interested_in_app === false ? 'No' : 'Pendiente',
        b.deleted_at ? 'Eliminado' : 'Activo', b.description || '',
        b.created_at ? new Date(b.created_at).toLocaleString('es-AR', { timeZone: 'America/Argentina/Buenos_Aires' }) : '',
        b.updated_at ? new Date(b.updated_at).toLocaleString('es-AR', { timeZone: 'America/Argentina/Buenos_Aires' }) : '',
        b.deleted_at ? new Date(b.deleted_at).toLocaleString('es-AR', { timeZone: 'America/Argentina/Buenos_Aires' }) : '',
        b.owner_id || ''
      ]);
    }
  }
  return { bytes: makeZip([
    { name: '[Content_Types].xml', content: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/></Types>' },
    { name: '_rels/.rels', content: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>' },
    { name: 'xl/workbook.xml', content: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="Base de datos" sheetId="1" r:id="rId1"/></sheets></workbook>' },
    { name: 'xl/_rels/workbook.xml.rels', content: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/></Relationships>' },
    { name: 'xl/worksheets/sheet1.xml', content: worksheetXml(rows) }
  ]), rowCount: rows.length - 1 };
}

export async function POST(request: NextRequest) {
  try {
    const authorization = request.headers.get('authorization') || '';
    const token = authorization.startsWith('Bearer ') ? authorization.slice(7) : '';
    if (!token) return NextResponse.json({ error: 'Sesión no válida. Volvé a iniciar sesión.' }, { status: 401 });

    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    if (!supabaseUrl || !supabaseKey) throw new Error('Falta configurar la conexión con Supabase en el servidor.');
    const db = createClient(supabaseUrl, supabaseKey, { auth: { persistSession: false, autoRefreshToken: false }, global: { headers: { Authorization: `Bearer ${token}` } } });
    const { data: authData, error: authError } = await db.auth.getUser(token);
    if (authError || !authData.user) return NextResponse.json({ error: 'No se pudo validar tu sesión.' }, { status: 401 });

    const { data: profile, error: profileError } = await db.from('profiles').select('id,email,role').eq('id', authData.user.id).single();
    if (profileError || profile?.role !== 'gm' || String(profile.email || '').toLowerCase() !== GM_ACCOUNT_EMAIL) {
      return NextResponse.json({ error: 'Esta función está reservada exclusivamente a la cuenta administradora GM.' }, { status: 403 });
    }

    const allBusinesses: any[] = [];
    const pageSize = 1000;
    for (let offset = 0; ; offset += pageSize) {
      const { data, error } = await db.from('businesses')
        .select('id,owner_id,name,description,representative_name,contact_phone,categories,address,interested_in_app,created_at,updated_at,deleted_at')
        .order('created_at', { ascending: true }).range(offset, offset + pageSize - 1);
      if (error) throw error;
      allBusinesses.push(...(data || []));
      if (!data || data.length < pageSize) break;
    }

    const { bytes, rowCount } = buildWorkbook(allBusinesses);
    const apiKey = process.env.RESEND_API_KEY;
    const from = process.env.MANGO_MAIL_FROM;
    if (!apiKey || !from) throw new Error('Faltan RESEND_API_KEY o MANGO_MAIL_FROM en las variables de entorno de Vercel.');
    const emailResponse = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from, to: [DATABASE_RECIPIENT],
        subject: 'Mango Intelligence · Base de datos de comercios',
        html: `<p>Se adjunta la base de datos completa de Mango Intelligence en formato Excel.</p><p>Comercios registrados: <strong>${allBusinesses.length}</strong><br/>Filas por rubro en el Excel: <strong>${rowCount}</strong>.</p><p>El archivo incluye registros eliminados, identificados en la columna Estado.</p>`,
        attachments: [{ filename: `mango-base-de-datos-${new Date().toISOString().slice(0,10)}.xlsx`, content: bytes.toString('base64') }]
      })
    });
    if (!emailResponse.ok) {
      const detail = await emailResponse.text();
      console.error('Resend email error:', detail);
      throw new Error('Resend no pudo enviar el correo. Revisá la clave API y el remitente configurado.');
    }
    try {
      await db.from('audit_logs').insert({
        actor_id: authData.user.id, action: 'database_email_sent', entity_type: 'database',
        details: { recipient: DATABASE_RECIPIENT, format: 'xlsx', business_count: allBusinesses.length, row_count: rowCount }
      });
    } catch { /* El correo ya fue enviado; el registro de auditoría no debe alterar el resultado. */ }
    return NextResponse.json({ ok: true, businessCount: allBusinesses.length, rowCount });
  } catch (error) {
    console.error('Database Excel email error:', error);
    return NextResponse.json({ error: error instanceof Error ? error.message : 'No se pudo generar o enviar el Excel.' }, { status: 500 });
  }
}

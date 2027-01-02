import packageJson from '../../../package.json';

export const dynamic = 'force-dynamic';

export async function GET() {
  return Response.json(
    { version: packageJson.version },
    { headers: { 'Cache-Control': 'no-store, max-age=0, must-revalidate' } },
  );
}

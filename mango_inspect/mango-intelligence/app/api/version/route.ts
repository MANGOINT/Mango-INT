import packageJson from '../../../package.json';

export const dynamic = 'force-dynamic';

export async function GET() {
  return Response.json(
    { version: process.env.NEXT_PUBLIC_MANGO_BUILD_VERSION ?? packageJson.version },
    { headers: { 'Cache-Control': 'no-store, max-age=0, must-revalidate' } },
  );
}

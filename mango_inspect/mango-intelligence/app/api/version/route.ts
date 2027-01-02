import packageJson from '../../../package.json';

export const dynamic = 'force-dynamic';

export async function GET() {
  return Response.json(
    { version: process.env.VERCEL_GIT_COMMIT_SHA ?? packageJson.version },
    { headers: { 'Cache-Control': 'no-store, max-age=0, must-revalidate' } },
  );
}

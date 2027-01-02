import type { NextConfig } from 'next';
import packageJson from './package.json';
const nextConfig: NextConfig = {
  poweredByHeader: false,
  env: { NEXT_PUBLIC_MANGO_BUILD_VERSION: process.env.VERCEL_GIT_COMMIT_SHA ?? packageJson.version },
};
export default nextConfig;

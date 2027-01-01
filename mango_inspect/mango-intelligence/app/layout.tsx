import type { Metadata, Viewport } from 'next';
import './globals.css';
import './mobile.css';
import './questionnaires.css';
import RegisterSW from './register-sw';
export const metadata: Metadata = {
  title: 'Mango Intelligence',
  description: 'Centro de inteligencia y gestión de negocios.',
  applicationName: 'Mango Intelligence',
  manifest: '/manifest.webmanifest',
  appleWebApp: { capable: true, statusBarStyle: 'black-translucent', title: 'Mango' },
  formatDetection: { telephone: false },
  icons: { icon: '/icon.svg', apple: '/icon-180.png' }
};
export const viewport: Viewport = { themeColor: '#ff9638', width: 'device-width', initialScale: 1 };
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="es"><body><RegisterSW />{children}</body></html>;
}

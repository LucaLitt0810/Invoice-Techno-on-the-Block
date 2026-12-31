import type { Metadata } from 'next';
import localFont from 'next/font/local';
import { Toaster } from 'react-hot-toast';
import './globals.css';

const inter = localFont({
  src: '../public/fonts/InterVariable.woff2',
  weight: '100 900',
  style: 'normal',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'Techno on the Block — Workspace',
  description: 'Create, manage, and send professional invoices. Track payments and export accounting data.',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="dark">
      <body className={`${inter.className} min-h-screen bg-background text-foreground`}>
        {children}
        <Toaster
          position="top-right"
          gutter={12}
          toastOptions={{
            duration: 4000,
            className: 'totb-toast',
            style: {
              background: '#0a0a0a',
              color: '#ffffff',
              border: '1px solid #262626',
              padding: '14px 16px',
              maxWidth: '420px',
            },
            success: {
              duration: 3000,
              iconTheme: {
                primary: '#ffffff',
                secondary: '#000000',
              },
            },
            error: {
              duration: 4000,
              iconTheme: {
                primary: '#ff0000',
                secondary: '#000000',
              },
            },
          }}
        />
      </body>
    </html>
  );
}

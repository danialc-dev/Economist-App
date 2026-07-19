import type { Metadata, Viewport } from 'next';
import { Geist, Geist_Mono } from "next/font/google";
import './globals.css';
import BottomNav from '@/components/BottomNav';

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

// Configurações de Viewport e Zoom
export const viewport: Viewport = {
  themeColor: '#09090b',
  width: 'device-width',
  initialScale: 1,
  // maximumScale: 1 e userScalable: false SÃO CRUCIAIS PARA O iPHONE!
  // Evita que a tela dê um zoom indesejado ao focar no input de "Lançamento Rápido"
  maximumScale: 1, 
  userScalable: false,
};

// Configurações do PWA e iOS
export const metadata: Metadata = {
  title: 'Economist App',
  description: 'Controle financeiro de atrito zero',
  manifest: '/manifest.json', // Linka o manifesto
  appleWebApp: {
    capable: true, // ESTA É A FLAG QUE REMOVE A BARRA DO SAFARI
    statusBarStyle: 'black-translucent', // Mescla o topo do iPhone com o seu Dark Mode
    title: 'Economist App',
  },
  icons: {
    // Opcional, mas recomendado: força o Apple Touch Icon
    apple: '/icon-512.png',
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR" suppressHydrationWarning className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}>
      <body suppressHydrationWarning className="bg-zinc-950 text-zinc-100 min-h-screen">
        <main className="pb-24">
          {children}
        </main>
        <BottomNav />
      </body>
    </html>
  );
}

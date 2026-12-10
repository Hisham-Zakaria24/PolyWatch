import './globals.css';
import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = {
  title: 'PolyWatch Dashboard',
  description: 'Polyglot uptime & performance monitoring',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <nav className="nav">
          <Link href="/" className="brand">Poly<span>Watch</span></Link>
          <a href="http://localhost:4000/status" target="_blank" rel="noreferrer">Public status page ↗</a>
        </nav>
        <main className="container">{children}</main>
      </body>
    </html>
  );
}

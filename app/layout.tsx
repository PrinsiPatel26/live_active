import './globals.css';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Live Active Visitor',
  description: 'Track active visitors in real time.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}

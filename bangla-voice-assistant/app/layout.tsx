import type { Metadata } from 'next';
import { Hind_Siliguri } from 'next/font/google';
import './globals.css';

const font = Hind_Siliguri({ subsets: ['bengali', 'latin'], weight: ['400', '600'] });
export const metadata: Metadata = { title: 'বাংলা ভয়েস সহকারী' };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <html lang="bn"><body className={`${font.className} bg-slate-950 text-slate-100`}>{children}</body></html>;
}

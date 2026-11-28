import type { Metadata } from 'next';import { EB_Garamond,Figtree } from 'next/font/google';import './globals.css';
const display=EB_Garamond({subsets:['latin'],variable:'--font-serif',weight:['400','500','600'],display:'swap'});const sans=Figtree({subsets:['latin'],variable:'--font-sans',weight:['400','500','600','700'],display:'swap'});
export const metadata:Metadata={title:'SpendDesk — Claude prepares. Humans decide.',description:'A clear place for your team to review requests Claude prepares.'};
export default function RootLayout({children}:{children:React.ReactNode}){return <html lang="en"><body className={`${display.variable} ${sans.variable}`}>{children}</body></html>}

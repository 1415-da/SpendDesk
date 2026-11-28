import { NextRequest, NextResponse } from 'next/server';
export function middleware(req:NextRequest){const p=req.nextUrl.pathname;if(['/dashboard','/settings','/connect'].some(x=>p===x||p.startsWith(x+'/'))&&!req.cookies.has('spenddesk_session'))return NextResponse.redirect(new URL('/login',req.url));return NextResponse.next();}
export const config={matcher:['/dashboard/:path*','/settings/:path*','/connect']};

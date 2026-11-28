'use client';
import Link from 'next/link';import { usePathname } from 'next/navigation';
const items=[{label:'Dashboard',href:'/dashboard',matches:(path:string)=>path.startsWith('/dashboard')},{label:'Connect Claude',href:'/connect',matches:(path:string)=>path==='/connect'},{label:'Settings',href:'/settings',matches:(path:string)=>path==='/settings'}];
export default function AppSidebarNav(){const path=usePathname();return <nav className="app-sidebar-nav">{items.map(item=>{const active=item.matches(path);return <Link key={item.href} href={item.href} aria-current={active?'page':undefined} className={active?'active':''}>{item.label}</Link>})}</nav>}

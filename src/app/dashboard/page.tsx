import Link from 'next/link';
import { Suspense } from 'react';
import { and, desc, eq, gt, isNull, lt, or, sql } from 'drizzle-orm';
import { db } from '@/lib/db';
import { getSession } from '@/lib/auth';
import { requests, alerts } from '@/lib/schema';
import { money } from '@/lib/requests';

const PAGE_SIZE = 25;
const encodeCursor = (createdAt: Date, id: string) => Buffer.from(`${createdAt.toISOString()}|${id}`).toString('base64url');
const decodeCursor = (value?: string) => {
  if (!value) return null;
  try {
    const [date, id] = Buffer.from(value, 'base64url').toString().split('|');
    const createdAt = new Date(date);
    if (!id || !/^[0-9a-f-]{36}$/i.test(id) || Number.isNaN(createdAt.getTime())) return null;
    return { createdAt, id };
  } catch { return null; }
};

type Session=NonNullable<Awaited<ReturnType<typeof getSession>>>;
async function DashboardContent({session,rawCursor}:{session:Session;rawCursor?:string}) {
  if (!db) return <main><h1>Connect your database</h1><p>Set DATABASE_URL and run the migrations to open your workspace.</p></main>;
  const cursor = decodeCursor(rawCursor);
  const where = and(
    eq(requests.workspaceId, session.workspaceId),
    isNull(requests.deletedAt),
    cursor ? or(lt(requests.createdAt, cursor.createdAt), and(eq(requests.createdAt, cursor.createdAt), lt(requests.id, cursor.id))) : undefined,
  );
  const monthStart = new Date(); monthStart.setDate(1); monthStart.setHours(0,0,0,0);
  const [pageRows, summaryRows, alertSummary, alertRows] = await Promise.all([
    db.select().from(requests).where(where).orderBy(desc(requests.createdAt), desc(requests.id)).limit(PAGE_SIZE + 1),
    db.select({
      pendingMinor: sql<number>`coalesce(sum(case when ${requests.status} = 'pending' then ${requests.amountMinor} else 0 end), 0)`,
      flagged: sql<number>`count(*) filter (where coalesce(array_length(${requests.flags}, 1), 0) > 0)`,
      approvedThisMonth: sql<number>`count(*) filter (where ${requests.status} = 'approved' and ${requests.updatedAt} >= ${monthStart})`,
    }).from(requests).where(and(eq(requests.workspaceId, session.workspaceId), isNull(requests.deletedAt))),
    db.select({count:sql<number>`count(*)`}).from(alerts).where(and(eq(alerts.workspaceId, session.workspaceId), isNull(alerts.resolvedAt))),
    db.select().from(alerts).where(and(eq(alerts.workspaceId,session.workspaceId),isNull(alerts.resolvedAt))).limit(4),
  ]);
  const hasMore = pageRows.length > PAGE_SIZE;
  const rows = pageRows.slice(0, PAGE_SIZE);
  const summary = summaryRows[0];
  const kpis = [['Pending value', money(Number(summary?.pendingMinor || 0))], ['Flagged', String(summary?.flagged || 0)], ['Approved this month', String(summary?.approvedThisMonth || 0)], ['Needs attention', String(alertSummary[0]?.count || 0)]];
  const nextCursor = hasMore && rows.length ? encodeCursor(rows[rows.length-1].createdAt, rows[rows.length-1].id) : null;
  return <main className="dashboard-page">
    <header className="dashboard-heading"><div><p className="overline">{session.user.name.split(' ')[0]} · {new Date().toLocaleDateString('en-IN',{weekday:'long',day:'numeric',month:'long'})}</p><h1>Spend, in view.</h1><p>Here’s what’s waiting for your team.</p></div><Link className="pill" href="/dashboard/new">＋ &nbsp; New request</Link></header>
    {rows.length===0&&<section className="card empty-panel"><div><p className="overline">A good first step</p><h2>Nothing waiting on you. Nice.</h2><p>Connect Claude to prepare your first claim or invoice for review.</p></div><Link className="pill" href="/connect">Connect Claude</Link></section>}
    <section className="kpi-grid" aria-label="Spend overview">{kpis.map(([label,value])=><article className="card kpi-card" key={label}><p className="overline">{label}</p><div className="kpi-value">{value}</div></article>)}</section>
    {alertRows.length>0&&<section className="attention-panel"><p className="overline">Needs attention</p>{alertRows.map(alert=><p key={alert.id}>{alert.message}</p>)}</section>}
    <section className="card ledger-card"><header className="ledger-heading"><div><p className="overline">Workspace record</p><h2>Recent requests</h2></div><span className="muted" style={{fontSize:13}}>{rows.length} shown · page size {PAGE_SIZE}</span></header><nav className="request-tabs" aria-label="Request type filter"><span className="selected">All requests</span><span>Expense claims</span><span>Vendor bills</span><span>Purchases</span><span>Cards</span></nav>{rows.length===0?<p className="muted" style={{padding:'26px 0'}}>New requests will appear here when you or Claude adds them.</p>:<div className="editorial-table-wrap"><table className="editorial-table"><thead><tr><th>Request</th><th>Type</th><th>Department</th><th>Status</th><th>Amount</th></tr></thead><tbody>{rows.map(request=><tr key={request.id}><td><Link className="request-title" prefetch href={`/dashboard/requests/${request.id}`}>{request.title}</Link><div className="request-subline">{request.createdVia==='claude'?'From Claude · ':''}{request.flags.length>0?'Flagged for review':''}</div></td><td className="muted">{request.type.replaceAll('_',' ')}</td><td>{request.department||'—'}</td><td><span className={`status ${request.status}`}>{request.status.replace('_',' ')}</span></td><td>{money(request.amountMinor,request.currency)}</td></tr>)}</tbody></table></div>}
      {nextCursor&&<nav className="cursor-pagination" aria-label="Request pages"><Link className="pill secondary" prefetch href={`/dashboard?cursor=${nextCursor}`}>Older requests →</Link></nav>}
    </section>
  </main>;
}

export default async function Dashboard({searchParams}:{searchParams:Promise<{cursor?:string}>}) {
  const [session,params]=await Promise.all([getSession(),searchParams]);
  if(!session)return <main><h1>Connect your database</h1><p>Sign in to open your workspace.</p></main>;
  return <Suspense fallback={<div className="skeleton-block skeleton-table" aria-label="Loading dashboard" aria-busy="true"/>}><DashboardContent session={session} rawCursor={params.cursor}/></Suspense>;
}

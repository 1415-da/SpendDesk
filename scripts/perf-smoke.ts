import { createRequire } from 'node:module';
import { createHash, randomBytes } from 'node:crypto';
import { and, eq } from 'drizzle-orm';
import { neon } from '@neondatabase/serverless';
import { drizzle } from 'drizzle-orm/neon-http';
import * as schema from '../src/lib/schema';

createRequire(import.meta.url)('@next/env').loadEnvConfig(process.cwd());
if (!process.env.DATABASE_URL) throw new Error('DATABASE_URL is required');
const db = drizzle(neon(process.env.DATABASE_URL), {schema});
const [workspace] = await db.select().from(schema.workspaces).limit(1);
const [sampleRequest] = workspace ? await db.select().from(schema.requests).where(eq(schema.requests.workspaceId,workspace.id)).limit(1) : [];
if (!workspace || !sampleRequest) throw new Error('Seed a workspace and at least one request before running this smoke test.');
const token = randomBytes(32).toString('hex');
const tokenHash = createHash('sha256').update(token).digest('hex');
const [member] = await db.select().from(schema.memberships).where(eq(schema.memberships.workspaceId,workspace.id)).limit(1);
if (!member) throw new Error('Workspace has no member');
await db.insert(schema.sessions).values({userId:member.userId,tokenHash,expiresAt:new Date(Date.now()+5*60_000),userAgent:'SpendDesk production smoke test'});
const origin = process.env.PERF_BASE_URL || 'http://127.0.0.1:3000';
const cookie = `spenddesk_session=${token}`;
const headers = {cookie,'user-agent':'SpendDesk production smoke test'};
const measure = async (name:string,url:string,init:RequestInit={}) => {
  const times:number[]=[]; let status=0;
  for(let i=0;i<6;i++) { const start=performance.now(); const response=await fetch(origin+url,{...init,headers:{...headers,...init.headers}}); await response.arrayBuffer(); times.push(performance.now()-start);status=response.status; }
  const warm=times.slice(1).sort((a,b)=>a-b); const median=warm[Math.floor(warm.length/2)];
  console.log(`${name}: status=${status} warm_median_ms=${median.toFixed(1)}`);
};
const rpc = async(name:string,args:Record<string,unknown>)=>fetch(`${origin}/api/mcp?token=${encodeURIComponent(workspace.mcpToken)}`,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({jsonrpc:'2.0',id:name,method:'tools/call',params:{name,arguments:args}})});
const createdIds:string[]=[];
const createArgs={type:'expense_claim',amount:17.25,currency:'INR',department:'Performance smoke test',details:{merchant:'Smoke test',expense_date:new Date().toISOString().slice(0,10),category:'meals',employee_name:'Smoke test'}};
const createOnce=async()=>{const response=await rpc('create_request',createArgs);const body:any=await response.json();const id=body.result?.structuredContent?.id;if(!response.ok||!id||body.result?.isError)throw new Error('MCP create_request failed');createdIds.push(id);};
let loginSessionHash:string|undefined;
const testIp='198.51.100.42';
try {
  await measure('home','/');
  await measure('login page','/login');
  await measure('signup page','/signup');
  const loginHtml=await (await fetch(`${origin}/login`)).text();
  const actionName=loginHtml.match(/name="(\$ACTION_ID_[^"]+)"/)?.[1];
  if(!actionName)throw new Error('Sign-in Server Action was not present in the production form.');
  const form=new FormData();form.set(actionName,'');form.set('email','demo@spenddesk.app');form.set('password',process.env.DEMO_PASSWORD||'Demo@12345');
  const loginStart=performance.now();
  const login=await fetch(`${origin}/login`,{method:'POST',body:form,redirect:'manual',headers:{origin,'x-forwarded-for':testIp,'user-agent':'SpendDesk production smoke test'}});
  const loginCookie=login.headers.get('set-cookie')?.match(/spenddesk_session=([^;]+)/)?.[1];
  if(login.status!==303||!loginCookie||login.headers.get('location')!=='/dashboard')throw new Error(`Sign-in action did not redirect to the dashboard (HTTP ${login.status}).`);
  loginSessionHash=createHash('sha256').update(decodeURIComponent(loginCookie)).digest('hex');
  console.log(`sign in action: status=${login.status} ms=${(performance.now()-loginStart).toFixed(1)}`);
  await measure('authenticated dashboard','/dashboard');
  await measure('connector','/connect');
  await measure('settings','/settings');
  await measure('request detail',`/dashboard/requests/${sampleRequest.id}`);
  await rpc('list_requests',{limit:5});
  const listTimes:number[]=[];let listStatus=0;
  for(let i=0;i<5;i++){const start=performance.now();const response=await rpc('list_requests',{limit:5});await response.arrayBuffer();listStatus=response.status;listTimes.push(performance.now()-start);}
  listTimes.sort((a,b)=>a-b);console.log(`MCP list_requests: status=${listStatus} warm_median_ms=${listTimes[2].toFixed(1)}`);
  await createOnce();
  const createTimes:number[]=[];
  for(let i=0;i<5;i++){const start=performance.now();await createOnce();createTimes.push(performance.now()-start);}
  createTimes.sort((a,b)=>a-b);console.log(`MCP create_request: status=200 warm_median_ms=${createTimes[2].toFixed(1)}`);
} finally {
  for(const id of createdIds)await db.delete(schema.requests).where(and(eq(schema.requests.id,id),eq(schema.requests.workspaceId,workspace.id)));
  await db.delete(schema.sessions).where(eq(schema.sessions.tokenHash,tokenHash));
  if(loginSessionHash)await db.delete(schema.sessions).where(eq(schema.sessions.tokenHash,loginSessionHash));
  await db.delete(schema.authAttempts).where(and(eq(schema.authAttempts.email,'demo@spenddesk.app'),eq(schema.authAttempts.ip,testIp),eq(schema.authAttempts.success,true)));
}

import { cookies, headers } from 'next/headers';
import { createHash, randomBytes } from 'node:crypto';
import bcrypt from 'bcryptjs';
import { and, eq, gt } from 'drizzle-orm';
import { db } from './db';
import { sessions, memberships, users } from './schema';
export const hashToken=(t:string)=>createHash('sha256').update(t).digest('hex');
export async function createSession(userId:string){if(!db) throw new Error('DATABASE_URL is required');const token=randomBytes(32).toString('hex');await db.insert(sessions).values({userId,tokenHash:hashToken(token),expiresAt:new Date(Date.now()+30*864e5),userAgent:(await headers()).get('user-agent')});(await cookies()).set('spenddesk_session',token,{httpOnly:true,secure:process.env.NODE_ENV==='production',sameSite:'lax',path:'/',expires:new Date(Date.now()+30*864e5)});}
export async function getSession(){if(!db)return null;const jar=await cookies(),token=jar.get('spenddesk_session')?.value;if(!token)return null;const [s]=await db.select({id:sessions.id,userId:sessions.userId}).from(sessions).where(and(eq(sessions.tokenHash,hashToken(token)),gt(sessions.expiresAt,new Date()))).limit(1);if(!s)return null;const expiresAt=new Date(Date.now()+30*864e5);await db.update(sessions).set({expiresAt}).where(eq(sessions.id,s.id));jar.set('spenddesk_session',token,{httpOnly:true,secure:process.env.NODE_ENV==='production',sameSite:'lax',path:'/',expires:expiresAt});const [user]=await db.select().from(users).where(eq(users.id,s.userId)).limit(1);const [membership]=await db.select().from(memberships).where(eq(memberships.userId,s.userId)).limit(1);if(!user||!membership)return null;return {user,workspaceId:membership.workspaceId,role:membership.role};}
export async function signOut(){if(db){const jar=await cookies(),token=jar.get('spenddesk_session')?.value;if(token)await db.delete(sessions).where(eq(sessions.tokenHash,hashToken(token)));jar.delete('spenddesk_session');}}
export const hashPassword=(p:string)=>bcrypt.hash(p,12);

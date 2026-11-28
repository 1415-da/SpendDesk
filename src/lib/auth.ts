import { cookies, headers } from 'next/headers';
import { cache } from 'react';
import { createHash, randomBytes } from 'node:crypto';
import bcrypt from 'bcryptjs';
import { and, eq, gt } from 'drizzle-orm';
import { db } from './db';
import { sessions, memberships, users } from './schema';
export const hashToken=(t:string)=>createHash('sha256').update(t).digest('hex');
export async function createSession(userId:string){if(!db) throw new Error('DATABASE_URL is required');const token=randomBytes(32).toString('hex');await db.insert(sessions).values({userId,tokenHash:hashToken(token),expiresAt:new Date(Date.now()+30*864e5),userAgent:(await headers()).get('user-agent')});(await cookies()).set('spenddesk_session',token,{httpOnly:true,secure:process.env.NODE_ENV==='production',sameSite:'lax',path:'/',expires:new Date(Date.now()+30*864e5)});}
export const getSession=cache(async function getSession(){if(!db)return null;const jar=await cookies(),token=jar.get('spenddesk_session')?.value;if(!token)return null;const [session]=await db.select({user:users,workspaceId:memberships.workspaceId,role:memberships.role}).from(sessions).innerJoin(users,eq(sessions.userId,users.id)).innerJoin(memberships,eq(memberships.userId,users.id)).where(and(eq(sessions.tokenHash,hashToken(token)),gt(sessions.expiresAt,new Date()))).limit(1);if(!session)return null;return session;});
export async function signOut(){if(db){const jar=await cookies(),token=jar.get('spenddesk_session')?.value;if(token)await db.delete(sessions).where(eq(sessions.tokenHash,hashToken(token)));jar.delete('spenddesk_session');}}
export const hashPassword=(p:string)=>bcrypt.hash(p,12);

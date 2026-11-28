import { and, eq, isNull, inArray } from 'drizzle-orm';
import { db } from './db';
import { budgets, policyRules, requests } from './schema';
import type { RequestType } from './requests';

export async function evaluateRequest(workspaceId:string,type:RequestType,details:Record<string,unknown>,amountMinor:number,department:string|null){
  if(!db)return [];
  const flags:string[]=[];
  const rules=await db.select().from(policyRules).where(and(eq(policyRules.workspaceId,workspaceId),eq(policyRules.active,true)));
  for(const rule of rules){
    if(rule.appliesToType&&rule.appliesToType!==type)continue;
    if(rule.category&&rule.category!==details.category)continue;
    if(rule.maxAmountMinor!==null&&amountMinor<=rule.maxAmountMinor)continue;
    flags.push(rule.message);
  }
  const configured=await db.select().from(budgets).where(and(eq(budgets.workspaceId,workspaceId),eq(budgets.period,'monthly')));
  const applicable=configured.filter(b=>b.scope==='department'?department===b.scopeValue:b.scope==='category'&&details.category===b.scopeValue);
  if(applicable.length){
    const existing=await db.select().from(requests).where(and(eq(requests.workspaceId,workspaceId),inArray(requests.status,['pending','approved','paid']),isNull(requests.deletedAt)));
    for(const b of applicable){
      const spent=existing.filter(r=>b.scope==='department'?r.department===b.scopeValue:(r.details as Record<string,unknown>).category===b.scopeValue).reduce((n,r)=>n+r.amountMinor,0);
      const remaining=b.limitMinor-spent-amountMinor;
      if(remaining<0)flags.push(`Over budget: ${new Intl.NumberFormat('en-IN',{style:'currency',currency:b.currency}).format(Math.abs(remaining)/100)} over the ${b.scopeValue} monthly limit.`);
    }
  }
  return [...new Set(flags)];
}

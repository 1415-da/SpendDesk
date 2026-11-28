import { unstable_cache } from 'next/cache';
import { and, eq, isNull, inArray, sql } from 'drizzle-orm';
import { db } from './db';
import { budgets, policyRules, requests } from './schema';
import type { RequestType } from './requests';

const readPolicyRules = unstable_cache(async (workspaceId:string) => db
  ? db.select().from(policyRules).where(and(eq(policyRules.workspaceId,workspaceId),eq(policyRules.active,true)))
  : [], ['policy-rules-v1'], {revalidate:300, tags:['policy-rules']});
const readMonthlyBudgets = unstable_cache(async (workspaceId:string) => db
  ? db.select().from(budgets).where(and(eq(budgets.workspaceId,workspaceId),eq(budgets.period,'monthly')))
  : [], ['monthly-budgets-v1'], {revalidate:300, tags:['monthly-budgets']});

export async function evaluateRequest(workspaceId:string,type:RequestType,details:Record<string,unknown>,amountMinor:number,department:string|null){
  if(!db)return [];
  const [rules,configured]=await Promise.all([readPolicyRules(workspaceId),readMonthlyBudgets(workspaceId)]);
  const flags:string[]=[];
  for(const rule of rules){
    if(rule.appliesToType&&rule.appliesToType!==type)continue;
    if(rule.category&&rule.category!==details.category)continue;
    if(rule.maxAmountMinor!==null&&amountMinor<=rule.maxAmountMinor)continue;
    flags.push(rule.message);
  }
  const applicable=configured.filter(b=>b.scope==='department'?department===b.scopeValue:b.scope==='category'&&details.category===b.scopeValue);
  if(applicable.length){
    const totals=await db.select({department:requests.department,category:sql<string|null>`${requests.details}->>'category'`,spent:sql<number>`coalesce(sum(${requests.amountMinor}),0)`})
      .from(requests).where(and(eq(requests.workspaceId,workspaceId),inArray(requests.status,['pending','approved','paid']),isNull(requests.deletedAt)))
      .groupBy(requests.department,sql`${requests.details}->>'category'`);
    for(const b of applicable){
      const spent=totals.filter(row=>b.scope==='department'?row.department===b.scopeValue:row.category===b.scopeValue).reduce((n,row)=>n+Number(row.spent),0);
      const remaining=b.limitMinor-spent-amountMinor;
      if(remaining<0)flags.push(`Over budget: ${new Intl.NumberFormat('en-IN',{style:'currency',currency:b.currency}).format(Math.abs(remaining)/100)} over the ${b.scopeValue} monthly limit.`);
    }
  }
  return [...new Set(flags)];
}

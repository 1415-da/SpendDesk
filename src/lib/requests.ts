import { z } from 'zod';
export const types = ['expense_claim','vendor_bill','purchase_request','card_request'] as const;
export const statuses = ['draft','pending','needs_info','approved','rejected','paid','cancelled'] as const;
const expense = z.object({ merchant:z.string().min(1), expense_date:z.string().min(1), category:z.enum(['travel','meals','software','office','accommodation','marketing','other']), description:z.string().optional(), employee_name:z.string().min(1), employee_email:z.string().email().optional() });
const bill = z.object({ vendor_name:z.string().min(1), invoice_number:z.string().min(1), invoice_date:z.string(), due_date:z.string(), line_items:z.array(z.object({description:z.string().min(1),quantity:z.number().positive(),unit_price:z.number().nonnegative()})).min(1), tax_amount:z.number().nonnegative().optional(), payment_terms:z.string().optional(), notes:z.string().optional() });
const purchase = z.object({ item:z.string().min(1), quantity:z.number().int().positive(), unit_price_estimate:z.number().nonnegative(), justification:z.string().min(1), preferred_vendor:z.string().optional(), needed_by:z.string().optional(), requester_name:z.string().min(1) });
const card = z.object({ purpose:z.string().min(1), vendor_or_service:z.string().min(1), card_kind:z.enum(['virtual','physical']), monthly_limit:z.number().positive(), recurring:z.boolean(), requester_name:z.string().min(1) });
export const detailSchemas = { expense_claim:expense, vendor_bill:bill, purchase_request:purchase, card_request:card };
export type RequestType = typeof types[number];
export function validateDetails(type: RequestType, details: unknown, amountMajor?: number) {
 const parsed = detailSchemas[type].safeParse(details); if(!parsed.success) return {success:false as const,error:parsed.error.issues.map(i=>`${i.path.join('.')}: ${i.message}`).join('; ')};
 if(type==='vendor_bill' && amountMajor!==undefined){const d=parsed.data as z.infer<typeof bill>;const total=d.line_items.reduce((s,i)=>s+i.quantity*i.unit_price,0)+(d.tax_amount??0); if(Math.round(total*100)!==Math.round(amountMajor*100)) return {success:false as const,error:`Invoice total must equal line items plus tax (${total.toFixed(2)}).`};}
 return {success:true as const,data:parsed.data};
}
export const transitions:Record<string,string[]>={draft:['pending'],pending:['approved','rejected','needs_info','cancelled'],needs_info:['pending','cancelled'],approved:['paid','cancelled'],rejected:['pending']};
export function canTransition(from:string,to:string){return transitions[from]?.includes(to)??false;}
export const toMinor=(major:number)=>Math.round(major*100);
export const money=(minor:number,currency='INR')=>new Intl.NumberFormat('en-IN',{style:'currency',currency,maximumFractionDigits:2}).format(minor/100);
export function titleFor(type:RequestType,d:Record<string,unknown>){return type==='expense_claim'?`${d.merchant} · ${d.category}`:type==='vendor_bill'?`${d.vendor_name} · ${d.invoice_number}`:type==='purchase_request'?`${d.quantity} × ${d.item}`:`${d.vendor_or_service} card`}

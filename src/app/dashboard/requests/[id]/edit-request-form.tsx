'use client';
import { useOptimistic } from 'react';
import { editRequestAction } from '@/app/actions';

export default function EditRequestForm({id,title,amount,currency,department,detailsJson}:{id:string;title:string;amount:number;currency:string;department:string;detailsJson:string}) {
  const [saving,setSaving]=useOptimistic(false);
  async function submit(formData:FormData) { setSaving(true); await editRequestAction(formData); }
  return <form action={submit} className="auth-form">
    <input type="hidden" name="id" value={id}/>
    <label>Title<input className="field" name="title" defaultValue={title} required maxLength={180}/></label>
    <div className="form-grid"><label>Amount<input className="field" name="amount" type="number" min="0.01" step="0.01" defaultValue={amount} required/></label><label>Currency<input className="field" name="currency" defaultValue={currency} minLength={3} maxLength={3} required/></label></div>
    <label>Department<input className="field" name="department" defaultValue={department}/></label>
    <label>Request details (JSON)<textarea className="field" name="details" defaultValue={detailsJson} rows={8} required/></label>
    <button className="pill dark" type="submit" disabled={saving}>{saving?'Saving changes…':'Save changes'}</button>
  </form>;
}

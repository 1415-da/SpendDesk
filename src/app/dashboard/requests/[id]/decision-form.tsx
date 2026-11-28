'use client';
import { useOptimistic } from 'react';
import { changeStatusAction } from '@/app/actions';

export default function DecisionForm({id,initialStatus,initialNote,transitions}:{id:string;initialStatus:string;initialNote:string;transitions:string[]}) {
  const [status,setStatus]=useOptimistic(initialStatus);
  const [note,setNote]=useOptimistic(initialNote);
  async function submit(formData:FormData) {
    const nextStatus=formData.get('status');
    const nextNote=String(formData.get('note')||'').trim();
    if(typeof nextStatus==='string')setStatus(nextStatus);
    if(nextNote!==note)setNote(nextNote);
    await changeStatusAction(formData);
  }
  const label=(key:string)=>key.replaceAll('_',' ').replace(/\b\w/g,c=>c.toUpperCase());
  return <form action={submit} className="auth-form">
    <input type="hidden" name="id" value={id}/>
    <p className="overline" aria-live="polite">Current status · {status.replaceAll('_',' ')}</p>
    <label>Manager note<textarea className="field" name="note" defaultValue={note} rows={3}/></label>
    <div className="detail-actions">
      <button type="submit" className="pill secondary">Save note</button>
      {transitions.map(value=><button type="submit" className={`pill ${value==='approved'?'dark':value==='rejected'?'destructive':'secondary'}`} name="status" value={value} key={value}>{value==='needs_info'?'Send back':label(value)}</button>)}
    </div>
  </form>;
}

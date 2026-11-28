'use client';
import { regenerateMcpTokenAction } from '@/app/actions';
export default function RegenerateButton(){return <form action={regenerateMcpTokenAction} onSubmit={e=>{if(!window.confirm('Regenerate this token? Claude will stop connecting until you replace the URL there.'))e.preventDefault()}}><button className="quiet-button" type="submit">Regenerate connector token ↗</button></form>}

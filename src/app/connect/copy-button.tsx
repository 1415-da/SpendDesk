'use client';
import { useState } from 'react';
export default function CopyButton({value,label='Copy'}:{value:string;label?:string}){const [copied,setCopied]=useState(false);return <button type="button" className="pill copy-pill" onClick={async()=>{await navigator.clipboard.writeText(value);setCopied(true);setTimeout(()=>setCopied(false),1800)}}>{copied?'Copied ✓':label}</button>}

import React,{useEffect,useId,useRef} from 'react';
export function Dialog({title,close,children,wide=false}){
 const ref=useRef(null),titleId=useId();
 const closeRef=useRef(close);closeRef.current=close;
 useEffect(()=>{
  const previous=document.activeElement,root=ref.current;
  const focusable=()=>[...root.querySelectorAll('button:not(:disabled),a[href],input:not(:disabled),select:not(:disabled),textarea:not(:disabled),summary,[tabindex="0"]')].filter(e=>e.getClientRects().length);
  root.focus();
  const key=e=>{if(e.key==='Escape'){e.preventDefault();closeRef.current()}else if(e.key==='Tab'){const els=focusable(),first=els[0],last=els.at(-1);if(!first){e.preventDefault();return}if(e.shiftKey&&(document.activeElement===first||document.activeElement===root)){e.preventDefault();last.focus()}else if(!e.shiftKey&&(document.activeElement===last||document.activeElement===root)){e.preventDefault();first.focus()}}};
  const guard=e=>{if(!root.contains(e.target))root.focus()};
  document.addEventListener('keydown',key);document.addEventListener('focusin',guard);
  return()=>{document.removeEventListener('keydown',key);document.removeEventListener('focusin',guard);if(previous?.isConnected)previous.focus()};
 },[]);
 return <div className="dialog-backdrop" onClick={close}><section ref={ref} tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby={titleId} className={'panel dialog'+(wide?' candidate-dialog':'')} onClick={e=>e.stopPropagation()}><h2 id={titleId}>{title}</h2>{children}</section></div>
}

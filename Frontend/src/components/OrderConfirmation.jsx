import {useEffect,useRef,useState} from 'react';

export default function OrderConfirmation({action,onClose,onConfirm}){
 const dialog=useRef(null),[busy,setBusy]=useState(false),[error,setError]=useState('');
 const cancel=action.status==='cancelled';
 const pending=action.status==='pending_payment';
 useEffect(()=>{const element=dialog.current;element.showModal();return()=>element.close();},[]);
 async function confirm(){setBusy(true);setError('');try{await onConfirm(action.order,action.status);onClose();}catch(reason){setError(reason.message);setBusy(false);}}
 return <dialog ref={dialog} onCancel={event=>{if(busy)event.preventDefault();else onClose();}} aria-labelledby="order-confirm-title" aria-describedby="order-confirm-description" className="m-auto w-[calc(100%_-_2rem)] max-w-md rounded-2xl border border-[var(--border)] bg-[var(--surface-raised)] p-0 text-[var(--body)] shadow-2xl backdrop:bg-black/50 backdrop:backdrop-blur-sm">
 <div className="p-6 sm:p-7"><div className={'mb-5 grid h-12 w-12 place-items-center rounded-xl '+(cancel?'bg-[var(--danger)]/10 text-[var(--danger)]':'bg-[var(--accent-text)]/10 text-[var(--accent-text)]')}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="h-6 w-6" aria-hidden="true"><circle cx="12" cy="12" r="9"/>{pending?<path d="M12 7v5l3 2"/>:cancel?<path d="m9 9 6 6m0-6-6 6"/>:<path d="m8 12 3 3 5-6"/>}</svg></div>
 <h2 id="order-confirm-title" className="text-xl font-bold text-[var(--heading)]">{pending?'Set this order to pending?':cancel?'Cancel this order?':'Complete this order?'}</h2><p id="order-confirm-description" className="mt-3 text-sm leading-6 text-[var(--muted)]">{pending?'The order will return to Pending payment. Course access will stay locked until the order is completed.':cancel?'The student will lose access to this course. You can restore access by completing the order later.':'The order will be marked as completed and the student will be able to start learning.'}</p>
 <div className="mt-5 rounded-lg border border-[var(--border)] bg-[var(--surface)] p-4"><p className="text-xs font-bold text-[var(--muted)]">Order #{String(action.order.id).padStart(6,'0')}</p><p className="mt-1 text-sm font-bold text-[var(--heading)]">{action.order.courseTitle}</p><p className="mt-1 text-xs text-[var(--muted)]">{action.order.customerName}</p></div>
 {error&&<p role="alert" className="mt-4 text-sm text-[var(--danger)]">{error}</p>}</div>
 <div className="flex justify-end gap-3 border-t border-[var(--border)] bg-[var(--surface)] px-6 py-4"><button type="button" autoFocus disabled={busy} onClick={onClose} className="rounded-[5px] border border-[var(--border)] px-4 py-2.5 text-sm font-bold disabled:opacity-50">Go back</button><button type="button" disabled={busy} onClick={confirm} className={'rounded-[5px] px-4 py-2.5 text-sm font-bold text-white disabled:opacity-50 '+(cancel?'bg-[var(--danger)]':'bg-[var(--primary-button-bg)]')}>{busy?'Saving…':pending?'Set to pending':cancel?'Cancel order':'Complete order'}</button></div>
 </dialog>;
}

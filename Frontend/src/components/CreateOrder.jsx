import {useEffect,useRef,useState} from 'react';
import {api} from '../services/api.js';

export default function CreateOrder({onCreated}){
 const dialog=useRef(null);
 const [open,setOpen]=useState(false),[search,setSearch]=useState(''),[options,setOptions]=useState({students:[],courses:[]});
 const [accountId,setAccountId]=useState(''),[courseId,setCourseId]=useState(''),[status,setStatus]=useState('pending_payment');
 const [busy,setBusy]=useState(false),[loading,setLoading]=useState(false),[error,setError]=useState('');
 useEffect(()=>{
  if(!open)return;
  const controller=new AbortController();setLoading(true);
  const timer=setTimeout(()=>api.getOrderOptions(search,controller.signal).then(result=>{if(!controller.signal.aborted){setOptions(result);setError('');}}).catch(reason=>{if(!controller.signal.aborted)setError(reason.message);}).finally(()=>{if(!controller.signal.aborted)setLoading(false);}),250);
  return ()=>{clearTimeout(timer);controller.abort();};
 },[open,search]);
 function close(){if(busy)return;dialog.current.close();setOpen(false);}
 async function submit(event){
  event.preventDefault();setBusy(true);setError('');
  try{const result=await api.createManualOrder({accountId:Number(accountId),courseId:Number(courseId),status});dialog.current.close();setOpen(false);onCreated(result.message);}catch(reason){setError(reason.message);}finally{setBusy(false);}
 }
 const selected=options.courses.find(course=>String(course.id)===courseId);
 return <><button type="button" className="float-right rounded-[5px] bg-[var(--primary-button-bg)] px-4 py-2.5 text-sm font-bold text-white" onClick={()=>{setAccountId('');setCourseId('');setSearch('');setError('');setStatus('pending_payment');setOpen(true);dialog.current.showModal();}}>+ Create Order</button>
 <dialog ref={dialog} aria-labelledby="create-order-title" onCancel={event=>{if(busy)event.preventDefault();else setOpen(false);}} className="m-auto w-[calc(100%_-_2rem)] max-w-lg rounded-xl border border-[var(--border)] bg-[var(--surface-raised)] p-6 text-[var(--text)] backdrop:bg-black/50">
 <div className="flex items-center justify-between gap-4"><h2 id="create-order-title" className="text-xl font-bold text-[var(--heading)]">Create Order</h2><button type="button" aria-label="Close" disabled={busy} onClick={close}>×</button></div>
 <form onSubmit={submit} className="mt-5 space-y-4">
 <label className="block text-sm font-bold">Search students<input autoFocus value={search} onChange={event=>{setSearch(event.target.value);setAccountId('');}} placeholder="Name or email" className="brand-input mt-2 w-full px-3 py-2"/></label>
 <label className="block text-sm font-bold">Student *<select required disabled={loading||busy} value={accountId} onChange={event=>setAccountId(event.target.value)} className="brand-input mt-2 w-full px-3 py-2"><option value="">{loading?'Loading…':'Select student'}</option>{options.students.map(student=><option key={student.id} value={student.id}>{student.name} — {student.email}</option>)}</select></label>
 {!loading&&!options.students.length&&<p className="text-sm">No students found. Search by name or email.</p>}
 <label className="block text-sm font-bold">Course *<select required value={courseId} disabled={busy} onChange={event=>setCourseId(event.target.value)} className="brand-input mt-2 w-full px-3 py-2"><option value="">Select course</option>{options.courses.map(course=><option key={course.id} value={course.id}>{course.title}</option>)}</select></label>
 {selected&&<p className="text-sm">Amount: <strong>{selected.pricingModel==='free'?'Free':new Intl.NumberFormat('en-US',{style:'currency',currency:'USD'}).format(selected.price)}</strong></p>}
 <label className="block text-sm font-bold">Status *<select value={status} disabled={busy} onChange={event=>setStatus(event.target.value)} className="brand-input mt-2 w-full px-3 py-2"><option value="pending_payment">Pending payment</option><option value="completed">Completed</option></select></label>
 <p className="text-xs text-[var(--muted)]">Completed grants course access. Pending payment keeps the course locked.</p>
 {error&&<p role="alert" className="text-sm text-[var(--danger)]">{error}</p>}
 <div className="flex justify-end gap-3"><button type="button" disabled={busy} onClick={close} className="rounded-[5px] border border-[var(--border)] px-4 py-2 text-sm">Cancel</button><button disabled={busy||loading||!accountId||!courseId} className="rounded-[5px] bg-[var(--primary-button-bg)] px-4 py-2 text-sm font-bold text-white disabled:opacity-50">{busy?'Creating…':'Create Order'}</button></div>
 </form></dialog></>;
}

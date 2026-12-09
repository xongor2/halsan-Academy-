import { useState } from 'react';
import { Navigate, NavLink, Route, Routes } from 'react-router';
import Header from './Header.jsx';
import StudentDashboard from './StudentDashboard.jsx';
import LearningPage from './LearningPage.jsx';
import CoursePlayerPage from './CoursePlayerPage.jsx';
import ProfilePage from './ProfilePage.jsx';
import LogoutPage from './LogoutPage.jsx';

const links=[['Dashboard','dashboard','M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z'],['My Courses','my-courses','M4 3h16v18H4zM4 17h16'],['My Orders','my-orders','M4 4h16v16H4zM7 8h10M7 12h10M7 16h6'],['My Certificates','my-certificates','M6 3h12v13H6zM9 16v5l3-2 3 2v-5'],['Profile','profile','M4 21a8 8 0 0 1 16 0M12 3a4 4 0 1 0 0 8 4 4 0 0 0 0-8'],['Logout','logout','M9 3H3v18h6M10 12h11m-4-4 4 4-4 4']];
export default function StudentPortal({account,connected,dark,onToggleTheme}) {
  const [open,setOpen]=useState(false);
  const [collapsed,setCollapsed]=useState(false);
  return <div className="min-h-screen bg-[image:var(--page-gradient)] text-[var(--body)]">
    <Header account={account} connected={connected} dark={dark} onToggleTheme={onToggleTheme} onToggleSidebar={()=>setOpen(value=>!value)}/>
    {open&&<button type="button" aria-label="Close navigation" onClick={()=>setOpen(false)} className="fixed inset-0 z-30 bg-black/40 lg:hidden"/>}
    <aside className={`fixed bottom-0 left-0 top-[76px] z-40 border-r border-[var(--border)] bg-[var(--surface-raised)] px-4 py-6 transition-transform ${collapsed?'lg:w-[72px]':'lg:w-[260px]'} w-[260px] ${open?'translate-x-0':'-translate-x-full lg:translate-x-0'}`}>
      <div className="mb-6 flex h-5 items-center justify-between"><p className={'text-[10px] font-bold uppercase tracking-[0.16em] text-[var(--muted)] '+(collapsed?'lg:hidden':'')}>Student Portal</p><button type="button" onClick={()=>setCollapsed(value=>!value)} aria-label={collapsed?'Expand sidebar':'Collapse sidebar'} className="hidden border-0 text-[var(--heading)] lg:block"><svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.7"><path d="M4 6h16M4 12h16M4 18h16"/></svg></button></div>
      <nav aria-label="Student navigation" className="space-y-2">{links.map(([label,slug,path])=><NavLink key={slug} to={'/student/'+slug} end={slug==='dashboard'} title={label} onClick={()=>setOpen(false)} className={({isActive})=>'flex items-center gap-3 rounded-[5px] px-3 py-3 text-sm font-bold '+(collapsed?'lg:justify-center lg:px-0 ':'')+(isActive?'bg-[var(--sidebar-active)] text-white':'text-[var(--muted)] hover:bg-[var(--interactive-hover-bg)] hover:text-[var(--interactive-hover-text)]')}><svg viewBox="0 0 24 24" className="h-5 w-5 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={path}/></svg><span className={collapsed?'lg:hidden':''}>{label}</span></NavLink>)}</nav>
    </aside>
    <div className={'flex min-h-[calc(100vh-76px)] flex-col '+(collapsed?'lg:ml-[72px]':'lg:ml-[260px]')}><main className="mx-auto w-full max-w-[1440px] flex-1 px-5 pb-8 pt-16 sm:px-8 lg:px-10 lg:pt-6"><Routes>
      <Route path="/student/dashboard" element={<StudentDashboard account={account}/>}/>
      <Route path="/student/my-courses" element={<LearningPage/>}/>
      <Route path="/student/my-courses/:slug" element={<CoursePlayerPage/>}/>
      <Route path="/student/my-orders" element={<LearningPage mode="my-orders"/>}/>
      <Route path="/student/my-certificates" element={<section><h1 className="text-3xl font-bold text-[var(--heading)]">My Certificates</h1><p className="mt-6 text-[var(--muted)]">No certificates available yet.</p></section>}/>
      <Route path="/student/profile" element={<ProfilePage user={account} connected={connected}/>}/>
      <Route path="/student/logout" element={<LogoutPage/>}/>
      <Route path="*" element={<Navigate to="/student/dashboard" replace/>}/>
    </Routes></main><footer className="border-t border-[var(--border)] px-8 py-5 text-xs text-[var(--muted)]">halsan Academy</footer></div>
  </div>;
}

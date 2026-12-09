import { Link } from 'react-router';
import { useCart } from '../services/cart.js';
export default function CartLink(){
  const ids=useCart();
  return (
    <Link to="/cart" aria-label={`Cart, ${ids.length} courses`} className="relative inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-[5px] text-[var(--heading)] hover:bg-[var(--surface)]">
      <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <rect x="2" y="4" width="20" height="16" rx="1" />
        <path d="M8 8a4 4 0 0 0 8 0" />
      </svg>
      {ids.length > 0 && <span className="absolute -right-2 -top-2 grid min-w-5 place-items-center rounded-full bg-[var(--primary-button-bg)] px-1 text-[10px] font-bold leading-5 text-white">{ids.length}</span>}
    </Link>
  );
}

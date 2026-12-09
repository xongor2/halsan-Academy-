import { useEffect, useState } from 'react';
const key='midnimo-course-cart';
export function readCart(){
  try {const value=JSON.parse(localStorage.getItem(key)||'[]');return Array.isArray(value)?[...new Set(value.filter(id=>Number.isSafeInteger(id)&&id>0))]:[];}catch{return [];}
}
export function writeCart(ids){
  const clean=[...new Set(ids.filter(id=>Number.isSafeInteger(id)&&id>0))];
  localStorage.setItem(key,JSON.stringify(clean));window.dispatchEvent(new Event('midnimo-cart-changed'));
}
export function useCart(){
  const [ids,setIds]=useState(readCart);
  useEffect(()=>{const update=()=>setIds(readCart());window.addEventListener('storage',update);window.addEventListener('midnimo-cart-changed',update);return()=>{window.removeEventListener('storage',update);window.removeEventListener('midnimo-cart-changed',update);};},[]);
  return ids;
}

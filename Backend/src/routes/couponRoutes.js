import {Router} from 'express';
import pool from '../config/database.js';
import {pageAccess} from '../middleware/adminAccess.js';
export async function ensureCouponSchema(){
 await pool.execute(`CREATE TABLE IF NOT EXISTS coupons(id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,code VARCHAR(40) NOT NULL UNIQUE,discount_type VARCHAR(10) NOT NULL,discount_value DECIMAL(12,2) NOT NULL,starts_at DATETIME NULL,expires_at DATETIME NULL,usage_limit INT UNSIGNED NULL,active BOOLEAN NOT NULL DEFAULT TRUE,created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP)`);
 await pool.execute(`CREATE TABLE IF NOT EXISTS coupon_redemptions(order_id INT UNSIGNED PRIMARY KEY,coupon_id INT UNSIGNED NOT NULL,account_id INT UNSIGNED NOT NULL,discount_amount DECIMAL(12,2) NOT NULL,created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,INDEX(coupon_id))`);
}
export function discountCents(course,coupon){
 const price=course.pricing_model==='free'?0:Math.round(Number(course.price)*100);
 if(!coupon)return {amount:price,discount:0};
 const discount=Math.min(price,coupon.discount_type==='percent'?Math.round(price*Number(coupon.discount_value)/100):Math.round(Number(coupon.discount_value)*100));
 return {amount:price-discount,discount};
}
export async function loadCoupon(db,code,lock=false){
 if(typeof code!=='string'||!code.trim()||code.trim().length>40)throw Object.assign(new Error('Enter a valid coupon code.'),{status:400});
 const [rows]=await db.execute('SELECT * FROM coupons WHERE code=?'+(lock?' FOR UPDATE':''),[code.trim().toUpperCase()]);
 const coupon=rows[0],now=Date.now();
 if(!coupon||!coupon.active||(coupon.starts_at&&new Date(coupon.starts_at).getTime()>now)||(coupon.expires_at&&new Date(coupon.expires_at).getTime()<=now))throw Object.assign(new Error('Coupon is invalid, inactive or outside its valid dates.'),{status:400});
 const [usage]=await db.execute('SELECT COUNT(*) AS used FROM coupon_redemptions WHERE coupon_id=?',[coupon.id]);
 return {...coupon,used:Number(usage[0].used)};
}
const router=Router();router.use(...pageAccess('coupons'));
router.get('/',async(req,res)=>{const [coupons]=await pool.execute('SELECT c.*,(SELECT COUNT(*) FROM coupon_redemptions r WHERE r.coupon_id=c.id) AS used FROM coupons c ORDER BY c.id DESC');res.json({coupons});});
function validate(value){
 const code=typeof value.code==='string'?value.code.trim().toUpperCase():'';
 const amount=Number(value.discount_value),limit=value.usage_limit===''||value.usage_limit==null?null:Number(value.usage_limit);
 if(!/^[A-Z0-9_-]{3,40}$/.test(code)||!['percent','fixed'].includes(value.discount_type)||!Number.isFinite(amount)||amount<=0||amount>999999||Math.abs(Math.round(amount*100)-amount*100)>0.00001||(value.discount_type==='percent'&&amount>100)||limit!==null&&(!Number.isSafeInteger(limit)||limit<1||limit>4294967295)||typeof value.active!=='boolean')throw Object.assign(new Error('Check code, discount, usage limit and status.'),{status:400});
 const dates=['starts_at','expires_at'].map(key=>value[key]?new Date(value[key]):null);
 if(dates.some(date=>date&&!Number.isFinite(date.getTime()))||dates[0]&&dates[1]&&dates[0]>=dates[1])throw Object.assign(new Error('Expiry must be after the start date.'),{status:400});
 return [code,value.discount_type,amount,...dates.map(date=>date?date.toISOString().slice(0,19).replace('T',' '):null),limit,value.active];
}
router.post('/',async(req,res,next)=>{try{const values=validate(req.body);const [result]=await pool.execute('INSERT INTO coupons(code,discount_type,discount_value,starts_at,expires_at,usage_limit,active) VALUES(?,?,?,?,?,?,?)',values);res.status(201).json({id:result.insertId,message:'Coupon created.'});}catch(error){if(error.code==='ER_DUP_ENTRY')return res.status(409).json({message:'This code already exists.'});next(error);}});
router.put('/:id',async(req,res,next)=>{try{if(!/^[1-9]\d*$/.test(req.params.id))return res.status(400).json({message:'Invalid coupon.'});const values=validate(req.body);const [result]=await pool.execute('UPDATE coupons SET code=?,discount_type=?,discount_value=?,starts_at=?,expires_at=?,usage_limit=?,active=? WHERE id=?',[...values,req.params.id]);if(!result.affectedRows)return res.status(404).json({message:'Coupon not found.'});res.json({message:'Coupon updated.'});}catch(error){if(error.code==='ER_DUP_ENTRY')return res.status(409).json({message:'This code already exists.'});next(error);}});
export default router;

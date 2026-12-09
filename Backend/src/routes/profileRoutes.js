import { Router } from 'express';
import pool from '../config/database.js';
import { saveBilling } from '../services/billing.js';
import { adminAccess } from '../middleware/adminAccess.js';
export async function ensureProfileSchema() {
  await pool.execute(`CREATE TABLE IF NOT EXISTS account_billing_info (
    account_id INT UNSIGNED PRIMARY KEY, full_name VARCHAR(100) NOT NULL,
    country VARCHAR(80) NOT NULL, city VARCHAR(80) NOT NULL
  )`);
  await pool.execute(`CREATE TABLE IF NOT EXISTS account_profile_images (
    account_id INT UNSIGNED PRIMARY KEY,
    image MEDIUMTEXT NOT NULL,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
  )`);
}
const router=Router();
router.use(...adminAccess);
router.get('/billing',async(req,res)=>{
  const [rows]=await pool.execute('SELECT full_name AS fullName,country,city FROM account_billing_info WHERE account_id=?',[req.account.id]);
  if(rows.length)return res.json({billing:rows[0]});
  const [previous]=await pool.execute(`SELECT b.full_name AS fullName,b.country,b.city FROM course_order_billing b JOIN course_orders o ON o.id=b.order_id WHERE o.account_id=? ORDER BY o.created_at DESC,o.id DESC LIMIT 1`,[req.account.id]);
  res.json({billing:previous[0]||{fullName:req.account.name||'',country:'',city:''}});
});
router.put('/billing',async(req,res)=>{
  if([['fullName',100],['country',80],['city',80]].some(([key,max])=>typeof req.body[key]!=='string'||!req.body[key].trim()||req.body[key].trim().length>max))return res.status(400).json({message:'Full name, country and city are required.'});
  await saveBilling(pool,req.account.id,req.body);
  res.json({message:'Personal info saved.'});
});
router.get('/',async(req,res)=>{
  const [rows]=await pool.execute('SELECT image FROM account_profile_images WHERE account_id=?',[req.account.id]);
  res.json({avatar:rows[0]?.image||''});
});
router.put('/',async(req,res)=>{
  const value=req.body.avatar;
  if(typeof value!=='string')return res.status(400).json({message:'Invalid profile image.'});
  if(value){
    const match=/^data:image\/(jpeg|png|webp);base64,([A-Za-z0-9+/]+={0,2})$/.exec(value);
    if(!match||Buffer.from(match[2],'base64').length>2*1024*1024)return res.status(400).json({message:'Use JPG, PNG or WebP up to 2 MB.'});
    await pool.execute('INSERT INTO account_profile_images(account_id,image) VALUES(?,?) ON DUPLICATE KEY UPDATE image=VALUES(image)',[req.account.id,value]);
  }else await pool.execute('DELETE FROM account_profile_images WHERE account_id=?',[req.account.id]);
  res.json({avatar:value});
});
export default router;

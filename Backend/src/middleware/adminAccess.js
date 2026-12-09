import { authenticate } from '../routes/settingsRoutes.js';

export const adminAccess = [authenticate, (req, res, next) => {
  if (req.account?.type !== 'admin') return res.status(403).json({ message: 'Administrator access required.' });
  next();
}];

export const superAdminAccess = [...adminAccess, (req, res, next) => {
  if (!req.account.is_system_admin) return res.status(403).json({ message: 'Super admin access required.' });
  next();
}];

export const pageAccess = (...keys) => [...adminAccess, (req, res, next) => {
  if (!req.account.is_system_admin && !keys.some(key => req.account.page_permissions?.includes(key)))
    return res.status(403).json({ message: 'You do not have access to this page.' });
  next();
}];

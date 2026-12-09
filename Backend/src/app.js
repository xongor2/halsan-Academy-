import reportRoutes from './routes/reportRoutes.js';
import dashboardRoutes from './routes/dashboardRoutes.js';
import couponRoutes from './routes/couponRoutes.js';
import profileRoutes from './routes/profileRoutes.js';
import coursePlayerRoutes from './routes/coursePlayerRoutes.js';
import learningRoutes from './routes/learningRoutes.js';
import cors from 'cors';
import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { errorHandler, notFound } from './middleware/errorHandler.js';
import adminRoutes from './routes/adminRoutes.js';
import courseCategoryRoutes from './routes/courseCategoryRoutes.js';
import individualCourseRoutes from './routes/individualCourseRoutes.js';
import userRoutes from './routes/userRoutes.js';
import settingsRoutes from './routes/settingsRoutes.js';
import { adminAccess, superAdminAccess, pageAccess } from './middleware/adminAccess.js';
import pool from './config/database.js';
import roleRoutes from './routes/roleRoutes.js';
import signupRoutes from './routes/signupRoutes.js';
import googleAuthRoutes from './routes/googleAuthRoutes.js';
import passwordSetupRoutes from './routes/passwordSetupRoutes.js';
import studentRoutes from './routes/studentRoutes.js';
import publicCourseRoutes from './routes/publicCourseRoutes.js';

const app = express();
app.disable('x-powered-by');

const allowedOrigins = new Set([
  process.env.CLIENT_URL || 'http://localhost:5173',
  'http://localhost:5173',
  'http://127.0.0.1:5173',
  'http://localhost:5175',
  'http://127.0.0.1:5175',
]);

app.use(cors({
  origin(origin, callback) {
    if (!origin || allowedOrigins.has(origin)) return callback(null, true);
    return callback(new Error('Origin is not allowed by CORS.'));
  },
}));
app.use(express.json({ limit: '40mb' }));

app.get('/api/health', async (_request, response) => {
  await pool.query('SELECT 1');
  response.json({ status: 'ok', database: 'connected', message: 'halsan Academy API is running.' });
});

app.use('/api/users', ...pageAccess('dashboard', 'istudents'), userRoutes);
app.get('/api/admins', ...pageAccess('users'), async (_req, res) => {
  const [users] = await pool.execute('SELECT id,name,email,role,is_system_admin,password_setup_pending,created_at FROM admin_accounts ORDER BY is_system_admin DESC,created_at DESC');
  res.json({ users });
});
app.patch('/api/admins/:id/password', ...pageAccess('profile'), (req, res, next) => {
  if (!req.account.is_system_admin && Number(req.params.id) !== req.account.id)
    return res.status(403).json({ message: 'You may only change your own password.' });
  next();
}, async (req, res, next) => {
  const { changeAdminPassword } = await import('./controllers/adminController.js');
  return changeAdminPassword(req, res, next);
});
app.use('/api/admins', ...superAdminAccess, adminRoutes);
app.use('/api/admin/individual-course-categories', ...pageAccess('categories', 'courses'), (req, res, next) => {
  if (req.method !== 'GET' && !req.account.is_system_admin && !req.account.page_permissions.includes('categories'))
    return res.status(403).json({ message: 'Category management access required.' });
  next();
}, courseCategoryRoutes);
app.use('/api/admin/individual-courses', ...pageAccess('courses'), individualCourseRoutes);
app.use('/api/settings/auth/google', googleAuthRoutes);
app.use('/api/settings', settingsRoutes);
app.use('/api/auth/signup', signupRoutes);
app.use('/api/auth/set-password', passwordSetupRoutes);
app.use('/api/admin/roles', roleRoutes);
app.use('/api/admin/students', studentRoutes);
app.use('/api/courses', publicCourseRoutes);
app.use('/api/learning', learningRoutes);
app.use('/api/player', coursePlayerRoutes);
app.use('/api/profile-image', profileRoutes);
app.use('/api/admin/coupons', couponRoutes);
app.use('/api/admin/dashboard', dashboardRoutes);
app.use('/api/admin/reports', reportRoutes);
app.use('/api', notFound);
const frontend = fileURLToPath(new URL('../../Frontend/dist/', import.meta.url));
app.use(express.static(frontend));
app.get('/{*page}', (_req, res) => res.sendFile(path.join(frontend, 'index.html')));
app.use(notFound);
app.use(errorHandler);

export default app;


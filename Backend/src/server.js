import 'dotenv/config';
import { ensureCouponSchema } from './routes/couponRoutes.js';
import { ensureProfileSchema } from './routes/profileRoutes.js';
import { ensureOrderSchema } from './routes/learningRoutes.js';
import app from './app.js';
import { bootstrapMainAdmin } from './config/bootstrapAuth.js';
import pool from './config/database.js';
import { ensureCourseCategorySchema } from './config/ensureCourseSchema.js';
import { ensureSettingsSchema } from './routes/settingsRoutes.js';
import { ensureBaseSchema } from './config/ensureBaseSchema.js';
import { ensureRoleSchema } from './routes/roleRoutes.js';
import { ensurePasswordSetupSchema } from './routes/passwordSetupRoutes.js';
import { ensureGoogleIdentitySchema } from './routes/googleAuthRoutes.js';
import { ensureSignupVerificationSchema } from './routes/signupRoutes.js';

const port = Number(process.env.PORT || 5000);
const host = process.env.HOST;

async function startServer() {
  try {
    await pool.query('SELECT 1');
    await ensureBaseSchema();
    const mainAdmin = await bootstrapMainAdmin();
    await ensureGoogleIdentitySchema();
    await ensureSignupVerificationSchema();
    await ensureRoleSchema();
    await ensureCourseCategorySchema();
    await ensureOrderSchema();
    await ensureCouponSchema();
    await ensureProfileSchema();
    await ensureSettingsSchema();
    await ensurePasswordSetupSchema();
    app.listen(port, host, () => {
      console.log(`API running at http://localhost:${port}`);
      console.log(mainAdmin.created ? 'Default Main Admin created.' : 'Default Main Admin is ready.');
    });
  } catch (error) {
    console.error('Unable to connect to MySQL:', error.message);
    process.exit(1);
  }
}

startServer();


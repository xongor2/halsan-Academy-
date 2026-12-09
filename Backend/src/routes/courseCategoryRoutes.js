import { Router } from 'express';
import {
  createCourseCategory,
  deleteCourseCategory,
  getCourseCategories,
  updateCourseCategory,
} from '../controllers/courseCategoryController.js';

const router = Router();

router.route('/').get(getCourseCategories).post(createCourseCategory);
router.route('/:id').put(updateCourseCategory).delete(deleteCourseCategory);

export default router;

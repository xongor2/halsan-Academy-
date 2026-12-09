import { Router } from 'express';
import {
  createIndividualCourse,
  deleteIndividualCourse,
  enrollStudent,
  getEnrollmentStudents,
  getFeatureImage,
  getIndividualCourse,
  getIndividualCourses,
  getIntroVideo,
  updateIndividualCourse,
  updateIndividualCourseStatus,
} from '../controllers/individualCourseController.js';

const router = Router();

router.route('/').get(getIndividualCourses).post(createIndividualCourse);
router.get('/:id/feature-image', getFeatureImage);
router.get('/:id/intro-video', getIntroVideo);
router.get('/:id/enrollment-students', getEnrollmentStudents);
router.post('/:id/enrollments', enrollStudent);
router.patch('/:id/status', updateIndividualCourseStatus);
router.route('/:id').get(getIndividualCourse).put(updateIndividualCourse).delete(deleteIndividualCourse);

export default router;

import { Router } from 'express';
import { changeAdminPassword, createAdmin, deleteAdmin, getAdmins, updateAdmin, userCreationOptions, resendInvitation } from '../controllers/adminController.js';

const router = Router();

router.route('/').get(getAdmins).post(createAdmin);
router.get('/options', userCreationOptions);
router.post('/:id/invitation', resendInvitation);
router.patch('/:id/password', changeAdminPassword);
router.route('/:id').patch(updateAdmin).delete(deleteAdmin);

export default router;

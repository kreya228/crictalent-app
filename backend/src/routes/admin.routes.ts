import { Router } from 'express';
import {
  getAdminApplications,
  getAdminDashboard,
  getAdminReports,
  getAdminTrials,
  getAdminUserById,
  getAdminUsers,
  getCoachVerifications,
  getPlayerVerifications,
  updateUserAccountStatus,
  verifyCoach,
  verifyPlayer,
} from '../controllers/admin.controller';
import { authenticate } from '../middleware/auth.middleware';
import { requireAdmin } from '../middleware/role.middleware';

const router = Router();

// All admin routes require authentication + admin role
router.use(authenticate, requireAdmin);

router.get('/dashboard', getAdminDashboard);
router.get('/users', getAdminUsers);
router.get('/users/:id', getAdminUserById);
router.patch('/users/:id/status', updateUserAccountStatus);

router.get('/verifications/players', getPlayerVerifications);
router.patch('/verifications/players/:id', verifyPlayer);

router.get('/verifications/coaches', getCoachVerifications);
router.patch('/verifications/coaches/:id', verifyCoach);

router.get('/trials', getAdminTrials);
router.get('/applications', getAdminApplications);
router.get('/reports', getAdminReports);

export default router;

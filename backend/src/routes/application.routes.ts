import { Router } from 'express';
import {
  applyToTrial,
  getApplicationById,
  getMyApplications,
  getTrialApplications,
  updateApplicationStatus,
} from '../controllers/application.controller';
import { authenticate } from '../middleware/auth.middleware';
import { requireCoach, requirePlayer, requireRole } from '../middleware/role.middleware';

const router = Router();

router.post('/', authenticate, requirePlayer, applyToTrial);
router.get('/my-applications', authenticate, requirePlayer, getMyApplications);
router.get('/trial/:trialId', authenticate, requireRole('coach', 'admin'), getTrialApplications);
router.get('/:id', authenticate, getApplicationById);
router.patch('/:id/status', authenticate, requireCoach, updateApplicationStatus);

export default router;

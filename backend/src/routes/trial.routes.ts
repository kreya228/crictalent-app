import { Router } from 'express';
import {
  createTrial,
  deleteTrial,
  getTrialById,
  getTrials,
  updateTrial,
} from '../controllers/trial.controller';
import { authenticate } from '../middleware/auth.middleware';
import { requireCoach, requireRole } from '../middleware/role.middleware';
import { validate } from '../middleware/validation.middleware';
import { trialValidator } from '../validators/trial.validator';

const router = Router();

router.post('/', authenticate, requireCoach, trialValidator, validate, createTrial);
router.get('/', authenticate, getTrials);
router.get('/:id', authenticate, getTrialById);
router.put('/:id', authenticate, requireRole('coach', 'admin'), updateTrial);
router.delete('/:id', authenticate, requireRole('coach', 'admin'), deleteTrial);

export default router;

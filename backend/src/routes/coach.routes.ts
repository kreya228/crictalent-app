import { Router } from 'express';
import {
  getCoachById,
  getMyCoachProfile,
  listCoaches,
  updateMyCoachProfile,
} from '../controllers/coach.controller';
import { authenticate } from '../middleware/auth.middleware';
import { requireCoach } from '../middleware/role.middleware';
import { validate } from '../middleware/validation.middleware';
import { updateCoachValidator } from '../validators/coach.validator';

const router = Router();

router.get('/me', authenticate, requireCoach, getMyCoachProfile);
router.put('/me', authenticate, requireCoach, updateCoachValidator, validate, updateMyCoachProfile);
router.get('/', authenticate, listCoaches);
router.get('/:id', authenticate, getCoachById);

export default router;

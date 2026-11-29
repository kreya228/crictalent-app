import { Router } from 'express';
import {
  addToShortlist,
  getShortlists,
  removeFromShortlist,
} from '../controllers/shortlist.controller';
import { authenticate } from '../middleware/auth.middleware';
import { requireCoach } from '../middleware/role.middleware';

const router = Router();

router.use(authenticate, requireCoach);

router.post('/', addToShortlist);
router.get('/', getShortlists);
router.delete('/:id', removeFromShortlist);

export default router;

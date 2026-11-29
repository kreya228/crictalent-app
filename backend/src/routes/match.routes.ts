import { Router } from 'express';
import {
  createMatch,
  deleteMatch,
  getMatchById,
  getMatches,
  updateMatch,
} from '../controllers/match.controller';
import { authenticate } from '../middleware/auth.middleware';
import { requirePlayer } from '../middleware/role.middleware';

const router = Router();

router.post('/', authenticate, requirePlayer, createMatch);
router.get('/', authenticate, getMatches);
router.get('/:id', authenticate, getMatchById);
router.put('/:id', authenticate, requirePlayer, updateMatch);
router.delete('/:id', authenticate, requirePlayer, deleteMatch);

export default router;

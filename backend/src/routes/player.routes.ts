import { Router } from 'express';
import {
  getMyPlayerProfile,
  getPlayerById,
  listPlayers,
  updateMyPlayerProfile,
} from '../controllers/player.controller';
import { authenticate } from '../middleware/auth.middleware';
import { requirePlayer } from '../middleware/role.middleware';
import { validate } from '../middleware/validation.middleware';
import { updatePlayerValidator } from '../validators/player.validator';

const router = Router();

router.get('/me', authenticate, requirePlayer, getMyPlayerProfile);
router.put('/me', authenticate, requirePlayer, updatePlayerValidator, validate, updateMyPlayerProfile);
router.get('/', authenticate, listPlayers);
router.get('/:id', authenticate, getPlayerById);

export default router;

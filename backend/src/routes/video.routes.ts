import { Router } from 'express';
import {
  createVideo,
  deleteVideo,
  getVideoById,
  getVideos,
  updateVideo,
} from '../controllers/video.controller';
import { authenticate } from '../middleware/auth.middleware';
import { requirePlayer } from '../middleware/role.middleware';

const router = Router();

router.post('/', authenticate, requirePlayer, createVideo);
router.get('/', authenticate, getVideos);
router.get('/:id', authenticate, getVideoById);
router.put('/:id', authenticate, requirePlayer, updateVideo);
router.delete('/:id', authenticate, requirePlayer, deleteVideo);

export default router;

import { Response, NextFunction } from 'express';
import { AuthRequest } from '../middleware/auth.middleware';
import { Video } from '../models/Video';
import { sendError, sendSuccess } from '../utils/ApiResponse';

const VALID_CATEGORIES = [
  'Batting',
  'Bowling',
  'Fielding',
  'Wicketkeeping',
  'Practice',
  'Match Highlights',
];

export async function createVideo(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const { title, category, description, videoUri, thumbnailUri } = req.body;
    if (!title?.trim() || !videoUri?.trim()) {
      sendError(res, 'Title and video URL are required.', 422);
      return;
    }
    if (!VALID_CATEGORIES.includes(category)) {
      sendError(res, 'Invalid video category.', 422);
      return;
    }

    const video = await Video.create({
      playerId: req.user!._id,
      title: title.trim(),
      category,
      description: description?.trim() ?? '',
      videoUri: videoUri.trim(),
      thumbnailUri: thumbnailUri?.trim(),
    });

    sendSuccess(res, 'Video metadata saved successfully.', video, 201);
  } catch (error) {
    next(error);
  }
}

export async function getVideos(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const playerId = (req.query.playerId as string) || req.user!._id.toString();
    const filter: Record<string, unknown> = { playerId };
    if (req.query.category) filter.category = req.query.category;

    const videos = await Video.find(filter).sort({ uploadDate: -1 });
    sendSuccess(res, 'Videos retrieved successfully.', videos);
  } catch (error) {
    next(error);
  }
}

export async function getVideoById(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const video = await Video.findById(req.params.id);
    if (!video) {
      sendError(res, 'Video not found.', 404);
      return;
    }
    sendSuccess(res, 'Video retrieved successfully.', video);
  } catch (error) {
    next(error);
  }
}

export async function updateVideo(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const video = await Video.findById(req.params.id);
    if (!video) {
      sendError(res, 'Video not found.', 404);
      return;
    }
    if (video.playerId.toString() !== req.user!._id.toString()) {
      sendError(res, 'You can only update your own videos.', 403);
      return;
    }

    const updates: Record<string, unknown> = {};
    if (req.body.title !== undefined) updates.title = String(req.body.title).trim();
    if (req.body.description !== undefined) updates.description = String(req.body.description).trim();
    if (req.body.category !== undefined) {
      if (!VALID_CATEGORIES.includes(req.body.category)) {
        sendError(res, 'Invalid video category.', 422);
        return;
      }
      updates.category = req.body.category;
    }

    const updated = await Video.findByIdAndUpdate(req.params.id, { $set: updates }, { new: true });
    sendSuccess(res, 'Video updated successfully.', updated);
  } catch (error) {
    next(error);
  }
}

export async function deleteVideo(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const video = await Video.findById(req.params.id);
    if (!video) {
      sendError(res, 'Video not found.', 404);
      return;
    }
    if (video.playerId.toString() !== req.user!._id.toString()) {
      sendError(res, 'You can only delete your own videos.', 403);
      return;
    }

    await video.deleteOne();
    sendSuccess(res, 'Video deleted successfully.', { id: req.params.id });
  } catch (error) {
    next(error);
  }
}

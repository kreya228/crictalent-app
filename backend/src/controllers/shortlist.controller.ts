import { Response, NextFunction } from 'express';
import { AuthRequest } from '../middleware/auth.middleware';
import { Shortlist } from '../models/Shortlist';
import { PlayerProfile } from '../models/PlayerProfile';
import { sendError, sendSuccess } from '../utils/ApiResponse';

export async function addToShortlist(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const { playerId } = req.body;
    if (!playerId) {
      sendError(res, 'Player ID is required.', 422);
      return;
    }

    const playerProfile = await PlayerProfile.findOne({
      $or: [{ userId: playerId }, { _id: playerId }],
    });
    if (!playerProfile) {
      sendError(res, 'Player not found.', 404);
      return;
    }

    const targetPlayerUserId = playerProfile.userId;

    const existing = await Shortlist.findOne({
      coachId: req.user!._id,
      playerId: targetPlayerUserId,
    });
    if (existing) {
      sendError(res, 'Player is already in your shortlist.', 409);
      return;
    }

    const shortlist = await Shortlist.create({
      coachId: req.user!._id,
      playerId: targetPlayerUserId,
    });

    sendSuccess(res, 'Player added to shortlist.', { shortlist, player: playerProfile }, 201);
  } catch (error) {
    next(error);
  }
}

export async function getShortlists(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const shortlists = await Shortlist.find({ coachId: req.user!._id }).sort({ createdAt: -1 });
    const playerUserIds = shortlists.map((s) => s.playerId);

    const profiles = await PlayerProfile.find({ userId: { $in: playerUserIds } }).select(
      '-email -mobileNumber',
    );
    const profileMap = new Map(profiles.map((p) => [p.userId.toString(), p]));

    const result = shortlists.map((item) => ({
      id: item._id,
      coachId: item.coachId,
      playerId: item.playerId,
      createdAt: item.createdAt,
      player: profileMap.get(item.playerId.toString()) ?? null,
    }));

    sendSuccess(res, 'Shortlisted players retrieved successfully.', result);
  } catch (error) {
    next(error);
  }
}

export async function removeFromShortlist(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const entry = await Shortlist.findById(req.params.id);
    if (!entry) {
      sendError(res, 'Shortlist entry not found.', 404);
      return;
    }
    if (entry.coachId.toString() !== req.user!._id.toString()) {
      sendError(res, 'You can only remove players from your own shortlist.', 403);
      return;
    }

    await entry.deleteOne();
    sendSuccess(res, 'Player removed from shortlist.', { id: req.params.id });
  } catch (error) {
    next(error);
  }
}

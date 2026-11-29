import { Response, NextFunction } from 'express';
import { AuthRequest } from '../middleware/auth.middleware';
import { PlayerProfile } from '../models/PlayerProfile';
import { sendError, sendSuccess } from '../utils/ApiResponse';

export async function getMyPlayerProfile(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const profile = await PlayerProfile.findOne({ userId: req.user!._id });
    if (!profile) {
      sendError(res, 'Player profile not found.', 404);
      return;
    }
    sendSuccess(res, 'Player profile retrieved successfully.', profile);
  } catch (error) {
    next(error);
  }
}

export async function updateMyPlayerProfile(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const allowedFields = [
      'fullName',
      'mobileNumber',
      'age',
      'city',
      'playerRole',
      'battingStyle',
      'bowlingStyle',
      'experienceYears',
      'academyName',
      'awards',
      'achievements',
      'profileImageUri',
    ] as const;

    const updates: Record<string, unknown> = {};
    for (const field of allowedFields) {
      if (req.body[field] !== undefined) {
        updates[field] = req.body[field];
      }
    }

    const profile = await PlayerProfile.findOneAndUpdate(
      { userId: req.user!._id },
      { $set: updates },
      { new: true, runValidators: true },
    );

    if (!profile) {
      sendError(res, 'Player profile not found.', 404);
      return;
    }

    sendSuccess(res, 'Player profile updated successfully.', profile);
  } catch (error) {
    next(error);
  }
}

export async function getPlayerById(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const profile = await PlayerProfile.findOne({
      $or: [{ _id: req.params.id }, { userId: req.params.id }],
    }).select('-email -mobileNumber');

    if (!profile) {
      sendError(res, 'Player not found.', 404);
      return;
    }

    sendSuccess(res, 'Player retrieved successfully.', profile);
  } catch (error) {
    next(error);
  }
}

export async function listPlayers(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const {
      search,
      city,
      playingRole,
      battingStyle,
      bowlingStyle,
      experienceLevel,
      page = '1',
      limit = '10',
    } = req.query as Record<string, string>;

    const filter: Record<string, unknown> = {};

    if (search) {
      filter.$or = [
        { fullName: { $regex: search, $options: 'i' } },
        { city: { $regex: search, $options: 'i' } },
        { academyName: { $regex: search, $options: 'i' } },
      ];
    }
    if (city) filter.city = { $regex: city, $options: 'i' };
    if (playingRole) filter.playerRole = { $regex: playingRole, $options: 'i' };
    if (battingStyle) filter.battingStyle = { $regex: battingStyle, $options: 'i' };
    if (bowlingStyle) filter.bowlingStyle = { $regex: bowlingStyle, $options: 'i' };

    if (experienceLevel === 'beginner') {
      filter.experienceYears = { $lte: 1 };
    } else if (experienceLevel === 'developing') {
      filter.experienceYears = { $gte: 2, $lte: 4 };
    } else if (experienceLevel === 'experienced') {
      filter.experienceYears = { $gte: 5 };
    }

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.min(50, Math.max(1, parseInt(limit, 10) || 10));
    const skip = (pageNum - 1) * limitNum;

    const [players, total] = await Promise.all([
      PlayerProfile.find(filter)
        .select('-email -mobileNumber')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limitNum),
      PlayerProfile.countDocuments(filter),
    ]);

    sendSuccess(res, 'Players retrieved successfully.', {
      players,
      pagination: {
        total,
        page: pageNum,
        limit: limitNum,
        totalPages: Math.ceil(total / limitNum),
      },
    });
  } catch (error) {
    next(error);
  }
}

import { Response, NextFunction } from 'express';
import { AuthRequest } from '../middleware/auth.middleware';
import { CoachProfile } from '../models/CoachProfile';
import { sendError, sendSuccess } from '../utils/ApiResponse';

export async function getMyCoachProfile(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const profile = await CoachProfile.findOne({ userId: req.user!._id });
    if (!profile) {
      sendError(res, 'Coach profile not found.', 404);
      return;
    }
    sendSuccess(res, 'Coach profile retrieved successfully.', profile);
  } catch (error) {
    next(error);
  }
}

export async function updateMyCoachProfile(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const allowedFields = [
      'fullName',
      'mobileNumber',
      'academyName',
      'city',
      'coachingExperience',
      'coachingSpecialization',
      'profileImageUri',
    ] as const;

    const updates: Record<string, unknown> = {};
    for (const field of allowedFields) {
      if (req.body[field] !== undefined) {
        updates[field] = req.body[field];
      }
    }

    const profile = await CoachProfile.findOneAndUpdate(
      { userId: req.user!._id },
      { $set: updates },
      { new: true, runValidators: true },
    );

    if (!profile) {
      sendError(res, 'Coach profile not found.', 404);
      return;
    }

    sendSuccess(res, 'Coach profile updated successfully.', profile);
  } catch (error) {
    next(error);
  }
}

export async function getCoachById(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const profile = await CoachProfile.findOne({
      $or: [{ _id: req.params.id }, { userId: req.params.id }],
    }).select('-email -mobileNumber');

    if (!profile) {
      sendError(res, 'Coach not found.', 404);
      return;
    }

    sendSuccess(res, 'Coach retrieved successfully.', profile);
  } catch (error) {
    next(error);
  }
}

export async function listCoaches(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const {
      search,
      city,
      academy,
      specialization,
      page = '1',
      limit = '10',
    } = req.query as Record<string, string>;

    const filter: Record<string, unknown> = {};

    if (search) {
      filter.$or = [
        { fullName: { $regex: search, $options: 'i' } },
        { academyName: { $regex: search, $options: 'i' } },
        { city: { $regex: search, $options: 'i' } },
      ];
    }
    if (city) filter.city = { $regex: city, $options: 'i' };
    if (academy) filter.academyName = { $regex: academy, $options: 'i' };
    if (specialization) filter.coachingSpecialization = { $regex: specialization, $options: 'i' };

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.min(50, Math.max(1, parseInt(limit, 10) || 10));
    const skip = (pageNum - 1) * limitNum;

    const [coaches, total] = await Promise.all([
      CoachProfile.find(filter)
        .select('-email -mobileNumber')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limitNum),
      CoachProfile.countDocuments(filter),
    ]);

    sendSuccess(res, 'Coaches retrieved successfully.', {
      coaches,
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

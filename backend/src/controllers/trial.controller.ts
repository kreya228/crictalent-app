import { Response, NextFunction } from 'express';
import { AuthRequest } from '../middleware/auth.middleware';
import { Trial } from '../models/Trial';
import { TrialApplication } from '../models/TrialApplication';
import { sendError, sendSuccess } from '../utils/ApiResponse';

export async function createTrial(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const { minAge, maxAge, trialDate, applicationDeadline } = req.body;
    const today = new Date().toISOString().slice(0, 10);

    if (Number(minAge) > Number(maxAge)) {
      sendError(res, 'Minimum age must be less than or equal to maximum age.', 422);
      return;
    }
    if (trialDate < today) {
      sendError(res, 'Trial date must be today or later.', 422);
      return;
    }
    if (applicationDeadline < today) {
      sendError(res, 'Application deadline must be today or later.', 422);
      return;
    }
    if (applicationDeadline > trialDate) {
      sendError(res, 'Application deadline must be on or before the trial date.', 422);
      return;
    }

    const trial = await Trial.create({
      ...req.body,
      coachId: req.user!._id,
      status: 'active',
    });

    sendSuccess(res, 'Trial created successfully.', trial, 201);
  } catch (error) {
    next(error);
  }
}

export async function getTrials(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const {
      search,
      city,
      role,
      status,
      coachId,
      page = '1',
      limit = '10',
    } = req.query as Record<string, string>;

    const filter: Record<string, unknown> = {};
    if (search) {
      filter.$or = [
        { trialName: { $regex: search, $options: 'i' } },
        { academyName: { $regex: search, $options: 'i' } },
        { location: { $regex: search, $options: 'i' } },
      ];
    }
    if (city) filter.location = { $regex: city, $options: 'i' };
    if (role) filter.requiredRole = { $regex: role, $options: 'i' };
    if (status) filter.status = status;
    if (coachId) filter.coachId = coachId;

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.min(50, Math.max(1, parseInt(limit, 10) || 10));
    const skip = (pageNum - 1) * limitNum;

    const [trials, total] = await Promise.all([
      Trial.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limitNum),
      Trial.countDocuments(filter),
    ]);

    sendSuccess(res, 'Trials retrieved successfully.', {
      trials,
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

export async function getTrialById(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const trial = await Trial.findById(req.params.id);
    if (!trial) {
      sendError(res, 'Trial not found.', 404);
      return;
    }
    const applicationsCount = await TrialApplication.countDocuments({ trialId: trial._id });
    sendSuccess(res, 'Trial retrieved successfully.', { trial, applicationsCount });
  } catch (error) {
    next(error);
  }
}

export async function updateTrial(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const trial = await Trial.findById(req.params.id);
    if (!trial) {
      sendError(res, 'Trial not found.', 404);
      return;
    }
    if (req.user!.role !== 'admin' && trial.coachId.toString() !== req.user!._id.toString()) {
      sendError(res, 'You can only update trials you created.', 403);
      return;
    }

    const updated = await Trial.findByIdAndUpdate(
      req.params.id,
      { $set: req.body },
      { new: true, runValidators: true },
    );
    sendSuccess(res, 'Trial updated successfully.', updated);
  } catch (error) {
    next(error);
  }
}

export async function deleteTrial(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const trial = await Trial.findById(req.params.id);
    if (!trial) {
      sendError(res, 'Trial not found.', 404);
      return;
    }
    if (req.user!.role !== 'admin' && trial.coachId.toString() !== req.user!._id.toString()) {
      sendError(res, 'You can only cancel or delete trials you created.', 403);
      return;
    }

    trial.status = 'cancelled';
    await trial.save();
    sendSuccess(res, 'Trial cancelled successfully.', trial);
  } catch (error) {
    next(error);
  }
}

import { Response, NextFunction } from 'express';
import { AuthRequest } from '../middleware/auth.middleware';
import { Trial } from '../models/Trial';
import { TrialApplication } from '../models/TrialApplication';
import { PlayerProfile } from '../models/PlayerProfile';
import { createNotification } from '../services/notification.service';
import { sendError, sendSuccess } from '../utils/ApiResponse';

function normalizeRole(role: string): string {
  return role.toLowerCase().replace(/[^a-z]/g, '');
}

export async function applyToTrial(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const { trialId } = req.body;
    if (!trialId) {
      sendError(res, 'Trial ID is required.', 422);
      return;
    }

    const trial = await Trial.findById(trialId);
    if (!trial) {
      sendError(res, 'Trial not found.', 404);
      return;
    }

    const today = new Date().toISOString().slice(0, 10);
    if (trial.status !== 'active' || trial.applicationDeadline < today || trial.trialDate < today) {
      sendError(res, 'Applications for this trial are closed.', 400);
      return;
    }

    const profile = await PlayerProfile.findOne({ userId: req.user!._id });
    if (!profile || profile.age === null || !profile.playerRole) {
      sendError(res, 'Please complete your player profile (age and playing role) before applying.', 422);
      return;
    }

    if (profile.age < trial.minAge || profile.age > trial.maxAge) {
      sendError(
        res,
        `This trial is open to players aged ${trial.minAge}–${trial.maxAge}.`,
        422,
      );
      return;
    }

    if (
      normalizeRole(trial.requiredRole) !== 'anyrole' &&
      normalizeRole(profile.playerRole) !== normalizeRole(trial.requiredRole)
    ) {
      sendError(res, `This trial requires the ${trial.requiredRole} playing role.`, 422);
      return;
    }

    const existing = await TrialApplication.findOne({
      trialId: trial._id,
      playerId: req.user!._id,
    });
    if (existing) {
      sendError(res, 'You have already applied for this trial.', 409);
      return;
    }

    const application = await TrialApplication.create({
      trialId: trial._id,
      playerId: req.user!._id,
      coachId: trial.coachId,
      status: 'pending',
    });

    await createNotification(
      trial.coachId,
      'New trial application',
      `${profile.fullName} applied for ${trial.trialName}.`,
      'application',
    );

    sendSuccess(res, 'Application submitted successfully.', application, 201);
  } catch (error) {
    next(error);
  }
}

export async function getMyApplications(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const applications = await TrialApplication.find({ playerId: req.user!._id })
      .populate('trialId')
      .sort({ applicationDate: -1 });

    sendSuccess(res, 'Your applications retrieved successfully.', applications);
  } catch (error) {
    next(error);
  }
}

export async function getTrialApplications(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const trial = await Trial.findById(req.params.trialId);
    if (!trial) {
      sendError(res, 'Trial not found.', 404);
      return;
    }
    if (req.user!.role !== 'admin' && trial.coachId.toString() !== req.user!._id.toString()) {
      sendError(res, 'You can only view applications for your own trials.', 403);
      return;
    }

    const applications = await TrialApplication.find({ trialId: trial._id }).sort({
      applicationDate: -1,
    });
    const playerIds = applications.map((a) => a.playerId);
    const profiles = await PlayerProfile.find({ userId: { $in: playerIds } }).select(
      '-email -mobileNumber',
    );
    const profileMap = new Map(profiles.map((p) => [p.userId.toString(), p]));

    const result = applications.map((app) => ({
      ...app.toObject(),
      player: profileMap.get(app.playerId.toString()) ?? null,
    }));

    sendSuccess(res, 'Trial applications retrieved successfully.', result);
  } catch (error) {
    next(error);
  }
}

export async function getApplicationById(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const application = await TrialApplication.findById(req.params.id).populate('trialId');
    if (!application) {
      sendError(res, 'Application not found.', 404);
      return;
    }

    const userId = req.user!._id.toString();
    if (
      req.user!.role !== 'admin' &&
      application.playerId.toString() !== userId &&
      application.coachId.toString() !== userId
    ) {
      sendError(res, 'You do not have permission to view this application.', 403);
      return;
    }

    const playerProfile = await PlayerProfile.findOne({ userId: application.playerId }).select(
      '-email -mobileNumber',
    );

    sendSuccess(res, 'Application retrieved successfully.', {
      application,
      player: playerProfile,
    });
  } catch (error) {
    next(error);
  }
}

export async function updateApplicationStatus(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const { status } = req.body;
    if (!['pending', 'shortlisted', 'selected', 'rejected'].includes(status)) {
      sendError(res, 'Status must be pending, shortlisted, selected, or rejected.', 422);
      return;
    }

    const application = await TrialApplication.findById(req.params.id);
    if (!application) {
      sendError(res, 'Application not found.', 404);
      return;
    }

    if (application.coachId.toString() !== req.user!._id.toString()) {
      sendError(res, 'You can only update applications for your own trials.', 403);
      return;
    }

    application.status = status;
    await application.save();

    const trial = await Trial.findById(application.trialId);
    await createNotification(
      application.playerId,
      'Application status updated',
      `Your application for ${trial?.trialName ?? 'the trial'} is now ${status}.`,
      'application',
    );

    sendSuccess(res, 'Application status updated successfully.', application);
  } catch (error) {
    next(error);
  }
}

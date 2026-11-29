import { Response, NextFunction } from 'express';
import { AuthRequest } from '../middleware/auth.middleware';
import { User } from '../models/User';
import { PlayerProfile } from '../models/PlayerProfile';
import { CoachProfile } from '../models/CoachProfile';
import { Trial } from '../models/Trial';
import { TrialApplication } from '../models/TrialApplication';
import { createNotification } from '../services/notification.service';
import { sendError, sendSuccess } from '../utils/ApiResponse';

export async function getAdminDashboard(_req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const [
      totalPlayers,
      totalCoaches,
      totalTrials,
      totalApplications,
      activeUsers,
      pendingVerifications,
      verifiedPlayers,
      verifiedCoaches,
      activeTrials,
    ] = await Promise.all([
      User.countDocuments({ role: 'player' }),
      User.countDocuments({ role: 'coach' }),
      Trial.countDocuments(),
      TrialApplication.countDocuments(),
      User.countDocuments({ accountActive: true }),
      User.countDocuments({ role: { $in: ['player', 'coach'] }, verificationStatus: 'pending' }),
      User.countDocuments({ role: 'player', verificationStatus: 'verified' }),
      User.countDocuments({ role: 'coach', verificationStatus: 'verified' }),
      Trial.countDocuments({ status: 'active' }),
    ]);

    sendSuccess(res, 'Admin dashboard summary retrieved successfully.', {
      totalPlayers,
      totalCoaches,
      totalTrials,
      totalApplications,
      activeUsers,
      pendingVerifications,
      verifiedPlayers,
      verifiedCoaches,
      activeTrials,
    });
  } catch (error) {
    next(error);
  }
}

export async function getAdminUsers(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const { role, status, verificationStatus, search, page = '1', limit = '20' } =
      req.query as Record<string, string>;

    const filter: Record<string, unknown> = { role: { $ne: 'admin' } };
    if (role && ['player', 'coach'].includes(role)) filter.role = role;
    if (status === 'active') filter.accountActive = true;
    if (status === 'inactive') filter.accountActive = false;
    if (verificationStatus) filter.verificationStatus = verificationStatus;
    if (search) {
      filter.$or = [
        { fullName: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } },
      ];
    }

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.min(50, Math.max(1, parseInt(limit, 10) || 20));
    const skip = (pageNum - 1) * limitNum;

    const [users, total] = await Promise.all([
      User.find(filter).select('-password').sort({ createdAt: -1 }).skip(skip).limit(limitNum),
      User.countDocuments(filter),
    ]);

    sendSuccess(res, 'Users retrieved successfully.', {
      users,
      pagination: { total, page: pageNum, limit: limitNum, totalPages: Math.ceil(total / limitNum) },
    });
  } catch (error) {
    next(error);
  }
}

export async function getAdminUserById(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const user = await User.findById(req.params.id).select('-password');
    if (!user) {
      sendError(res, 'User not found.', 404);
      return;
    }

    let profile = null;
    if (user.role === 'player') profile = await PlayerProfile.findOne({ userId: user._id });
    if (user.role === 'coach') profile = await CoachProfile.findOne({ userId: user._id });

    sendSuccess(res, 'User details retrieved successfully.', { user, profile });
  } catch (error) {
    next(error);
  }
}

export async function updateUserAccountStatus(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const { accountActive } = req.body;
    if (typeof accountActive !== 'boolean') {
      sendError(res, 'accountActive must be a boolean.', 422);
      return;
    }

    const user = await User.findById(req.params.id).select('-password');
    if (!user) {
      sendError(res, 'User not found.', 404);
      return;
    }
    if (user.role === 'admin') {
      sendError(res, 'Cannot modify admin account status here.', 403);
      return;
    }

    user.accountActive = accountActive;
    await user.save();

    await createNotification(
      user._id,
      accountActive ? 'Account activated' : 'Account deactivated',
      accountActive
        ? 'Your CricTalent account has been activated by an administrator.'
        : 'Your CricTalent account has been deactivated by an administrator.',
      'account',
    );

    sendSuccess(res, `User account ${accountActive ? 'activated' : 'deactivated'} successfully.`, user);
  } catch (error) {
    next(error);
  }
}

export async function getPlayerVerifications(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const status = (req.query.status as string) || 'pending';
    const users = await User.find({ role: 'player', verificationStatus: status })
      .select('-password')
      .sort({ createdAt: -1 });
    sendSuccess(res, 'Player verification requests retrieved successfully.', users);
  } catch (error) {
    next(error);
  }
}

export async function verifyPlayer(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const { status, reason } = req.body;
    if (!['verified', 'rejected'].includes(status)) {
      sendError(res, 'Status must be verified or rejected.', 422);
      return;
    }
    if (status === 'rejected' && !String(reason ?? '').trim()) {
      sendError(res, 'A rejection reason is required when rejecting a player.', 422);
      return;
    }

    const user = await User.findOne({ _id: req.params.id, role: 'player' }).select('-password');
    if (!user) {
      sendError(res, 'Player not found.', 404);
      return;
    }

    user.verificationStatus = status;
    user.verificationRejectionReason = status === 'rejected' ? String(reason).trim() : undefined;
    await user.save();

    await createNotification(
      user._id,
      status === 'verified' ? 'Player profile verified' : 'Player verification rejected',
      status === 'verified'
        ? 'Congratulations! Your player account has been verified by CricTalent Admin.'
        : `Your verification request was rejected. Reason: ${user.verificationRejectionReason}`,
      'verification',
    );

    sendSuccess(res, `Player ${status} successfully.`, user);
  } catch (error) {
    next(error);
  }
}

export async function getCoachVerifications(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const status = (req.query.status as string) || 'pending';
    const users = await User.find({ role: 'coach', verificationStatus: status })
      .select('-password')
      .sort({ createdAt: -1 });
    sendSuccess(res, 'Coach verification requests retrieved successfully.', users);
  } catch (error) {
    next(error);
  }
}

export async function verifyCoach(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const { status, reason } = req.body;
    if (!['verified', 'rejected'].includes(status)) {
      sendError(res, 'Status must be verified or rejected.', 422);
      return;
    }
    if (status === 'rejected' && !String(reason ?? '').trim()) {
      sendError(res, 'A rejection reason is required when rejecting a coach.', 422);
      return;
    }

    const user = await User.findOne({ _id: req.params.id, role: 'coach' }).select('-password');
    if (!user) {
      sendError(res, 'Coach not found.', 404);
      return;
    }

    user.verificationStatus = status;
    user.verificationRejectionReason = status === 'rejected' ? String(reason).trim() : undefined;
    await user.save();

    await createNotification(
      user._id,
      status === 'verified' ? 'Coach profile verified' : 'Coach verification rejected',
      status === 'verified'
        ? 'Congratulations! Your coach account has been verified by CricTalent Admin.'
        : `Your verification request was rejected. Reason: ${user.verificationRejectionReason}`,
      'verification',
    );

    sendSuccess(res, `Coach ${status} successfully.`, user);
  } catch (error) {
    next(error);
  }
}

export async function getAdminTrials(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const { status, search } = req.query as Record<string, string>;
    const filter: Record<string, unknown> = {};
    if (status) filter.status = status;
    if (search) {
      filter.$or = [
        { trialName: { $regex: search, $options: 'i' } },
        { academyName: { $regex: search, $options: 'i' } },
      ];
    }

    const trials = await Trial.find(filter).sort({ createdAt: -1 });
    sendSuccess(res, 'Admin trials retrieved successfully.', trials);
  } catch (error) {
    next(error);
  }
}

export async function getAdminApplications(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const { status } = req.query as Record<string, string>;
    const filter: Record<string, unknown> = {};
    if (status) filter.status = status;

    const applications = await TrialApplication.find(filter)
      .populate('trialId')
      .sort({ applicationDate: -1 });
    sendSuccess(res, 'Admin applications retrieved successfully.', applications);
  } catch (error) {
    next(error);
  }
}

export async function getAdminReports(_req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const [
      usersByRole,
      verificationsByStatus,
      trialsByStatus,
      applicationsByStatus,
    ] = await Promise.all([
      User.aggregate([{ $group: { _id: '$role', count: { $sum: 1 } } }]),
      User.aggregate([
        { $match: { role: { $in: ['player', 'coach'] } } },
        { $group: { _id: '$verificationStatus', count: { $sum: 1 } } },
      ]),
      Trial.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
      TrialApplication.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
    ]);

    sendSuccess(res, 'Platform reports retrieved successfully.', {
      usersByRole,
      verificationsByStatus,
      trialsByStatus,
      applicationsByStatus,
    });
  } catch (error) {
    next(error);
  }
}

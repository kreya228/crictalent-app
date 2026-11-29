import { Response, NextFunction } from 'express';
import { AuthRequest } from '../middleware/auth.middleware';
import { loginUser, registerUser, sanitizeUser } from '../services/auth.service';
import { PlayerProfile } from '../models/PlayerProfile';
import { CoachProfile } from '../models/CoachProfile';
import { sendError, sendSuccess } from '../utils/ApiResponse';

export async function register(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const { role } = req.body;
    if (role === 'admin') {
      sendError(res, 'Admin accounts cannot be created via public registration.', 403);
      return;
    }

    const result = await registerUser(req.body);
    sendSuccess(res, 'Account registered successfully.', result, 201);
  } catch (error) {
    next(error);
  }
}

export async function login(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const { email, password } = req.body;
    const result = await loginUser(email, password);
    sendSuccess(res, 'Login successful.', result, 200);
  } catch (error) {
    next(error);
  }
}

export async function getMe(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    if (!req.user) {
      sendError(res, 'Authentication required.', 401);
      return;
    }

    let profile = null;
    if (req.user.role === 'player') {
      profile = await PlayerProfile.findOne({ userId: req.user._id });
    } else if (req.user.role === 'coach') {
      profile = await CoachProfile.findOne({ userId: req.user._id });
    }

    sendSuccess(res, 'Current user retrieved successfully.', {
      user: sanitizeUser(req.user),
      profile,
    });
  } catch (error) {
    next(error);
  }
}

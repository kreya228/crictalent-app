import { Response, NextFunction } from 'express';
import { UserRole } from '../models/User';
import { sendError } from '../utils/ApiResponse';
import { AuthRequest } from './auth.middleware';

export function requireRole(...roles: UserRole[]) {
  return (req: AuthRequest, res: Response, next: NextFunction): void => {
    if (!req.user) {
      sendError(res, 'Authentication required.', 401);
      return;
    }
    if (!roles.includes(req.user.role)) {
      sendError(res, 'You do not have permission to access this resource.', 403);
      return;
    }
    next();
  };
}

export const requirePlayer = requireRole('player');
export const requireCoach = requireRole('coach');
export const requireAdmin = requireRole('admin');
export const requirePlayerOrCoach = requireRole('player', 'coach');

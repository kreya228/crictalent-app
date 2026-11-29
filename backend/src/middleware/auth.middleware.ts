import { Request, Response, NextFunction } from 'express';
import { verifyToken } from '../utils/generateToken';
import { User, IUser } from '../models/User';
import { sendError } from '../utils/ApiResponse';

export interface AuthRequest extends Request {
  user?: IUser;
}

export async function authenticate(
  req: AuthRequest,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      sendError(res, 'Authentication token is missing.', 401);
      return;
    }

    const token = authHeader.split(' ')[1];
    let decoded: { id: string };
    try {
      decoded = verifyToken(token) as { id: string };
    } catch {
      sendError(res, 'Token is invalid or has expired. Please log in again.', 401);
      return;
    }

    const user = await User.findById(decoded.id).select('-password');
    if (!user) {
      sendError(res, 'User account not found.', 401);
      return;
    }
    if (!user.accountActive) {
      sendError(res, 'Your account has been deactivated. Please contact support.', 403);
      return;
    }

    req.user = user;
    next();
  } catch (error) {
    next(error);
  }
}

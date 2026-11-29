import { Response, NextFunction } from 'express';
import { AuthRequest } from '../middleware/auth.middleware';
import { Notification } from '../models/Notification';
import { sendError, sendSuccess } from '../utils/ApiResponse';

export async function getMyNotifications(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const notifications = await Notification.find({ userId: req.user!._id })
      .sort({ createdAt: -1 })
      .limit(50);
    sendSuccess(res, 'Notifications retrieved successfully.', notifications);
  } catch (error) {
    next(error);
  }
}

export async function markNotificationRead(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const notification = await Notification.findById(req.params.id);
    if (!notification) {
      sendError(res, 'Notification not found.', 404);
      return;
    }
    if (notification.userId.toString() !== req.user!._id.toString()) {
      sendError(res, 'You can only update your own notifications.', 403);
      return;
    }

    notification.isRead = true;
    await notification.save();
    sendSuccess(res, 'Notification marked as read.', notification);
  } catch (error) {
    next(error);
  }
}

export async function markAllNotificationsRead(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    await Notification.updateMany(
      { userId: req.user!._id, isRead: false },
      { $set: { isRead: true } },
    );
    sendSuccess(res, 'All notifications marked as read.', null);
  } catch (error) {
    next(error);
  }
}

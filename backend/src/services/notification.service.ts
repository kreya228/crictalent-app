import mongoose from 'mongoose';
import { Notification, NotificationType } from '../models/Notification';

export async function createNotification(
  userId: mongoose.Types.ObjectId | string,
  title: string,
  message: string,
  type: NotificationType = 'general',
): Promise<void> {
  try {
    await Notification.create({ userId, title, message, type });
  } catch (error) {
    // Don't throw — notification failure should never break main flow
    console.error('Failed to create notification:', error);
  }
}

import { User, IUser } from '../models/User';
import { PlayerProfile } from '../models/PlayerProfile';
import { CoachProfile } from '../models/CoachProfile';
import { generateToken } from '../utils/generateToken';

export interface SafeUser {
  id: string;
  fullName: string;
  email: string;
  role: IUser['role'];
  mobileNumber?: string;
  accountActive: boolean;
  verificationStatus: IUser['verificationStatus'];
  verificationRejectionReason?: string;
  profileImageUri?: string;
  createdAt: Date;
}

export function sanitizeUser(user: IUser): SafeUser {
  return {
    id: user._id.toString(),
    fullName: user.fullName,
    email: user.email,
    role: user.role,
    mobileNumber: user.mobileNumber,
    accountActive: user.accountActive,
    verificationStatus: user.verificationStatus,
    verificationRejectionReason: user.verificationRejectionReason,
    profileImageUri: user.profileImageUri,
    createdAt: user.createdAt,
  };
}

export async function registerUser(input: {
  fullName: string;
  email: string;
  password: string;
  role: 'player' | 'coach';
  mobileNumber?: string;
  age?: number;
  city?: string;
  cricketRole?: string;
  battingStyle?: string;
  bowlingStyle?: string;
  academyName?: string;
  coachingExperience?: number;
  coachingSpecialization?: string;
}) {
  const existing = await User.findOne({ email: input.email.toLowerCase().trim() });
  if (existing) {
    const err = new Error('An account with this email already exists.') as Error & { statusCode?: number };
    err.statusCode = 409;
    throw err;
  }

  const user = await User.create({
    fullName: input.fullName,
    email: input.email,
    password: input.password,
    role: input.role,
    mobileNumber: input.mobileNumber ?? '',
    accountActive: true,
    verificationStatus: 'pending',
  });

  if (input.role === 'player') {
    await PlayerProfile.create({
      userId: user._id,
      fullName: user.fullName,
      email: user.email,
      mobileNumber: input.mobileNumber ?? '',
      age: input.age ?? null,
      city: input.city ?? '',
      playerRole: input.cricketRole ?? '',
      battingStyle: input.battingStyle ?? '',
      bowlingStyle: input.bowlingStyle ?? '',
    });
  } else if (input.role === 'coach') {
    await CoachProfile.create({
      userId: user._id,
      fullName: user.fullName,
      email: user.email,
      mobileNumber: input.mobileNumber ?? '',
      academyName: input.academyName ?? '',
      city: input.city ?? '',
      coachingExperience: input.coachingExperience ?? null,
      coachingSpecialization: input.coachingSpecialization ?? '',
    });
  }

  const token = generateToken({ id: user._id.toString(), role: user.role });
  return { user: sanitizeUser(user), token };
}

export async function loginUser(email: string, password: string) {
  const user = await User.findOne({ email: email.toLowerCase().trim() }).select('+password');
  if (!user) {
    const err = new Error('Invalid email or password.') as Error & { statusCode?: number };
    err.statusCode = 401;
    throw err;
  }

  if (!user.accountActive) {
    const err = new Error('Your account has been deactivated. Please contact admin.') as Error & { statusCode?: number };
    err.statusCode = 403;
    throw err;
  }

  const isMatch = await user.comparePassword(password);
  if (!isMatch) {
    const err = new Error('Invalid email or password.') as Error & { statusCode?: number };
    err.statusCode = 401;
    throw err;
  }

  const token = generateToken({ id: user._id.toString(), role: user.role });
  return { user: sanitizeUser(user), token };
}

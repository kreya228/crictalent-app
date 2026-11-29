import mongoose, { Document, Schema } from 'mongoose';

export interface IPlayerProfile extends Document {
  userId: mongoose.Types.ObjectId;
  fullName: string;
  email: string;
  mobileNumber: string;
  age: number | null;
  city: string;
  playerRole: string;
  battingStyle: string;
  bowlingStyle: string;
  experienceYears: number | null;
  academyName: string;
  awards: string[];
  achievements: string[];
  profileImageUri?: string;
  createdAt: Date;
  updatedAt: Date;
}

const PlayerProfileSchema = new Schema<IPlayerProfile>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    fullName: { type: String, required: true, trim: true },
    email: { type: String, required: true, lowercase: true, trim: true },
    mobileNumber: { type: String, default: '' },
    age: { type: Number, default: null },
    city: { type: String, default: '', trim: true },
    playerRole: { type: String, default: '', trim: true },
    battingStyle: { type: String, default: '', trim: true },
    bowlingStyle: { type: String, default: '', trim: true },
    experienceYears: { type: Number, default: null },
    academyName: { type: String, default: '' },
    awards: [{ type: String }],
    achievements: [{ type: String }],
    profileImageUri: { type: String },
  },
  { timestamps: true },
);

// Indexes for discovery/search
PlayerProfileSchema.index({ city: 1 });
PlayerProfileSchema.index({ playerRole: 1 });
PlayerProfileSchema.index({ battingStyle: 1 });
PlayerProfileSchema.index({ bowlingStyle: 1 });
PlayerProfileSchema.index({ userId: 1 }, { unique: true });

export const PlayerProfile = mongoose.model<IPlayerProfile>('PlayerProfile', PlayerProfileSchema);

import mongoose, { Document, Schema } from 'mongoose';

export interface ICoachProfile extends Document {
  userId: mongoose.Types.ObjectId;
  fullName: string;
  email: string;
  mobileNumber: string;
  academyName: string;
  city: string;
  coachingExperience: number | null;
  coachingSpecialization: string;
  profileImageUri?: string;
  createdAt: Date;
  updatedAt: Date;
}

const CoachProfileSchema = new Schema<ICoachProfile>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    fullName: { type: String, required: true, trim: true },
    email: { type: String, required: true, lowercase: true, trim: true },
    mobileNumber: { type: String, default: '' },
    academyName: { type: String, default: '', trim: true },
    city: { type: String, default: '', trim: true },
    coachingExperience: { type: Number, default: null },
    coachingSpecialization: { type: String, default: '', trim: true },
    profileImageUri: { type: String },
  },
  { timestamps: true },
);

// Indexes
CoachProfileSchema.index({ city: 1 });
CoachProfileSchema.index({ academyName: 1 });
CoachProfileSchema.index({ coachingSpecialization: 1 });
CoachProfileSchema.index({ userId: 1 }, { unique: true });

export const CoachProfile = mongoose.model<ICoachProfile>('CoachProfile', CoachProfileSchema);

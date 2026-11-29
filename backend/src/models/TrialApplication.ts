import mongoose, { Document, Schema } from 'mongoose';

export type ApplicationStatus = 'pending' | 'shortlisted' | 'selected' | 'rejected';

export interface ITrialApplication extends Document {
  trialId: mongoose.Types.ObjectId;
  playerId: mongoose.Types.ObjectId;
  coachId: mongoose.Types.ObjectId;
  status: ApplicationStatus;
  applicationDate: Date;
  updatedAt: Date;
  createdAt: Date;
}

const TrialApplicationSchema = new Schema<ITrialApplication>(
  {
    trialId: { type: Schema.Types.ObjectId, ref: 'Trial', required: true },
    playerId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    coachId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    status: {
      type: String,
      enum: ['pending', 'shortlisted', 'selected', 'rejected'],
      default: 'pending',
    },
    applicationDate: { type: Date, default: Date.now },
  },
  { timestamps: true },
);

// Prevent duplicate applications
TrialApplicationSchema.index({ trialId: 1, playerId: 1 }, { unique: true });
TrialApplicationSchema.index({ playerId: 1 });
TrialApplicationSchema.index({ coachId: 1 });
TrialApplicationSchema.index({ status: 1 });

export const TrialApplication = mongoose.model<ITrialApplication>(
  'TrialApplication',
  TrialApplicationSchema,
);

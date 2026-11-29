import mongoose, { Document, Schema } from 'mongoose';

export type TrialStatus = 'active' | 'closed' | 'cancelled';

export interface ITrial extends Document {
  coachId: mongoose.Types.ObjectId;
  trialName: string;
  academyName: string;
  description: string;
  location: string;
  trialDate: string;       // YYYY-MM-DD
  reportingTime: string;
  applicationDeadline: string; // YYYY-MM-DD
  minAge: number;
  maxAge: number;
  requiredRole: string;
  eligibilityCriteria: string;
  contactInformation: string;
  status: TrialStatus;
  createdAt: Date;
  updatedAt: Date;
}

const TrialSchema = new Schema<ITrial>(
  {
    coachId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    trialName: { type: String, required: true, trim: true },
    academyName: { type: String, required: true, trim: true },
    description: { type: String, required: true },
    location: { type: String, required: true, trim: true },
    trialDate: {
      type: String,
      required: true,
      match: [/^\d{4}-\d{2}-\d{2}$/, 'Trial date must be in YYYY-MM-DD format.'],
    },
    reportingTime: { type: String, required: true },
    applicationDeadline: {
      type: String,
      required: true,
      match: [/^\d{4}-\d{2}-\d{2}$/, 'Deadline must be in YYYY-MM-DD format.'],
    },
    minAge: { type: Number, required: true, min: 1, max: 100 },
    maxAge: { type: Number, required: true, min: 1, max: 100 },
    requiredRole: { type: String, required: true, trim: true },
    eligibilityCriteria: { type: String, required: true },
    contactInformation: { type: String, required: true },
    status: { type: String, enum: ['active', 'closed', 'cancelled'], default: 'active' },
  },
  { timestamps: true },
);

TrialSchema.index({ location: 1 });
TrialSchema.index({ status: 1 });
TrialSchema.index({ applicationDeadline: 1 });
TrialSchema.index({ trialDate: 1 });

export const Trial = mongoose.model<ITrial>('Trial', TrialSchema);

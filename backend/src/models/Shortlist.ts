import mongoose, { Document, Schema } from 'mongoose';

export interface IShortlist extends Document {
  coachId: mongoose.Types.ObjectId;
  playerId: mongoose.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const ShortlistSchema = new Schema<IShortlist>(
  {
    coachId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    playerId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { timestamps: true },
);

// Prevent duplicate shortlist entries
ShortlistSchema.index({ coachId: 1, playerId: 1 }, { unique: true });
ShortlistSchema.index({ coachId: 1 });

export const Shortlist = mongoose.model<IShortlist>('Shortlist', ShortlistSchema);

import mongoose, { Document, Schema } from 'mongoose';

export type VideoCategory =
  | 'Batting'
  | 'Bowling'
  | 'Fielding'
  | 'Wicketkeeping'
  | 'Practice'
  | 'Match Highlights';

export interface IVideo extends Document {
  playerId: mongoose.Types.ObjectId;
  title: string;
  category: VideoCategory;
  description: string;
  videoUri: string;
  thumbnailUri?: string;
  uploadDate: Date;
  createdAt: Date;
  updatedAt: Date;
}

const VideoSchema = new Schema<IVideo>(
  {
    playerId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    title: { type: String, required: true, trim: true },
    category: {
      type: String,
      enum: ['Batting', 'Bowling', 'Fielding', 'Wicketkeeping', 'Practice', 'Match Highlights'],
      required: true,
    },
    description: { type: String, default: '' },
    videoUri: { type: String, required: true },
    thumbnailUri: { type: String },
    uploadDate: { type: Date, default: Date.now },
  },
  { timestamps: true },
);

VideoSchema.index({ playerId: 1, uploadDate: -1 });

export const Video = mongoose.model<IVideo>('Video', VideoSchema);

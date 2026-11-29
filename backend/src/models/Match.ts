import mongoose, { Document, Schema } from 'mongoose';

export type MatchFormat = 'T20' | 'ODI' | 'Test';
export type MatchResult = 'Won' | 'Lost' | 'Draw' | 'No Result';
export type DismissalStatus = 'Out' | 'Not Out';

export interface IBattingPerformance {
  runsScored: number;
  ballsFaced: number;
  fours: number;
  sixes: number;
  dismissalStatus: DismissalStatus;
}

export interface IBowlingPerformance {
  oversBowled: string; // e.g. "4.2" means 4 overs 2 balls
  maidens: number;
  runsConceded: number;
  wicketsTaken: number;
}

export interface IMatch extends Document {
  playerId: mongoose.Types.ObjectId;
  matchName: string;
  opponentTeam: string;
  date: string; // YYYY-MM-DD
  format: MatchFormat;
  venue: string;
  result: MatchResult;
  batting: IBattingPerformance;
  bowling: IBowlingPerformance;
  createdAt: Date;
  updatedAt: Date;
}

const MatchSchema = new Schema<IMatch>(
  {
    playerId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    matchName: { type: String, required: true, trim: true },
    opponentTeam: { type: String, required: true, trim: true },
    date: {
      type: String,
      required: true,
      match: [/^\d{4}-\d{2}-\d{2}$/, 'Date must be in YYYY-MM-DD format.'],
    },
    format: { type: String, enum: ['T20', 'ODI', 'Test'], required: true },
    venue: { type: String, required: true, trim: true },
    result: { type: String, enum: ['Won', 'Lost', 'Draw', 'No Result'], required: true },
    batting: {
      runsScored: { type: Number, required: true, min: 0 },
      ballsFaced: { type: Number, required: true, min: 0 },
      fours: { type: Number, required: true, min: 0 },
      sixes: { type: Number, required: true, min: 0 },
      dismissalStatus: { type: String, enum: ['Out', 'Not Out'], required: true },
    },
    bowling: {
      oversBowled: { type: String, required: true },
      maidens: { type: Number, required: true, min: 0 },
      runsConceded: { type: Number, required: true, min: 0 },
      wicketsTaken: { type: Number, required: true, min: 0, max: 10 },
    },
  },
  { timestamps: true },
);

MatchSchema.index({ playerId: 1, date: -1 });

export const Match = mongoose.model<IMatch>('Match', MatchSchema);

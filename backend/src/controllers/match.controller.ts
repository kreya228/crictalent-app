import { Response, NextFunction } from 'express';
import { AuthRequest } from '../middleware/auth.middleware';
import { Match, IMatch } from '../models/Match';
import { sendError, sendSuccess } from '../utils/ApiResponse';

function oversToBalls(overs: string): number {
  const trimmed = String(overs).trim();
  if (!/^\d+(\.\d+)?$/.test(trimmed)) {
    throw new Error('Overs must be a valid number (e.g. 4 or 4.2).');
  }
  const [wholePart, ballPart = '0'] = trimmed.split('.');
  const completedOvers = parseInt(wholePart, 10);
  const balls = parseInt(ballPart, 10);
  if (ballPart.length > 1 || balls < 0 || balls > 5) {
    throw new Error('Balls in overs must be between 0 and 5 (e.g. 4.2 means 4 overs and 2 balls).');
  }
  return completedOvers * 6 + balls;
}

function ballsToOvers(totalBalls: number): string {
  const completedOvers = Math.floor(totalBalls / 6);
  const remainingBalls = totalBalls % 6;
  return `${completedOvers}.${remainingBalls}`;
}

function calculateStats(matches: IMatch[]) {
  let totalRuns = 0;
  let totalBallsFaced = 0;
  let totalFours = 0;
  let totalSixes = 0;
  let dismissals = 0;
  let totalBallsBowled = 0;
  let totalMaidens = 0;
  let totalRunsConceded = 0;
  let totalWickets = 0;

  for (const m of matches) {
    totalRuns += m.batting.runsScored;
    totalBallsFaced += m.batting.ballsFaced;
    totalFours += m.batting.fours;
    totalSixes += m.batting.sixes;
    if (m.batting.dismissalStatus === 'Out') dismissals += 1;

    totalBallsBowled += oversToBalls(m.bowling.oversBowled);
    totalMaidens += m.bowling.maidens;
    totalRunsConceded += m.bowling.runsConceded;
    totalWickets += m.bowling.wicketsTaken;
  }

  const battingStrikeRate =
    totalBallsFaced > 0 ? Number(((totalRuns / totalBallsFaced) * 100).toFixed(2)) : null;
  const battingAverage =
    dismissals > 0 ? Number((totalRuns / dismissals).toFixed(2)) : totalRuns > 0 ? totalRuns : null;
  const bowlingEconomy =
    totalBallsBowled > 0
      ? Number(((totalRunsConceded / totalBallsBowled) * 6).toFixed(2))
      : null;

  return {
    totalMatches: matches.length,
    totalRuns,
    totalWickets,
    totalBallsFaced,
    totalFours,
    totalSixes,
    totalRunsConceded,
    totalMaidens,
    totalBallsBowled,
    totalOvers: ballsToOvers(totalBallsBowled),
    battingStrikeRate,
    battingAverage,
    bowlingEconomy,
  };
}

function validateMatchPayload(body: Record<string, unknown>): string | null {
  const { matchName, opponentTeam, date, format, venue, result, batting, bowling } = body as {
    matchName?: string;
    opponentTeam?: string;
    date?: string;
    format?: string;
    venue?: string;
    result?: string;
    batting?: {
      runsScored: number;
      ballsFaced: number;
      fours: number;
      sixes: number;
      dismissalStatus: string;
    };
    bowling?: {
      oversBowled: string;
      maidens: number;
      runsConceded: number;
      wicketsTaken: number;
    };
  };

  if (!matchName?.trim() || !opponentTeam?.trim() || !venue?.trim()) {
    return 'Match name, opponent team, and venue are required.';
  }
  if (!['T20', 'ODI', 'Test'].includes(String(format))) {
    return 'Format must be T20, ODI, or Test.';
  }
  if (!['Won', 'Lost', 'Draw', 'No Result'].includes(String(result))) {
    return 'Result must be Won, Lost, Draw, or No Result.';
  }
  if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    return 'Date must be in YYYY-MM-DD format.';
  }
  if (!batting || !bowling) {
    return 'Batting and bowling performance details are required.';
  }
  const counts = [
    batting.runsScored,
    batting.ballsFaced,
    batting.fours,
    batting.sixes,
    bowling.maidens,
    bowling.runsConceded,
    bowling.wicketsTaken,
  ];
  if (counts.some((v) => !Number.isInteger(v) || v < 0)) {
    return 'Performance numbers must be non-negative integers.';
  }
  if (!['Out', 'Not Out'].includes(batting.dismissalStatus)) {
    return 'Dismissal status must be Out or Not Out.';
  }
  if (batting.fours * 4 + batting.sixes * 6 > batting.runsScored) {
    return 'Runs scored must include runs from fours and sixes.';
  }
  if (bowling.wicketsTaken > 10) {
    return 'Wickets taken cannot exceed 10.';
  }
  try {
    const ballsBowled = oversToBalls(bowling.oversBowled);
    if (bowling.maidens > Math.floor(ballsBowled / 6)) {
      return 'Maiden overs cannot exceed completed overs bowled.';
    }
  } catch (e) {
    return (e as Error).message;
  }
  return null;
}

export async function createMatch(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const validationError = validateMatchPayload(req.body);
    if (validationError) {
      sendError(res, validationError, 422);
      return;
    }

    const match = await Match.create({
      ...req.body,
      playerId: req.user!._id,
    });

    sendSuccess(res, 'Match record created successfully.', match, 201);
  } catch (error) {
    next(error);
  }
}

export async function getMatches(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const playerId = (req.query.playerId as string) || req.user!._id.toString();
    const matches = await Match.find({ playerId }).sort({ date: -1 });
    const statistics = calculateStats(matches);

    sendSuccess(res, 'Matches retrieved successfully.', { matches, statistics });
  } catch (error) {
    next(error);
  }
}

export async function getMatchById(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const match = await Match.findById(req.params.id);
    if (!match) {
      sendError(res, 'Match not found.', 404);
      return;
    }
    sendSuccess(res, 'Match retrieved successfully.', match);
  } catch (error) {
    next(error);
  }
}

export async function updateMatch(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const match = await Match.findById(req.params.id);
    if (!match) {
      sendError(res, 'Match not found.', 404);
      return;
    }
    if (match.playerId.toString() !== req.user!._id.toString()) {
      sendError(res, 'You can only update your own match records.', 403);
      return;
    }

    const validationError = validateMatchPayload(req.body);
    if (validationError) {
      sendError(res, validationError, 422);
      return;
    }

    const updated = await Match.findByIdAndUpdate(
      req.params.id,
      { $set: req.body },
      { new: true, runValidators: true },
    );
    sendSuccess(res, 'Match updated successfully.', updated);
  } catch (error) {
    next(error);
  }
}

export async function deleteMatch(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const match = await Match.findById(req.params.id);
    if (!match) {
      sendError(res, 'Match not found.', 404);
      return;
    }
    if (match.playerId.toString() !== req.user!._id.toString()) {
      sendError(res, 'You can only delete your own match records.', 403);
      return;
    }

    await match.deleteOne();
    sendSuccess(res, 'Match deleted successfully.', { id: req.params.id });
  } catch (error) {
    next(error);
  }
}

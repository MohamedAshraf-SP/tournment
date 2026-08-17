import { Types } from 'mongoose';
import { LeaderbordModel } from '../model/leaderbord.model.js';
import type { Match } from '../model/match.model.js';
import { pointsForTeam } from '../utils/points.js';

export interface LeaderbordRowInput {
  teamId: Types.ObjectId;
  matchId: Types.ObjectId;
  points: number;
  goals: number;
}

/** Builds the two leaderbord rows a match produces. */
export function buildRowsForMatch(
  match: Match,
  matchId: Types.ObjectId,
): LeaderbordRowInput[] {
  return [
    {
      teamId: match.team1Id,
      matchId,
      points: pointsForTeam(match, match.team1Id),
      goals: match.team1Goals,
    },
    {
      teamId: match.team2Id,
      matchId,
      points: pointsForTeam(match, match.team2Id),
      goals: match.team2Goals,
    },
  ];
}

/** Auto-generates the leaderbord rows for a freshly created match. */
export async function generateForMatch(match: Match, matchId: Types.ObjectId) {
  const rows = buildRowsForMatch(match, matchId);
  return LeaderbordModel.insertMany(rows);
}

/**
 * Replaces a match's leaderbord rows after its result changed: the old rows are
 * removed and rebuilt from the new result. Deleting first keeps the
 * {matchId, teamId} unique index happy and leaves no stale points behind.
 */
export async function regenerateForMatch(
  match: Match,
  matchId: Types.ObjectId,
) {
  await LeaderbordModel.deleteMany({ matchId });
  return generateForMatch(match, matchId);
}

export interface LeaderbordEntry {
  teamId: string;
  teamName: string;
  points: number;
  goals: number;
}

export const LEADERBORD_SORTS = ['points', 'goals'] as const;
export type LeaderbordSort = (typeof LEADERBORD_SORTS)[number];

/**
 * Leaderbord view: group by team, sum points and goals, ordered best-first.
 * `sortBy` picks the primary column; the other one breaks ties.
 */
export async function getLeaderbord(
  sortBy: LeaderbordSort = 'points',
): Promise<LeaderbordEntry[]> {
  const sort =
    sortBy === 'goals'
      ? { goals: -1 as const, points: -1 as const }
      : { points: -1 as const, goals: -1 as const };

  const rows = await LeaderbordModel.aggregate<{
    _id: Types.ObjectId;
    points: number;
    goals: number;
    team: { name: string }[];
  }>([
    {
      $group: {
        _id: '$teamId',
        points: { $sum: '$points' },
        goals: { $sum: '$goals' },
      },
    },
    {
      $lookup: {
        from: 'teams',
        localField: '_id',
        foreignField: '_id',
        as: 'team',
      },
    },
    { $sort: sort },
  ]);

  return rows.map((row) => ({
    teamId: row._id.toString(),
    teamName: row.team[0]?.name ?? 'Unknown team',
    points: row.points,
    goals: row.goals,
  }));
}

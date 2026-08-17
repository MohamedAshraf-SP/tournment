import type { Types } from 'mongoose';
import type { Match } from '../model/match.model.js';

export const WIN_POINTS = 3;
export const DRAW_POINTS = 1;
export const LOSS_POINTS = 0;

/**
 * Points earned by `teamId` in `match`.
 *   draw     -> both teams get 1
 *   non-draw -> winner gets 3, loser gets 0
 */
export function pointsForTeam(match: Match, teamId: Types.ObjectId): number {
  if (match.result === 'draw') return DRAW_POINTS;
  return match.winnerTeamId?.equals(teamId) ? WIN_POINTS : LOSS_POINTS;
}

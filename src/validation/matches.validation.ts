import { Types, isValidObjectId } from 'mongoose';
import { HttpError } from '../middleware/error.js';
import { MATCH_RESULTS, type MatchResult } from '../model/match.model.js';

/** The editable part of a match: its score and outcome. */
export interface MatchResultBody {
  result: MatchResult;
  winnerTeamId: Types.ObjectId | null;
  team1Goals: number;
  team2Goals: number;
}

export interface CreateMatchBody extends MatchResultBody {
  team1Id: Types.ObjectId;
  team2Id: Types.ObjectId;
}

export type UpdateMatchResultBody = MatchResultBody;

function requireObjectId(value: unknown, field: string): Types.ObjectId {
  if (typeof value !== 'string' || !isValidObjectId(value)) {
    throw new HttpError(400, `"${field}" is required and must be a valid team id`);
  }
  return new Types.ObjectId(value);
}

function requireGoals(value: unknown, field: string): number {
  if (!Number.isInteger(value) || (value as number) < 0) {
    throw new HttpError(400, `"${field}" must be an integer of 0 or more`);
  }
  return value as number;
}

/**
 * Validates a result — the score, the outcome and the winner — against the two
 * teams that played. Shared by create and update, which differ only in where
 * the two team ids come from: the body on create, the stored match on update.
 */
function validateResult(
  body: Record<string, unknown>,
  team1: Types.ObjectId,
  team2: Types.ObjectId,
): MatchResultBody {
  const { result, winnerTeamId, team1Goals, team2Goals } = body;

  if (typeof result !== 'string' || !MATCH_RESULTS.includes(result as MatchResult)) {
    throw new HttpError(
      400,
      `"result" must be one of: ${MATCH_RESULTS.join(', ')}`,
    );
  }

  const goals1 = requireGoals(team1Goals, 'team1Goals');
  const goals2 = requireGoals(team2Goals, 'team2Goals');

  let winner: Types.ObjectId | null = null;

  if (result === 'non-draw') {
    // Winner is mandatory on a non-draw, and must be one of the two teams.
    winner = requireObjectId(winnerTeamId, 'winnerTeamId');
    if (!winner.equals(team1) && !winner.equals(team2)) {
      throw new HttpError(
        400,
        '"winnerTeamId" must be either "team1Id" or "team2Id"',
      );
    }

    // The score has to agree with the stated result and winner.
    if (goals1 === goals2) {
      throw new HttpError(
        400,
        'A non-draw must have different goal counts for each team',
      );
    }

    const scoredMore = goals1 > goals2 ? team1 : team2;
    if (!winner.equals(scoredMore)) {
      throw new HttpError(
        400,
        '"winnerTeamId" must be the team that scored more goals',
      );
    }
  } else {
    if (winnerTeamId != null) {
      throw new HttpError(400, 'A draw cannot have a "winnerTeamId"');
    }

    if (goals1 !== goals2) {
      throw new HttpError(400, 'A draw must have equal goals for both teams');
    }
  }

  return {
    result: result as MatchResult,
    winnerTeamId: winner,
    team1Goals: goals1,
    team2Goals: goals2,
  };
}

/** Validates the POST /api/matches body. */
export function validateCreateMatch(body: unknown): CreateMatchBody {
  const fields = (body ?? {}) as Record<string, unknown>;

  const team1 = requireObjectId(fields.team1Id, 'team1Id');
  const team2 = requireObjectId(fields.team2Id, 'team2Id');

  if (team1.equals(team2)) {
    throw new HttpError(400, 'A team cannot play against itself');
  }

  return {
    team1Id: team1,
    team2Id: team2,
    ...validateResult(fields, team1, team2),
  };
}

/**
 * Validates the PATCH /api/matches/:id body against the teams already stored on
 * the match. Only the result is editable: the pairing itself is fixed, since
 * every pair plays exactly once.
 */
export function validateUpdateMatchResult(
  body: unknown,
  team1: Types.ObjectId,
  team2: Types.ObjectId,
): UpdateMatchResultBody {
  const fields = (body ?? {}) as Record<string, unknown>;

  // Reject an attempted re-pairing outright rather than ignoring it silently.
  for (const field of ['team1Id', 'team2Id'] as const) {
    if (fields[field] != null) {
      throw new HttpError(
        400,
        `"${field}" cannot be changed; only the result of a match is editable`,
      );
    }
  }

  return validateResult(fields, team1, team2);
}

import { Types, isValidObjectId } from 'mongoose';
import { MatchModel, type MatchResult } from '../model/match.model.js';
import { TeamModel } from '../model/team.model.js';
import { generateForMatch, regenerateForMatch } from './leaderbord.service.js';

export interface CreateMatchInput {
  team1Id: Types.ObjectId;
  team2Id: Types.ObjectId;
  result: MatchResult;
  winnerTeamId: Types.ObjectId | null;
  team1Goals: number;
  team2Goals: number;
}

export async function listMatches() {
  return MatchModel.find()
    .sort({ createdAt: -1 })
    .populate('team1Id team2Id winnerTeamId', 'name')
    .lean();
}

/** Returns the ids among `ids` that have no matching team. */
export async function findMissingTeamIds(
  ids: Types.ObjectId[],
): Promise<string[]> {
  const found = await TeamModel.find({ _id: { $in: ids } })
    .select('_id')
    .lean();
  const foundIds = new Set(found.map((team) => team._id.toString()));
  return ids.map(String).filter((id) => !foundIds.has(id));
}

/** True when these two teams have already met. Every pair plays exactly once,
 *  so the check ignores which side each team was listed on. */
export async function pairingExists(
  team1Id: Types.ObjectId,
  team2Id: Types.ObjectId,
): Promise<boolean> {
  const existing = await MatchModel.exists({
    $or: [
      { team1Id, team2Id },
      { team1Id: team2Id, team2Id: team1Id },
    ],

  });
  return existing !== null;
}

/** Creates the match, then auto-generates its leaderbord rows. */
export async function createMatch(input: CreateMatchInput) {
  const created = await MatchModel.create(input);
  const match = created.toObject();

  await generateForMatch(match, created._id);

  return match;
}

/** Returns null when no match has this id. */
export async function findMatch(id: string) {
  if (!isValidObjectId(id)) return null;
  return MatchModel.findById(id).lean();
}

export interface UpdateMatchResultInput {
  result: MatchResult;
  winnerTeamId: Types.ObjectId | null;
  team1Goals: number;
  team2Goals: number;
}

/**
 * Rewrites a match's result, then replaces its leaderbord rows so the standings
 * reflect the new score. Returns null when no match has this id.
 */
export async function updateMatchResult(
  id: string,
  input: UpdateMatchResultInput,
) {
  if (!isValidObjectId(id)) return null;

  const updated = await MatchModel.findByIdAndUpdate(id, input, {
    returnDocument: 'after',
    runValidators: true,
  }).lean();
  if (!updated) return null;

  await regenerateForMatch(updated, updated._id);

  return updated;
}

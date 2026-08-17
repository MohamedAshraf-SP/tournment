import { isValidObjectId } from 'mongoose';
import { HttpError } from '../middleware/error.js';
import { TeamModel } from '../model/team.model.js';

export interface CreateTeamInput {
  name: string;
}

export async function listTeams() {
  return TeamModel.find().sort({ name: 1 }).lean();
}

export async function findTeam(id: string) {
  if (!isValidObjectId(id)) return null;
  return TeamModel.findById(id).lean();
}

export async function createTeam(input: CreateTeamInput) {
  try {
    const created = await TeamModel.create({ name: input.name });
    return created.toObject();
  } catch (err) {
    // The name index is unique — surface a clash as a 409 rather than a 500.
    if (isDuplicateKeyError(err)) {
      throw new HttpError(409, `A team named "${input.name}" already exists`);
    }
    throw err;
  }
}

export interface UpdateTeamInput {
  name: string;
}

/** Returns null when no team matches the id. Matches are linked by id, so a
 *  rename needs no cascade. */
export async function updateTeam(id: string, input: UpdateTeamInput) {
  if (!isValidObjectId(id)) return null;

  try {
    return await TeamModel.findByIdAndUpdate(
      id,
      { name: input.name },
      { new: true, runValidators: true },
    ).lean();
  } catch (err) {
    // The name index is unique — surface a clash as a 409 rather than a 500.
    if (isDuplicateKeyError(err)) {
      throw new HttpError(409, `A team named "${input.name}" already exists`);
    }
    throw err;
  }
}

function isDuplicateKeyError(err: unknown): boolean {
  return (
    typeof err === 'object' &&
    err !== null &&
    (err as { code?: unknown }).code === 11000
  );
}

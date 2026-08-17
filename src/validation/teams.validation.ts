import { HttpError } from '../middleware/error.js';

export interface CreateTeamBody {
  teamName: string;
}

/** Validates the POST /api/teams body. */
export function validateCreateTeam(body: unknown): CreateTeamBody {
  const { teamName, name } = (body ?? {}) as {
    teamName?: unknown;
    name?: unknown;
  };
  const value = teamName ?? name;

  if (typeof value !== 'string' || value.trim() === '') {
    throw new HttpError(
      400,
      '"teamName" is required and must be a non-empty string',
    );
  }

  return { teamName: value.trim() };
}

export interface UpdateTeamBody {
  teamName: string;
}

/** Validates the PATCH /api/teams/:id body. */
export function validateUpdateTeam(body: unknown): UpdateTeamBody {
  const { teamName, name } = (body ?? {}) as {
    teamName?: unknown;
    name?: unknown;
  };
  const value = teamName ?? name;

  if (typeof value !== 'string' || value.trim() === '') {
    throw new HttpError(
      400,
      '"teamName" is required and must be a non-empty string',
    );
  }

  return { teamName: value.trim() };
}

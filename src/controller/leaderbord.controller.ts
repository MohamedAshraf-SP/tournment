import type { NextFunction, Request, Response } from 'express';
import { HttpError } from '../middleware/error.js';
import * as service from '../service/leaderbord.service.js';
import type { LeaderbordSort } from '../service/leaderbord.service.js';

const { LEADERBORD_SORTS } = service;

/** Reads ?sortBy=points|goals, defaulting to points. */
function parseSortBy(value: unknown): LeaderbordSort {
  if (value === undefined) return 'points';

  if (
    typeof value !== 'string' ||
    !LEADERBORD_SORTS.includes(value as LeaderbordSort)
  ) {
    throw new HttpError(
      400,
      `"sortBy" must be one of: ${LEADERBORD_SORTS.join(', ')}`,
    );
  }

  return value as LeaderbordSort;
}

export async function getAll(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const entries = await service.getLeaderbord(parseSortBy(req.query.sortBy));
    // View shape: team name + both totals, so the ordering is visible either way.
    res.json(
      entries.map((entry) => ({
        teamName: entry.teamName,
        points: entry.points,
        goals: entry.goals,
      })),
    );
  } catch (err) {
    next(err);
  }
}

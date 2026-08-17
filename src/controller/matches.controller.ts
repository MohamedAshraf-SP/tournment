import type { NextFunction, Request, Response } from 'express';
import { HttpError } from '../middleware/error.js';
import * as service from '../service/matches.service.js';
import {
  validateCreateMatch,
  validateUpdateMatchResult,
} from '../validation/matches.validation.js';

export async function getAll(
  _req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    res.json(await service.listMatches());
  } catch (err) {
    next(err);
  }
}

export async function create(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const input = validateCreateMatch(req.body);

    const missing = await service.findMissingTeamIds([
      input.team1Id,
      input.team2Id,
    ]);
    if (missing.length > 0) {
      throw new HttpError(404, `Team not found: ${missing.join(', ')}`);
    }

    if (await service.pairingExists(input.team1Id, input.team2Id)) {
      throw new HttpError(409, 'These two teams have already played each other');
    }

    res.status(201).json(await service.createMatch(input));
  } catch (err) {
    next(err);
  }
}

export async function updateResult(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const { id } = req.params;
    if (typeof id !== 'string') {
      throw new HttpError(400, '"id" is required');
    }

    // The stored match supplies the teams the new result is validated against,
    // so a bad score is rejected before anything is written.
    const existing = await service.findMatch(id);
    if (!existing) throw new HttpError(404, 'Match not found');

    const input = validateUpdateMatchResult(
      req.body,
      existing.team1Id,
      existing.team2Id,
    );

    const updated = await service.updateMatchResult(id, input);
    if (!updated) throw new HttpError(404, 'Match not found');

    res.json(updated);
  } catch (err) {
    next(err);
  }
}

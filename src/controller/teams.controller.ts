import type { NextFunction, Request, Response } from 'express';
import { HttpError } from '../middleware/error.js';
import * as service from '../service/teams.service.js';
import {
  validateCreateTeam,
  validateUpdateTeam,
} from '../validation/teams.validation.js';

export async function getAll(
  _req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    res.json(await service.listTeams());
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
    const { teamName } = validateCreateTeam(req.body);
    res.status(201).json(await service.createTeam({ name: teamName }));
  } catch (err) {
    next(err);
  }
}

export async function update(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const { id } = req.params;
    if (typeof id !== 'string') {
      throw new HttpError(400, '"id" is required');
    }

    const { teamName } = validateUpdateTeam(req.body);
    const updated = await service.updateTeam(id, { name: teamName });
    if (!updated) throw new HttpError(404, 'Team not found');

    res.json(updated);
  } catch (err) {
    next(err);
  }
}

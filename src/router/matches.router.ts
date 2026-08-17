import { Router } from 'express';
import * as controller from '../controller/matches.controller.js';

const matchesRouter = Router();

matchesRouter.get('/', controller.getAll);
matchesRouter.post('/', controller.create);
// Only the result is editable — the pairing is fixed once the match exists.
matchesRouter.patch('/:id', controller.updateResult);

export { matchesRouter };

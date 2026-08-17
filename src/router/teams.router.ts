import { Router } from 'express';
import * as controller from '../controller/teams.controller.js';

const teamsRouter = Router();

// Feeds the team dropdown used when adding a match result.
teamsRouter.get('/', controller.getAll);
teamsRouter.post('/', controller.create);
teamsRouter.patch('/:id', controller.update);

export { teamsRouter };

import { Router } from 'express';
import { leaderbordRouter } from './leaderbord.router.js';
import { matchesRouter } from './matches.router.js';
import { teamsRouter } from './teams.router.js';

const apiRouter = Router();

apiRouter.use('/teams', teamsRouter);
apiRouter.use('/matches', matchesRouter);
apiRouter.use('/leaderbord', leaderbordRouter);

export { apiRouter };

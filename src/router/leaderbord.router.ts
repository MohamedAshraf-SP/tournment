import { Router } from 'express';
import * as controller from '../controller/leaderbord.controller.js';

const leaderbordRouter = Router();

leaderbordRouter.get('/', controller.getAll);

export { leaderbordRouter };

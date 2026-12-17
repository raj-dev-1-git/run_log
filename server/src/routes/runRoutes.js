import { Router } from 'express';
import {
  compareRuns,
  createRun,
  deleteRun,
  getRun,
  listRuns,
  updateRun,
} from '../controllers/runController.js';

const router = Router();

router.get('/compare', compareRuns);
router.get('/', listRuns);
router.post('/', createRun);
router.get('/:id', getRun);
router.patch('/:id', updateRun);
router.delete('/:id', deleteRun);

export default router;

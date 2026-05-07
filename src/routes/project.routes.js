import { Router } from 'express';
import {
  createProject, getProjects, getArchivedProjects,
  getProject, updateProject, deleteProject, restoreProject,
} from '../controllers/project.controller.js';
import { protect } from '../middleware/auth.middleware.js';
import { validate } from '../middleware/validate.js';
import { createProjectSchema, updateProjectSchema } from '../validators/project.validator.js';

const router = Router();
router.use(protect);

router.post('/', validate(createProjectSchema), createProject);
router.get('/archived', getArchivedProjects);
router.get('/', getProjects);
router.get('/:id', getProject);
router.put('/:id', validate(updateProjectSchema), updateProject);
router.delete('/:id', deleteProject);
router.patch('/:id/restore', restoreProject);

export default router;

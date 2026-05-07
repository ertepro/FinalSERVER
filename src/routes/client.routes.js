import { Router } from 'express';
import {
  createClient, getClients, getArchivedClients,
  getClient, updateClient, deleteClient, restoreClient,
} from '../controllers/client.controller.js';
import { protect } from '../middleware/auth.middleware.js';
import { validate } from '../middleware/validate.js';
import { createClientSchema, updateClientSchema } from '../validators/client.validator.js';

const router = Router();
router.use(protect);

router.post('/', validate(createClientSchema), createClient);
router.get('/archived', getArchivedClients);
router.get('/', getClients);
router.get('/:id', getClient);
router.put('/:id', validate(updateClientSchema), updateClient);
router.delete('/:id', deleteClient);
router.patch('/:id/restore', restoreClient);

export default router;

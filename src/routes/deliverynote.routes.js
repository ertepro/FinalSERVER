import { Router } from 'express';
import {
  createDeliveryNote, getDeliveryNotes, getDeliveryNote,
  downloadPdf, signDeliveryNote, deleteDeliveryNote,
} from '../controllers/deliverynote.controller.js';
import { protect } from '../middleware/auth.middleware.js';
import { validate } from '../middleware/validate.js';
import { createDeliveryNoteSchema, signDeliveryNoteSchema } from '../validators/deliverynote.validator.js';

const router = Router();
router.use(protect);

router.post('/', validate(createDeliveryNoteSchema), createDeliveryNote);
router.get('/', getDeliveryNotes);
router.get('/pdf/:id', downloadPdf);
router.get('/:id', getDeliveryNote);
router.patch('/:id/sign', validate(signDeliveryNoteSchema), signDeliveryNote);
router.delete('/:id', deleteDeliveryNote);

export default router;

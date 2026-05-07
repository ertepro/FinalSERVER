import { DeliveryNote } from '../models/DeliveryNote.js';
import { Project } from '../models/Project.js';
import { AppError } from '../utils/AppError.js';
import { pdfService } from '../services/pdf.service.js';

const getCompanyId = (req) => {
  if (!req.user.company) throw new AppError('No company associated. Set up your company first.', 400);
  return req.user.company._id || req.user.company;
};

/**
 * @swagger
 * /deliverynote:
 *   post:
 *     summary: Create a delivery note
 *     tags: [DeliveryNote]
 *     responses:
 *       201: { description: Delivery note created }
 */
export const createDeliveryNote = async (req, res, next) => {
  try {
    const companyId = getCompanyId(req);

    // Verify project belongs to company
    const project = await Project.findOne({ _id: req.body.project, company: companyId, deleted: false });
    if (!project) return next(new AppError('Project not found in your company.', 404));

    const note = await DeliveryNote.create({
      ...req.body,
      user: req.user._id,
      company: companyId,
      client: req.body.client || project.client,
    });

    req.io?.to(companyId.toString()).emit('deliverynote:new', { note });

    res.status(201).json({ status: 'success', data: { note } });
  } catch (err) {
    next(err);
  }
};

/**
 * @swagger
 * /deliverynote:
 *   get:
 *     summary: List delivery notes (paginated)
 *     tags: [DeliveryNote]
 *     parameters:
 *       - in: query
 *         name: page
 *         schema: { type: integer }
 *       - in: query
 *         name: limit
 *         schema: { type: integer }
 *       - in: query
 *         name: project
 *         schema: { type: string }
 *       - in: query
 *         name: client
 *         schema: { type: string }
 *       - in: query
 *         name: format
 *         schema: { type: string, enum: [material, hours] }
 *       - in: query
 *         name: signed
 *         schema: { type: boolean }
 *       - in: query
 *         name: from
 *         schema: { type: string, format: date }
 *       - in: query
 *         name: to
 *         schema: { type: string, format: date }
 *     responses:
 *       200: { description: List of delivery notes }
 */
export const getDeliveryNotes = async (req, res, next) => {
  try {
    const companyId = getCompanyId(req);
    const { page = 1, limit = 10, project, client, format, signed, from, to, sort = '-workDate' } = req.query;

    const filter = { company: companyId, deleted: false };
    if (project) filter.project = project;
    if (client) filter.client = client;
    if (format) filter.format = format;
    if (signed !== undefined) filter.signed = signed === 'true';
    if (from || to) {
      filter.workDate = {};
      if (from) filter.workDate.$gte = new Date(from);
      if (to) filter.workDate.$lte = new Date(to);
    }

    const skip = (parseInt(page) - 1) * parseInt(limit);
    const [data, totalItems] = await Promise.all([
      DeliveryNote.find(filter)
        .populate('client', 'name')
        .populate('project', 'name projectCode')
        .sort(sort)
        .skip(skip)
        .limit(parseInt(limit)),
      DeliveryNote.countDocuments(filter),
    ]);

    res.json({
      status: 'success',
      data,
      totalItems,
      totalPages: Math.ceil(totalItems / parseInt(limit)),
      currentPage: parseInt(page),
    });
  } catch (err) {
    next(err);
  }
};

/**
 * @swagger
 * /deliverynote/{id}:
 *   get:
 *     summary: Get a specific delivery note
 *     tags: [DeliveryNote]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200: { description: Delivery note data }
 */
export const getDeliveryNote = async (req, res, next) => {
  try {
    const companyId = getCompanyId(req);
    const note = await DeliveryNote.findOne({ _id: req.params.id, company: companyId })
      .populate('user', 'name email')
      .populate('client', 'name cif email phone address')
      .populate('project', 'name projectCode address');

    if (!note) return next(new AppError('Delivery note not found.', 404));
    res.json({ status: 'success', data: { note } });
  } catch (err) {
    next(err);
  }
};

/**
 * @swagger
 * /deliverynote/pdf/{id}:
 *   get:
 *     summary: Download delivery note as PDF
 *     tags: [DeliveryNote]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: PDF file
 *         content:
 *           application/pdf:
 *             schema:
 *               type: string
 *               format: binary
 */
export const downloadPdf = async (req, res, next) => {
  try {
    const companyId = getCompanyId(req);
    const note = await DeliveryNote.findOne({ _id: req.params.id, company: companyId })
      .populate('user', 'name email')
      .populate('company')
      .populate('client', 'name cif email phone address')
      .populate('project', 'name projectCode address');

    if (!note) return next(new AppError('Delivery note not found.', 404));

    pdfService.stream(note, res);
  } catch (err) {
    next(err);
  }
};

/**
 * @swagger
 * /deliverynote/{id}/sign:
 *   patch:
 *     summary: Sign a delivery note
 *     tags: [DeliveryNote]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [signatureData]
 *             properties:
 *               signatureData:
 *                 type: string
 *                 description: Base64 encoded signature image
 *     responses:
 *       200: { description: Delivery note signed and PDF generated }
 */
export const signDeliveryNote = async (req, res, next) => {
  try {
    const companyId = getCompanyId(req);
    const note = await DeliveryNote.findOne({ _id: req.params.id, company: companyId })
      .populate('user', 'name email')
      .populate('company')
      .populate('client')
      .populate('project');

    if (!note) return next(new AppError('Delivery note not found.', 404));
    if (note.signed) return next(new AppError('Delivery note is already signed.', 400));

    note.signed = true;
    note.signedAt = new Date();
    note.signatureData = req.body.signatureData;

    // Generate PDF after signing
    const pdfPath = await pdfService.generate(note);
    note.pdfPath = pdfPath;

    await note.save();

    req.io?.to(companyId.toString()).emit('deliverynote:signed', { noteId: note._id });

    res.json({ status: 'success', data: { note } });
  } catch (err) {
    next(err);
  }
};

/**
 * @swagger
 * /deliverynote/{id}:
 *   delete:
 *     summary: Delete a delivery note (only if unsigned)
 *     tags: [DeliveryNote]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200: { description: Delivery note deleted }
 *       400: { description: Cannot delete a signed delivery note }
 */
export const deleteDeliveryNote = async (req, res, next) => {
  try {
    const companyId = getCompanyId(req);
    const note = await DeliveryNote.findOne({ _id: req.params.id, company: companyId });

    if (!note) return next(new AppError('Delivery note not found.', 404));
    if (note.signed) return next(new AppError('Cannot delete a signed delivery note.', 400));

    await note.deleteOne();
    res.json({ status: 'success', message: 'Delivery note deleted.' });
  } catch (err) {
    next(err);
  }
};

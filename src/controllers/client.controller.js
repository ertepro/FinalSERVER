import { Client } from '../models/Client.js';
import { AppError } from '../utils/AppError.js';

const getCompanyId = (req) => {
  if (!req.user.company) throw new AppError('No company associated. Set up your company first.', 400);
  return req.user.company._id || req.user.company;
};

/**
 * @swagger
 * /client:
 *   post:
 *     summary: Create a client
 *     tags: [Client]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema: { $ref: '#/components/schemas/Client' }
 *     responses:
 *       201: { description: Client created }
 *       409: { description: CIF already exists for this company }
 */
export const createClient = async (req, res, next) => {
  try {
    const companyId = getCompanyId(req);
    const client = await Client.create({
      ...req.body,
      user: req.user._id,
      company: companyId,
    });

    // Emit Socket.IO event
    req.io?.to(companyId.toString()).emit('client:new', { client });

    res.status(201).json({ status: 'success', data: { client } });
  } catch (err) {
    next(err);
  }
};

/**
 * @swagger
 * /client:
 *   get:
 *     summary: List all clients (paginated)
 *     tags: [Client]
 *     parameters:
 *       - in: query
 *         name: page
 *         schema: { type: integer, default: 1 }
 *       - in: query
 *         name: limit
 *         schema: { type: integer, default: 10 }
 *       - in: query
 *         name: name
 *         schema: { type: string }
 *       - in: query
 *         name: sort
 *         schema: { type: string }
 *     responses:
 *       200: { description: List of clients }
 */
export const getClients = async (req, res, next) => {
  try {
    const companyId = getCompanyId(req);
    const { page = 1, limit = 10, name, sort = '-createdAt' } = req.query;

    const filter = { company: companyId, deleted: false };
    if (name) filter.name = { $regex: name, $options: 'i' };

    const skip = (parseInt(page) - 1) * parseInt(limit);
    const [data, totalItems] = await Promise.all([
      Client.find(filter).sort(sort).skip(skip).limit(parseInt(limit)),
      Client.countDocuments(filter),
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
 * /client/archived:
 *   get:
 *     summary: List archived clients
 *     tags: [Client]
 *     responses:
 *       200: { description: Archived clients }
 */
export const getArchivedClients = async (req, res, next) => {
  try {
    const companyId = getCompanyId(req);
    const clients = await Client.find({ company: companyId, deleted: true });
    res.json({ status: 'success', data: clients });
  } catch (err) {
    next(err);
  }
};

/**
 * @swagger
 * /client/{id}:
 *   get:
 *     summary: Get a specific client
 *     tags: [Client]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200: { description: Client data }
 *       404: { description: Client not found }
 */
export const getClient = async (req, res, next) => {
  try {
    const companyId = getCompanyId(req);
    const client = await Client.findOne({ _id: req.params.id, company: companyId });
    if (!client) return next(new AppError('Client not found.', 404));
    res.json({ status: 'success', data: { client } });
  } catch (err) {
    next(err);
  }
};

/**
 * @swagger
 * /client/{id}:
 *   put:
 *     summary: Update a client
 *     tags: [Client]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200: { description: Client updated }
 */
export const updateClient = async (req, res, next) => {
  try {
    const companyId = getCompanyId(req);
    const client = await Client.findOneAndUpdate(
      { _id: req.params.id, company: companyId },
      req.body,
      { new: true, runValidators: true }
    );
    if (!client) return next(new AppError('Client not found.', 404));
    res.json({ status: 'success', data: { client } });
  } catch (err) {
    next(err);
  }
};

/**
 * @swagger
 * /client/{id}:
 *   delete:
 *     summary: Archive (soft) or delete (hard) a client
 *     tags: [Client]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *       - in: query
 *         name: soft
 *         schema: { type: boolean, default: true }
 *     responses:
 *       200: { description: Client deleted }
 */
export const deleteClient = async (req, res, next) => {
  try {
    const companyId = getCompanyId(req);
    const soft = req.query.soft !== 'false';

    if (soft) {
      const client = await Client.findOneAndUpdate(
        { _id: req.params.id, company: companyId },
        { deleted: true },
        { new: true }
      );
      if (!client) return next(new AppError('Client not found.', 404));
    } else {
      const client = await Client.findOneAndDelete({ _id: req.params.id, company: companyId });
      if (!client) return next(new AppError('Client not found.', 404));
    }

    res.json({ status: 'success', message: `Client ${soft ? 'archived' : 'permanently deleted'}.` });
  } catch (err) {
    next(err);
  }
};

/**
 * @swagger
 * /client/{id}/restore:
 *   patch:
 *     summary: Restore an archived client
 *     tags: [Client]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200: { description: Client restored }
 */
export const restoreClient = async (req, res, next) => {
  try {
    const companyId = getCompanyId(req);
    const client = await Client.findOneAndUpdate(
      { _id: req.params.id, company: companyId, deleted: true },
      { deleted: false },
      { new: true }
    );
    if (!client) return next(new AppError('Archived client not found.', 404));
    res.json({ status: 'success', data: { client } });
  } catch (err) {
    next(err);
  }
};

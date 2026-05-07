import { Project } from '../models/Project.js';
import { Client } from '../models/Client.js';
import { AppError } from '../utils/AppError.js';

const getCompanyId = (req) => {
  if (!req.user.company) throw new AppError('No company associated. Set up your company first.', 400);
  return req.user.company._id || req.user.company;
};

/**
 * @swagger
 * /project:
 *   post:
 *     summary: Create a project
 *     tags: [Project]
 *     responses:
 *       201: { description: Project created }
 */
export const createProject = async (req, res, next) => {
  try {
    const companyId = getCompanyId(req);

    // Verify client belongs to company
    const client = await Client.findOne({ _id: req.body.client, company: companyId, deleted: false });
    if (!client) return next(new AppError('Client not found in your company.', 404));

    const project = await Project.create({
      ...req.body,
      user: req.user._id,
      company: companyId,
    });

    req.io?.to(companyId.toString()).emit('project:new', { project });

    res.status(201).json({ status: 'success', data: { project } });
  } catch (err) {
    next(err);
  }
};

/**
 * @swagger
 * /project:
 *   get:
 *     summary: List all projects (paginated)
 *     tags: [Project]
 *     parameters:
 *       - in: query
 *         name: page
 *         schema: { type: integer }
 *       - in: query
 *         name: limit
 *         schema: { type: integer }
 *       - in: query
 *         name: client
 *         schema: { type: string }
 *       - in: query
 *         name: name
 *         schema: { type: string }
 *       - in: query
 *         name: active
 *         schema: { type: boolean }
 *     responses:
 *       200: { description: List of projects }
 */
export const getProjects = async (req, res, next) => {
  try {
    const companyId = getCompanyId(req);
    const { page = 1, limit = 10, client, name, active, sort = '-createdAt' } = req.query;

    const filter = { company: companyId, deleted: false };
    if (client) filter.client = client;
    if (name) filter.name = { $regex: name, $options: 'i' };
    if (active !== undefined) filter.active = active === 'true';

    const skip = (parseInt(page) - 1) * parseInt(limit);
    const [data, totalItems] = await Promise.all([
      Project.find(filter).populate('client', 'name cif').sort(sort).skip(skip).limit(parseInt(limit)),
      Project.countDocuments(filter),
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
 * /project/archived:
 *   get:
 *     summary: List archived projects
 *     tags: [Project]
 *     responses:
 *       200: { description: Archived projects }
 */
export const getArchivedProjects = async (req, res, next) => {
  try {
    const companyId = getCompanyId(req);
    const projects = await Project.find({ company: companyId, deleted: true }).populate('client', 'name');
    res.json({ status: 'success', data: projects });
  } catch (err) {
    next(err);
  }
};

/**
 * @swagger
 * /project/{id}:
 *   get:
 *     summary: Get a specific project
 *     tags: [Project]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200: { description: Project data }
 */
export const getProject = async (req, res, next) => {
  try {
    const companyId = getCompanyId(req);
    const project = await Project.findOne({ _id: req.params.id, company: companyId })
      .populate('client', 'name cif email');
    if (!project) return next(new AppError('Project not found.', 404));
    res.json({ status: 'success', data: { project } });
  } catch (err) {
    next(err);
  }
};

/**
 * @swagger
 * /project/{id}:
 *   put:
 *     summary: Update a project
 *     tags: [Project]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200: { description: Project updated }
 */
export const updateProject = async (req, res, next) => {
  try {
    const companyId = getCompanyId(req);
    const project = await Project.findOneAndUpdate(
      { _id: req.params.id, company: companyId },
      req.body,
      { new: true, runValidators: true }
    );
    if (!project) return next(new AppError('Project not found.', 404));
    res.json({ status: 'success', data: { project } });
  } catch (err) {
    next(err);
  }
};

/**
 * @swagger
 * /project/{id}:
 *   delete:
 *     summary: Archive or delete a project
 *     tags: [Project]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *       - in: query
 *         name: soft
 *         schema: { type: boolean }
 *     responses:
 *       200: { description: Project deleted }
 */
export const deleteProject = async (req, res, next) => {
  try {
    const companyId = getCompanyId(req);
    const soft = req.query.soft !== 'false';

    if (soft) {
      const project = await Project.findOneAndUpdate(
        { _id: req.params.id, company: companyId },
        { deleted: true },
        { new: true }
      );
      if (!project) return next(new AppError('Project not found.', 404));
    } else {
      const project = await Project.findOneAndDelete({ _id: req.params.id, company: companyId });
      if (!project) return next(new AppError('Project not found.', 404));
    }

    res.json({ status: 'success', message: `Project ${soft ? 'archived' : 'permanently deleted'}.` });
  } catch (err) {
    next(err);
  }
};

/**
 * @swagger
 * /project/{id}/restore:
 *   patch:
 *     summary: Restore an archived project
 *     tags: [Project]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200: { description: Project restored }
 */
export const restoreProject = async (req, res, next) => {
  try {
    const companyId = getCompanyId(req);
    const project = await Project.findOneAndUpdate(
      { _id: req.params.id, company: companyId, deleted: true },
      { deleted: false },
      { new: true }
    );
    if (!project) return next(new AppError('Archived project not found.', 404));
    res.json({ status: 'success', data: { project } });
  } catch (err) {
    next(err);
  }
};

import jwt from 'jsonwebtoken';
import crypto from 'crypto';
import { User } from '../models/User.js';
import { Company } from '../models/Company.js';
import { AppError } from '../utils/AppError.js';
import { config } from '../config/index.js';
import { mailService } from '../services/mail.service.js';

const signToken = (id) =>
  jwt.sign({ id }, config.jwtSecret, { expiresIn: config.jwtExpiresIn });

/**
 * @swagger
 * /user/register:
 *   post:
 *     summary: Register a new user
 *     tags: [User]
 *     security: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [name, email, password]
 *             properties:
 *               name: { type: string }
 *               email: { type: string, format: email }
 *               password: { type: string, minLength: 8 }
 *     responses:
 *       201: { description: User registered, token returned }
 *       409: { description: Email already in use }
 */
export const register = async (req, res, next) => {
  try {
    const { name, email, password } = req.body;

    const existing = await User.findOne({ email });
    if (existing) return next(new AppError('Email already in use.', 409));

    const code = crypto.randomInt(100000, 999999).toString();
    const user = await User.create({
      name,
      email,
      password,
      validationCode: code,
      validationExpires: new Date(Date.now() + 15 * 60 * 1000),
    });

    await mailService.sendValidationCode(email, code);

    const token = signToken(user._id);
    res.status(201).json({ status: 'success', token, data: { user: { _id: user._id, name, email } } });
  } catch (err) {
    next(err);
  }
};

/**
 * @swagger
 * /user/validation:
 *   put:
 *     summary: Validate email with code
 *     tags: [User]
 *     security: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [email, code]
 *             properties:
 *               email: { type: string }
 *               code: { type: string }
 *     responses:
 *       200: { description: Email validated }
 *       400: { description: Invalid or expired code }
 */
export const validateEmail = async (req, res, next) => {
  try {
    const { email, code } = req.body;
    const user = await User.findOne({ email }).select('+validationCode +validationExpires');
    if (!user) return next(new AppError('User not found.', 404));
    if (user.validated) return next(new AppError('Email already validated.', 400));
    if (user.validationCode !== code) return next(new AppError('Invalid code.', 400));
    if (user.validationExpires < new Date()) return next(new AppError('Code expired.', 400));

    user.validated = true;
    user.validationCode = undefined;
    user.validationExpires = undefined;
    await user.save();

    res.json({ status: 'success', message: 'Email validated successfully.' });
  } catch (err) {
    next(err);
  }
};

/**
 * @swagger
 * /user/login:
 *   post:
 *     summary: Login
 *     tags: [User]
 *     security: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [email, password]
 *             properties:
 *               email: { type: string }
 *               password: { type: string }
 *     responses:
 *       200: { description: Login successful, token returned }
 *       401: { description: Invalid credentials }
 */
export const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ email, deleted: false }).select('+password').populate('company');
    if (!user || !(await user.comparePassword(password))) {
      return next(new AppError('Invalid email or password.', 401));
    }
    if (!user.validated) return next(new AppError('Please validate your email first.', 403));

    const token = signToken(user._id);
    res.json({ status: 'success', token, data: { user: { _id: user._id, name: user.name, email, company: user.company } } });
  } catch (err) {
    next(err);
  }
};

/**
 * @swagger
 * /user/register:
 *   put:
 *     summary: Update personal details
 *     tags: [User]
 *     responses:
 *       200: { description: Profile updated }
 */
export const updateProfile = async (req, res, next) => {
  try {
    const user = await User.findByIdAndUpdate(req.user._id, req.body, { new: true, runValidators: true });
    res.json({ status: 'success', data: { user } });
  } catch (err) {
    next(err);
  }
};

/**
 * @swagger
 * /user/company:
 *   patch:
 *     summary: Create or update company
 *     tags: [User]
 *     responses:
 *       200: { description: Company updated }
 */
export const upsertCompany = async (req, res, next) => {
  try {
    let company;
    if (req.user.company) {
      company = await Company.findByIdAndUpdate(req.user.company, req.body, { new: true });
    } else {
      company = await Company.create({ ...req.body, owner: req.user._id });
      await User.findByIdAndUpdate(req.user._id, { company: company._id });
    }
    res.json({ status: 'success', data: { company } });
  } catch (err) {
    next(err);
  }
};

/**
 * @swagger
 * /user/logo:
 *   patch:
 *     summary: Upload company logo (base64)
 *     tags: [User]
 *     responses:
 *       200: { description: Logo updated }
 */
export const updateLogo = async (req, res, next) => {
  try {
    if (!req.user.company) return next(new AppError('No company found. Create a company first.', 400));
    const { logo } = req.body;
    const company = await Company.findByIdAndUpdate(req.user.company, { logo }, { new: true });
    res.json({ status: 'success', data: { company } });
  } catch (err) {
    next(err);
  }
};

/**
 * @swagger
 * /user:
 *   get:
 *     summary: Get current user
 *     tags: [User]
 *     responses:
 *       200: { description: Current user data }
 */
export const getMe = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id).populate('company');
    res.json({ status: 'success', data: { user } });
  } catch (err) {
    next(err);
  }
};

/**
 * @swagger
 * /user:
 *   delete:
 *     summary: Delete user
 *     tags: [User]
 *     parameters:
 *       - in: query
 *         name: soft
 *         schema: { type: boolean }
 *     responses:
 *       200: { description: User deleted }
 */
export const deleteUser = async (req, res, next) => {
  try {
    const soft = req.query.soft !== 'false';
    if (soft) {
      await User.findByIdAndUpdate(req.user._id, { deleted: true });
    } else {
      await User.findByIdAndDelete(req.user._id);
    }
    res.json({ status: 'success', message: `User ${soft ? 'archived' : 'permanently deleted'}.` });
  } catch (err) {
    next(err);
  }
};

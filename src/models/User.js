import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true },
    password: { type: String, required: true, select: false },
    role: { type: String, enum: ['user', 'admin'], default: 'user' },
    validated: { type: Boolean, default: false },
    validationCode: { type: String, select: false },
    validationExpires: { type: Date, select: false },
    company: { type: mongoose.Schema.Types.ObjectId, ref: 'Company' },
    deleted: { type: Boolean, default: false },
    // Profile
    phone: { type: String },
    nif: { type: String },
    address: {
      street: String,
      number: String,
      postal: String,
      city: String,
      province: String,
    },
  },
  { timestamps: true }
);

userSchema.pre('save', async function (next) {
  if (!this.isModified('password')) return next();
  this.password = await bcrypt.hash(this.password, 12);
  next();
});

userSchema.methods.comparePassword = async function (candidatePassword) {
  return bcrypt.compare(candidatePassword, this.password);
};

export const User = mongoose.model('User', userSchema);

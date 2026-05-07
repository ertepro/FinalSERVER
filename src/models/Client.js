import mongoose from 'mongoose';

const addressSchema = new mongoose.Schema(
  {
    street: String,
    number: String,
    postal: String,
    city: String,
    province: String,
  },
  { _id: false }
);

const clientSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    company: { type: mongoose.Schema.Types.ObjectId, ref: 'Company', required: true },
    name: { type: String, required: true, trim: true },
    cif: { type: String, required: true },
    email: { type: String },
    phone: { type: String },
    address: addressSchema,
    deleted: { type: Boolean, default: false },
  },
  { timestamps: true }
);

// Unique CIF per company
clientSchema.index({ cif: 1, company: 1 }, { unique: true });

export const Client = mongoose.model('Client', clientSchema);

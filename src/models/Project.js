import mongoose from 'mongoose';

const projectSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    company: { type: mongoose.Schema.Types.ObjectId, ref: 'Company', required: true },
    client: { type: mongoose.Schema.Types.ObjectId, ref: 'Client', required: true },
    name: { type: String, required: true, trim: true },
    projectCode: { type: String, required: true },
    address: {
      street: String,
      number: String,
      postal: String,
      city: String,
      province: String,
    },
    email: { type: String },
    notes: { type: String },
    active: { type: Boolean, default: true },
    deleted: { type: Boolean, default: false },
  },
  { timestamps: true }
);

// Unique project code per company
projectSchema.index({ projectCode: 1, company: 1 }, { unique: true });

export const Project = mongoose.model('Project', projectSchema);

import mongoose from 'mongoose';

const workerSchema = new mongoose.Schema(
  { name: String, hours: Number },
  { _id: false }
);

const deliveryNoteSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    company: { type: mongoose.Schema.Types.ObjectId, ref: 'Company', required: true },
    client: { type: mongoose.Schema.Types.ObjectId, ref: 'Client', required: true },
    project: { type: mongoose.Schema.Types.ObjectId, ref: 'Project', required: true },
    format: { type: String, enum: ['material', 'hours'], required: true },
    description: { type: String },
    workDate: { type: Date, default: Date.now },
    // Material fields
    material: { type: String },
    quantity: { type: Number },
    unit: { type: String },
    // Hours fields
    hours: { type: Number },
    workers: [workerSchema],
    // Signature & PDF
    signed: { type: Boolean, default: false },
    signedAt: { type: Date },
    signatureData: { type: String }, // base64
    pdfPath: { type: String },
    deleted: { type: Boolean, default: false },
  },
  { timestamps: true }
);

export const DeliveryNote = mongoose.model('DeliveryNote', deliveryNoteSchema);

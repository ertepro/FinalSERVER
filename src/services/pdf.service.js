import PDFDocument from 'pdfkit';
import fs from 'fs';
import path from 'path';
import { config } from '../config/index.js';

class PdfService {
  ensureDir() {
    if (!fs.existsSync(config.pdfStoragePath)) {
      fs.mkdirSync(config.pdfStoragePath, { recursive: true });
    }
  }

  generateFilename(noteId) {
    return path.join(config.pdfStoragePath, `delivery-note-${noteId}.pdf`);
  }

  async generate(deliveryNote) {
    this.ensureDir();
    const filePath = this.generateFilename(deliveryNote._id);

    return new Promise((resolve, reject) => {
      const doc = new PDFDocument({ margin: 50 });
      const stream = fs.createWriteStream(filePath);
      doc.pipe(stream);

      // Header
      doc.fontSize(22).font('Helvetica-Bold').text('DELIVERY NOTE', { align: 'center' });
      doc.moveDown(0.5);
      doc.fontSize(10).font('Helvetica').text(`Generated: ${new Date().toLocaleString()}`, { align: 'center' });
      doc.moveDown(1.5);

      // Company / User info
      doc.fontSize(14).font('Helvetica-Bold').text('Supplier');
      doc.fontSize(10).font('Helvetica');
      if (deliveryNote.user) {
        doc.text(`Name: ${deliveryNote.user.name || ''}`);
        doc.text(`Email: ${deliveryNote.user.email || ''}`);
      }
      if (deliveryNote.company) {
        doc.text(`Company: ${deliveryNote.company.name || ''}`);
        doc.text(`CIF: ${deliveryNote.company.cif || ''}`);
      }
      doc.moveDown(1);

      // Client info
      doc.fontSize(14).font('Helvetica-Bold').text('Client');
      doc.fontSize(10).font('Helvetica');
      if (deliveryNote.client) {
        doc.text(`Name: ${deliveryNote.client.name || ''}`);
        doc.text(`CIF: ${deliveryNote.client.cif || ''}`);
        doc.text(`Email: ${deliveryNote.client.email || ''}`);
      }
      doc.moveDown(1);

      // Project info
      doc.fontSize(14).font('Helvetica-Bold').text('Project');
      doc.fontSize(10).font('Helvetica');
      if (deliveryNote.project) {
        doc.text(`Name: ${deliveryNote.project.name || ''}`);
        doc.text(`Code: ${deliveryNote.project.projectCode || ''}`);
      }
      doc.moveDown(1);

      // Delivery Note details
      doc.fontSize(14).font('Helvetica-Bold').text('Delivery Note Details');
      doc.fontSize(10).font('Helvetica');
      doc.text(`ID: ${deliveryNote._id}`);
      doc.text(`Format: ${deliveryNote.format}`);
      doc.text(`Work Date: ${deliveryNote.workDate ? new Date(deliveryNote.workDate).toLocaleDateString() : ''}`);
      if (deliveryNote.description) doc.text(`Description: ${deliveryNote.description}`);
      doc.moveDown(0.5);

      if (deliveryNote.format === 'material') {
        doc.fontSize(12).font('Helvetica-Bold').text('Material Details');
        doc.fontSize(10).font('Helvetica');
        doc.text(`Material: ${deliveryNote.material || ''}`);
        doc.text(`Quantity: ${deliveryNote.quantity || ''} ${deliveryNote.unit || ''}`);
      } else {
        doc.fontSize(12).font('Helvetica-Bold').text('Hours Details');
        doc.fontSize(10).font('Helvetica');
        doc.text(`Total Hours: ${deliveryNote.hours || ''}`);
        if (deliveryNote.workers && deliveryNote.workers.length > 0) {
          doc.moveDown(0.3);
          doc.text('Workers:');
          deliveryNote.workers.forEach((w) => {
            doc.text(`  • ${w.name}: ${w.hours}h`);
          });
        }
      }

      // Signature
      if (deliveryNote.signed && deliveryNote.signatureData) {
        doc.moveDown(1.5);
        doc.fontSize(12).font('Helvetica-Bold').text('Signature');
        doc.fontSize(10).font('Helvetica');
        doc.text(`Signed at: ${deliveryNote.signedAt ? new Date(deliveryNote.signedAt).toLocaleString() : ''}`);
        try {
          const imgBuffer = Buffer.from(deliveryNote.signatureData.replace(/^data:image\/\w+;base64,/, ''), 'base64');
          doc.image(imgBuffer, { fit: [200, 80], align: 'left' });
        } catch (_) {
          doc.text('[Signature image]');
        }
      }

      doc.end();
      stream.on('finish', () => resolve(filePath));
      stream.on('error', reject);
    });
  }

  stream(deliveryNote, res) {
    const doc = new PDFDocument({ margin: 50 });
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename=delivery-note-${deliveryNote._id}.pdf`);
    doc.pipe(res);

    // Same content as generate but streamed directly
    doc.fontSize(22).font('Helvetica-Bold').text('DELIVERY NOTE', { align: 'center' });
    doc.moveDown(0.5);
    doc.fontSize(10).font('Helvetica').text(`Generated: ${new Date().toLocaleString()}`, { align: 'center' });
    doc.moveDown(1.5);

    if (deliveryNote.user) {
      doc.fontSize(14).font('Helvetica-Bold').text('Supplier');
      doc.fontSize(10).font('Helvetica');
      doc.text(`Name: ${deliveryNote.user.name || ''}`);
      doc.text(`Email: ${deliveryNote.user.email || ''}`);
    }
    doc.moveDown(1);

    if (deliveryNote.client) {
      doc.fontSize(14).font('Helvetica-Bold').text('Client');
      doc.fontSize(10).font('Helvetica');
      doc.text(`Name: ${deliveryNote.client.name || ''}`);
      doc.text(`CIF: ${deliveryNote.client.cif || ''}`);
    }
    doc.moveDown(1);

    if (deliveryNote.project) {
      doc.fontSize(14).font('Helvetica-Bold').text('Project');
      doc.fontSize(10).font('Helvetica');
      doc.text(`Name: ${deliveryNote.project.name || ''}`);
      doc.text(`Code: ${deliveryNote.project.projectCode || ''}`);
    }
    doc.moveDown(1);

    doc.fontSize(14).font('Helvetica-Bold').text('Details');
    doc.fontSize(10).font('Helvetica');
    doc.text(`Format: ${deliveryNote.format}`);
    doc.text(`Work Date: ${deliveryNote.workDate ? new Date(deliveryNote.workDate).toLocaleDateString() : ''}`);
    if (deliveryNote.description) doc.text(`Description: ${deliveryNote.description}`);

    if (deliveryNote.format === 'material') {
      doc.text(`Material: ${deliveryNote.material || ''}`);
      doc.text(`Quantity: ${deliveryNote.quantity || ''} ${deliveryNote.unit || ''}`);
    } else {
      doc.text(`Total Hours: ${deliveryNote.hours || ''}`);
      (deliveryNote.workers || []).forEach((w) => doc.text(`  • ${w.name}: ${w.hours}h`));
    }

    if (deliveryNote.signed && deliveryNote.signatureData) {
      doc.moveDown(1);
      doc.fontSize(12).font('Helvetica-Bold').text('Signature');
      doc.text(`Signed at: ${deliveryNote.signedAt ? new Date(deliveryNote.signedAt).toLocaleString() : ''}`);
      try {
        const imgBuffer = Buffer.from(deliveryNote.signatureData.replace(/^data:image\/\w+;base64,/, ''), 'base64');
        doc.image(imgBuffer, { fit: [200, 80] });
      } catch (_) {
        doc.text('[Signature image]');
      }
    }

    doc.end();
  }
}

export const pdfService = new PdfService();

import PDFDocument from 'pdfkit';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export const generateReceiptPDF = (donation, donor, campaign) => {
  return new Promise((resolve, reject) => {
    try {
      const receiptsDir = path.join(__dirname, '../uploads/receipts');
      if (!fs.existsSync(receiptsDir)) {
        fs.mkdirSync(receiptsDir, { recursive: true });
      }

      const fileName = `Receipt-${donation.donationCode}.pdf`;
      const filePath = path.join(receiptsDir, fileName);

      const doc = new PDFDocument({ margin: 50 });
      const writeStream = fs.createWriteStream(filePath);

      doc.pipe(writeStream);

      // Header Banner
      doc
        .fillColor('#0284c7')
        .fontSize(22)
        .text('NGO EMERGENCY RELIEF PORTAL', { align: 'center' });

      doc
        .fillColor('#475569')
        .fontSize(12)
        .text('OFFICIAL DONATION RECEIPT', { align: 'center' })
        .moveDown(1.5);

      // Horizontal Line
      doc
        .strokeColor('#cbd5e1')
        .lineWidth(1)
        .moveTo(50, doc.y)
        .lineTo(550, doc.y)
        .stroke()
        .moveDown(1);

      // Metadata Block
      doc.fillColor('#0f172a').fontSize(10);
      doc.text(`Receipt Reference: ${donation.donationCode}`);
      doc.text(`Issue Date: ${new Date(donation.date || Date.now()).toLocaleDateString()}`);
      doc.text(`Donor Name: ${donor.anonymous ? 'Anonymous Donor' : donor.name}`);
      if (donor.email && !donor.anonymous) {
        doc.text(`Donor Email: ${donor.email}`);
      }
      doc.text(`Target Campaign: ${campaign ? campaign.name : 'General Emergency Fund'}`);
      doc.moveDown(1.5);

      // Contribution Summary Table Box
      doc
        .fillColor('#f8fafc')
        .rect(50, doc.y, 500, 70)
        .fillAndStroke('#f8fafc', '#e2e8f0');

      doc.fillColor('#0f172a').fontSize(11);

      if (donation.type === 'money') {
        doc.text(`Contribution Type: Financial Aid (INR)`, 65, doc.y - 55);
        doc.fontSize(16).fillColor('#16a34a').text(`Total Amount: ₹${donation.amount.toLocaleString()}`, 65, doc.y + 5);
      } else {
        doc.text(`Contribution Type: Material Goods`, 65, doc.y - 55);
        const itemsList = donation.items.map(i => `${i.name} (${i.quantity} ${i.unit})`).join(', ');
        doc.fontSize(11).fillColor('#0f172a').text(`Manifest Items: ${itemsList}`, 65, doc.y + 5);
      }

      doc.moveDown(4);

      // Impact Statement
      doc
        .fillColor('#64748b')
        .fontSize(9)
        .text(
          'Thank you for your life-saving contribution. Your support directly provides food, medical supplies, and shelter for disaster-affected populations.',
          { align: 'center' }
        )
        .moveDown(1);

      doc
        .fillColor('#94a3b8')
        .fontSize(8)
        .text('NGO Emergency Relief Portal — Automated Transparency Audit System', { align: 'center' });

      doc.end();

      writeStream.on('finish', () => {
        resolve(fileName);
      });

      writeStream.on('error', (err) => {
        reject(err);
      });
    } catch (error) {
      reject(error);
    }
  });
};

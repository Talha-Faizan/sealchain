const { PDFDocument, rgb, StandardFonts } = require("pdf-lib");
const QRCode = require("qrcode");

/**
 * Service to generate verifiable PDF certificates with embedded QR codes
 */
class PdfService {
  /**
   * Generates a tamper-evident Certificate PDF
   */
  static async generateCertificatePdf({
    certificateId,
    studentName,
    studentRef,
    courseName,
    grade,
    issuerName,
    issueDate,
    verificationUrl,
    leafHash,
  }) {
    // Generate QR code PNG buffer
    const qrDataUrl = await QRCode.toDataURL(verificationUrl, {
      margin: 1,
      width: 200,
      color: {
        dark: "#1e1b4b",
        light: "#ffffff",
      },
    });
    const qrImageBuffer = Buffer.from(qrDataUrl.split(",")[1], "base64");

    // Create PDF document
    const pdfDoc = await PDFDocument.create();
    const page = pdfDoc.addPage([842, 595]); // A4 Landscape
    const { width, height } = page.getSize();

    const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
    const fontRegular = await pdfDoc.embedFont(StandardFonts.Helvetica);
    const qrImage = await pdfDoc.embedPng(qrImageBuffer);

    // Decorative Border
    page.drawRectangle({
      x: 20,
      y: 20,
      width: width - 40,
      height: height - 40,
      borderColor: rgb(0.3, 0.4, 0.9),
      borderWidth: 3,
    });

    page.drawRectangle({
      x: 25,
      y: 25,
      width: width - 50,
      height: height - 50,
      borderColor: rgb(0.8, 0.85, 0.95),
      borderWidth: 1,
    });

    // Header Title
    page.drawText(issuerName.toUpperCase(), {
      x: 50,
      y: height - 80,
      size: 24,
      font: fontBold,
      color: rgb(0.1, 0.15, 0.35),
    });

    page.drawText("CERTIFICATE OF COMPLETION & EXCELLENCE", {
      x: 50,
      y: height - 120,
      size: 16,
      font: fontBold,
      color: rgb(0.3, 0.4, 0.8),
    });

    // Body
    page.drawText("This is proudly presented to", {
      x: 50,
      y: height - 170,
      size: 14,
      font: fontRegular,
      color: rgb(0.4, 0.4, 0.4),
    });

    page.drawText(studentName, {
      x: 50,
      y: height - 210,
      size: 28,
      font: fontBold,
      color: rgb(0.1, 0.1, 0.2),
    });

    page.drawText(`Student ID / Roll No: ${studentRef}`, {
      x: 50,
      y: height - 240,
      size: 12,
      font: fontRegular,
      color: rgb(0.45, 0.45, 0.45),
    });

    page.drawText(
      `For successfully completing the program in "${courseName}" with grade of distinction: ${grade}.`,
      {
        x: 50,
        y: height - 280,
        size: 14,
        font: fontRegular,
        color: rgb(0.2, 0.2, 0.2),
      }
    );

    page.drawText(`Date of Issuance: ${issueDate}`, {
      x: 50,
      y: height - 330,
      size: 12,
      font: fontRegular,
      color: rgb(0.3, 0.3, 0.3),
    });

    // Embed QR Code for Instant Verification
    page.drawImage(qrImage, {
      x: width - 220,
      y: 70,
      width: 140,
      height: 140,
    });

    page.drawText("Scan to verify on-chain", {
      x: width - 215,
      y: 50,
      size: 10,
      font: fontBold,
      color: rgb(0.3, 0.4, 0.8),
    });

    // Cryptographic Fingerprint Footer
    page.drawText(`Certificate Fingerprint (Leaf Hash):`, {
      x: 50,
      y: 80,
      size: 9,
      font: fontBold,
      color: rgb(0.5, 0.5, 0.5),
    });

    page.drawText(leafHash, {
      x: 50,
      y: 65,
      size: 8,
      font: fontRegular,
      color: rgb(0.2, 0.2, 0.2),
    });

    page.drawText(`SealChain W3C Compatible Verifiable Credential ID: ${certificateId}`, {
      x: 50,
      y: 45,
      size: 8,
      font: fontRegular,
      color: rgb(0.5, 0.5, 0.5),
    });

    const pdfBytes = await pdfDoc.save();
    return Buffer.from(pdfBytes);
  }
}

module.exports = PdfService;

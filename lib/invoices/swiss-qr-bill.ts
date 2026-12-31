import { PDFDocument, PDFPage, rgb, StandardFonts, PDFFont } from 'pdf-lib';
import QRCode from 'qrcode';

const MM_TO_PT = 2.83465;

export interface SwissQrBillInput {
  creditor: {
    name: string;
    address: string;
    postalCode: string;
    city: string;
    country: string;
  };
  debtor?: {
    name: string;
    address: string;
    postalCode: string;
    city: string;
    country: string;
  };
  amount: number;
  currency: string;
  iban: string;
  isQrIban: boolean;
  reference?: string;
  message?: string;
  additionalInformation?: string;
}

export interface SwissQrBillResult {
  buffer: Buffer | null;
  error: string | null;
}

interface PreparedQrBillData {
  iban: string;
  isQr: boolean;
  reference: string;
  referenceType: string;
  message: string;
  payload: string;
  qrPng: Buffer;
}

function mm2pt(mm: number): number {
  return mm * MM_TO_PT;
}

function truncate(str: string, max: number): string {
  return (str || '').trim().slice(0, max);
}

function stripToDigits(value: string): string {
  return (value || '').replace(/\D/g, '');
}

function normalizeIban(iban: string): string {
  return iban.replace(/\s+/g, '').toUpperCase();
}

function calculateQrReferenceChecksum(referenceWithoutChecksum: string): number {
  const digits = stripToDigits(referenceWithoutChecksum).padStart(26, '0').slice(-26);
  let sum = 0;
  let weight = 1;
  for (const digit of digits) {
    const product = Number(digit) * weight;
    sum += product > 9 ? Math.floor(product / 10) + (product % 10) : product;
    weight = weight === 1 ? 3 : 1;
  }
  return (10 - (sum % 10)) % 10;
}

function buildQrReference(invoiceNumber: string): string | undefined {
  const digits = stripToDigits(invoiceNumber);
  if (!digits) return undefined;
  const base = digits.padStart(26, '0').slice(-26);
  const checksum = calculateQrReferenceChecksum(base);
  return `${base}${checksum}`;
}

function splitAddress(address: string): { line1: string; line2: string } {
  const match = address.match(/^(.+?)\s+(\d+\s*[a-zA-Z]?)$/);
  if (match) {
    return { line1: match[1].trim(), line2: match[2].trim() };
  }
  return { line1: address.trim(), line2: '' };
}

function isValidIbanBasic(iban: string): boolean {
  const cleaned = normalizeIban(iban);
  if (!/^[A-Z]{2}\d{2}[A-Z0-9]{1,30}$/.test(cleaned) || cleaned.length !== 21) return false;
  const rearranged = cleaned.slice(4) + cleaned.slice(0, 4);
  let numeric = '';
  for (const ch of rearranged) {
    if (/[A-Z]/.test(ch)) numeric += (ch.charCodeAt(0) - 55).toString();
    else numeric += ch;
  }
  try {
    return BigInt(numeric) % BigInt(97) === BigInt(1);
  } catch {
    return false;
  }
}

export function normalizeCountry(country: string | undefined): string {
  const c = (country || 'CH').toUpperCase().trim();
  return c === 'CH' || c === 'LI' ? c : 'CH';
}

export function isQrIban(iban: string): boolean {
  const cleaned = normalizeIban(iban);
  if (!isValidIbanBasic(cleaned)) return false;
  const iid = Number(cleaned.slice(4, 9));
  return iid >= 30000 && iid <= 31999;
}

function formatAmount(amount: number): string {
  return amount.toFixed(2);
}

function buildQrPayload(input: SwissQrBillInput): string {
  const iban = normalizeIban(input.iban);
  const creditorAddress = splitAddress(input.creditor.address);

  let debtorAddress = { line1: '', line2: '' };
  if (input.debtor) {
    debtorAddress = splitAddress(input.debtor.address);
  }

  let referenceType = 'NON';
  let reference = '';
  if (input.isQrIban) {
    referenceType = 'QRR';
    reference = input.reference || buildQrReference(input.message || '') || '';
    if (reference) {
      reference = stripToDigits(reference).padStart(27, '0').slice(-27);
    }
  } else if (input.reference) {
    referenceType = 'SCOR';
    reference = truncate(input.reference, 25);
  }

  const creditor = input.creditor;
  const debtor = input.debtor;

  const parts = [
    'SPC',
    '0200',
    '1',
    iban,
    'S',
    truncate(creditor.name, 70),
    truncate(creditorAddress.line1, 70),
    truncate(creditorAddress.line2, 16),
    truncate(creditor.postalCode, 16),
    truncate(creditor.city, 35),
    normalizeCountry(creditor.country),
    '', '', '', '', '', '', '',
    input.amount > 0 ? formatAmount(input.amount) : '',
    input.currency === 'EUR' ? 'EUR' : 'CHF',
    debtor ? 'S' : '',
    debtor ? truncate(debtor.name, 70) : '',
    debtor ? truncate(debtorAddress.line1, 70) : '',
    debtor ? truncate(debtorAddress.line2, 16) : '',
    debtor ? truncate(debtor.postalCode, 16) : '',
    debtor ? truncate(debtor.city, 35) : '',
    debtor ? normalizeCountry(debtor.country) : '',
    referenceType,
    reference,
    truncate(input.message || input.additionalInformation || '', 140),
    'EPD',
    '', '', '',
  ];

  return parts.join('\r\n');
}

async function generateQrCodePng(payload: string): Promise<Buffer> {
  return QRCode.toBuffer(payload, {
    errorCorrectionLevel: 'M',
    type: 'png',
    margin: 0,
    width: 1024,
    color: { dark: '#000000', light: '#ffffff' },
  });
}

function drawTextLine(
  page: PDFPage,
  text: string,
  x: number,
  y: number,
  font: PDFFont,
  size: number,
  color = rgb(0, 0, 0)
) {
  page.drawText(text, { x, y, size, font, color });
  return y - size * 1.3;
}

function formatCurrency(value: number): string {
  return value.toLocaleString('de-CH', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function formatIban(iban: string): string {
  return iban.replace(/\s/g, '').replace(/(.{4})(?=.)/g, '$1 ').trim();
}

async function prepareQrBillData(input: SwissQrBillInput): Promise<PreparedQrBillData | { error: string }> {
  const iban = normalizeIban(input.iban);
  if (!isValidIbanBasic(iban)) {
    return { error: 'Ungültige IBAN.' };
  }

  const isQr = isQrIban(iban);
  let reference = '';
  let referenceType = 'NON';
  let message = input.message || input.additionalInformation || '';
  if (isQr) {
    referenceType = 'QRR';
    reference = input.reference || buildQrReference(message) || '';
    if (reference) {
      reference = stripToDigits(reference).padStart(27, '0').slice(-27);
    } else {
      return { error: 'Für QR-IBAN wird eine QR-Referenz benötigt.' };
    }
  } else if (input.reference) {
    referenceType = 'NON';
    reference = '';
    message = message ? `${input.reference} / ${message}` : input.reference;
  }

  const payloadInput: SwissQrBillInput = {
    ...input,
    iban,
    isQrIban: isQr,
    reference,
    message,
    additionalInformation: message,
  };

  const payload = buildQrPayload(payloadInput);
  const qrPng = await generateQrCodePng(payload);

  return { iban, isQr, reference, referenceType, message, payload, qrPng };
}

function drawDashedLine(
  page: PDFPage,
  start: { x: number; y: number },
  end: { x: number; y: number },
  dashLength: number,
  gapLength: number,
  thickness: number,
  color: ReturnType<typeof rgb>
) {
  const dx = end.x - start.x;
  const dy = end.y - start.y;
  const distance = Math.sqrt(dx * dx + dy * dy);
  if (distance === 0) return;

  const ux = dx / distance;
  const uy = dy / distance;
  let current = 0;
  let draw = true;

  while (current < distance) {
    const segmentLength = draw
      ? Math.min(dashLength, distance - current)
      : Math.min(gapLength, distance - current);

    if (draw) {
      page.drawLine({
        start: { x: start.x + ux * current, y: start.y + uy * current },
        end: { x: start.x + ux * (current + segmentLength), y: start.y + uy * (current + segmentLength) },
        thickness,
        color,
      });
    }

    current += segmentLength;
    draw = !draw;
  }
}

export async function drawSwissQrBillOnPage(
  page: PDFPage,
  pdfDoc: PDFDocument,
  originX: number,
  originY: number,
  input: SwissQrBillInput
): Promise<string | null> {
  try {
    const prepared = await prepareQrBillData(input);
    if ('error' in prepared) return prepared.error;

    const { iban, reference, referenceType, qrPng } = prepared;

    const helvetica = await pdfDoc.embedFont(StandardFonts.Helvetica);
    const helveticaBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);

    const width = mm2pt(210);
    const height = mm2pt(105);

    drawDashedLine(
      page,
      { x: originX + mm2pt(62), y: originY },
      { x: originX + mm2pt(62), y: originY + height },
      mm2pt(1.5),
      mm2pt(1.5),
      0.5,
      rgb(0.5, 0.5, 0.5)
    );

    // Horizontal perforation line at the top of the payment part (receipt/payment separation)
    drawDashedLine(
      page,
      { x: originX, y: originY + height },
      { x: originX + width, y: originY + height },
      mm2pt(2),
      mm2pt(2),
      0.5,
      rgb(0.5, 0.5, 0.5)
    );

    const receiptX = originX + mm2pt(5);
    let receiptY = originY + height - mm2pt(8);
    const receiptRight = originX + mm2pt(57);

    receiptY = drawTextLine(page, 'Empfangsschein', receiptX, receiptY, helveticaBold, 11);
    receiptY -= mm2pt(4);
    receiptY = drawTextLine(page, 'Konto / Zahlbar an', receiptX, receiptY, helveticaBold, 8, rgb(0.2, 0.2, 0.2));
    receiptY = drawTextLine(page, formatIban(iban), receiptX, receiptY, helvetica, 9);
    receiptY = drawTextLine(page, truncate(input.creditor.name, 70), receiptX, receiptY, helvetica, 9);
    receiptY = drawTextLine(page, truncate(input.creditor.address, 70), receiptX, receiptY, helvetica, 9);
    receiptY = drawTextLine(page, `${truncate(input.creditor.postalCode, 16)} ${truncate(input.creditor.city, 35)}`.trim(), receiptX, receiptY, helvetica, 9);
    receiptY = drawTextLine(page, normalizeCountry(input.creditor.country), receiptX, receiptY, helvetica, 9);
    receiptY -= mm2pt(3);
    receiptY = drawTextLine(page, 'Währung', receiptX, receiptY, helveticaBold, 8, rgb(0.2, 0.2, 0.2));
    receiptY = drawTextLine(page, input.currency === 'EUR' ? 'EUR' : 'CHF', receiptX, receiptY, helvetica, 9);
    receiptY -= mm2pt(2);
    receiptY = drawTextLine(page, 'Betrag', receiptX, receiptY, helveticaBold, 8, rgb(0.2, 0.2, 0.2));
    receiptY = drawTextLine(page, formatCurrency(input.amount), receiptX, receiptY, helvetica, 9);

    drawTextLine(page, 'Annahmestelle', receiptRight - mm2pt(30), originY + mm2pt(8), helvetica, 8, rgb(0.2, 0.2, 0.2));

    const paymentX = originX + mm2pt(67);
    let paymentY = originY + height - mm2pt(8);

    paymentY = drawTextLine(page, 'Zahlteil', paymentX, paymentY, helveticaBold, 11);
    paymentY -= mm2pt(4);

    const qrSize = mm2pt(46);
    const qrX = paymentX;
    const qrY = paymentY - qrSize;

    const qrImage = await pdfDoc.embedPng(qrPng);
    page.drawImage(qrImage, { x: qrX, y: qrY, width: qrSize, height: qrSize });

    let infoX = qrX + qrSize + mm2pt(5);
    let infoY = paymentY - mm2pt(2);
    infoY = drawTextLine(page, 'Währung', infoX, infoY, helveticaBold, 8, rgb(0.2, 0.2, 0.2));
    infoY = drawTextLine(page, input.currency === 'EUR' ? 'EUR' : 'CHF', infoX, infoY, helvetica, 10);
    infoY -= mm2pt(2);
    infoY = drawTextLine(page, 'Betrag', infoX, infoY, helveticaBold, 8, rgb(0.2, 0.2, 0.2));
    infoY = drawTextLine(page, formatCurrency(input.amount), infoX, infoY, helvetica, 12);

    infoY = qrY + qrSize - mm2pt(20);
    infoY = drawTextLine(page, 'Konto / Zahlbar an', infoX, infoY, helveticaBold, 8, rgb(0.2, 0.2, 0.2));
    infoY = drawTextLine(page, formatIban(iban), infoX, infoY, helvetica, 9);
    infoY = drawTextLine(page, truncate(input.creditor.name, 70), infoX, infoY, helvetica, 9);
    infoY = drawTextLine(page, truncate(input.creditor.address, 70), infoX, infoY, helvetica, 9);
    infoY = drawTextLine(page, `${truncate(input.creditor.postalCode, 16)} ${truncate(input.creditor.city, 35)}`.trim(), infoX, infoY, helvetica, 9);

    if (input.debtor) {
      let furtherY = qrY - mm2pt(3);
      furtherY = drawTextLine(page, 'Zahlbar durch', paymentX, furtherY, helveticaBold, 8, rgb(0.2, 0.2, 0.2));
      furtherY = drawTextLine(page, truncate(input.debtor.name, 70), paymentX, furtherY, helvetica, 9);
      furtherY = drawTextLine(page, truncate(input.debtor.address, 70), paymentX, furtherY, helvetica, 9);
      furtherY = drawTextLine(page, `${truncate(input.debtor.postalCode, 16)} ${truncate(input.debtor.city, 35)}`.trim(), paymentX, furtherY, helvetica, 9);
      furtherY = drawTextLine(page, normalizeCountry(input.debtor.country), paymentX, furtherY, helvetica, 9);
    }

    if (reference) {
      let refX = infoX;
      let refY = qrY - mm2pt(3);
      refY = drawTextLine(page, referenceType === 'QRR' ? 'QR-Referenz' : 'Referenz', refX, refY, helveticaBold, 8, rgb(0.2, 0.2, 0.2));
      refY = drawTextLine(page, reference, refX, refY, helvetica, 9);
      if (input.additionalInformation) {
        refY -= mm2pt(1);
        refY = drawTextLine(page, 'Zusätzliche Informationen', refX, refY, helveticaBold, 8, rgb(0.2, 0.2, 0.2));
        refY = drawTextLine(page, truncate(input.additionalInformation, 70), refX, refY, helvetica, 8);
      }
    }

    return null;
  } catch (err) {
    return err instanceof Error ? err.message : String(err);
  }
}

export async function generateSwissQrBillPdf(input: SwissQrBillInput): Promise<SwissQrBillResult> {
  try {
    const pdfDoc = await PDFDocument.create();
    const page = pdfDoc.addPage([mm2pt(210), mm2pt(105)]);
    const error = await drawSwissQrBillOnPage(page, pdfDoc, 0, 0, input);
    if (error) {
      return { buffer: null, error };
    }
    const bytes = await pdfDoc.save();
    return { buffer: Buffer.from(bytes), error: null };
  } catch (err) {
    return { buffer: null, error: err instanceof Error ? err.message : String(err) };
  }
}

export function buildQrReferenceFromInvoiceNumber(invoiceNumber: string): string | undefined {
  return buildQrReference(invoiceNumber);
}

import { PDFDocument, PDFPage, PDFFont, StandardFonts, rgb } from 'pdf-lib';
import { drawSwissQrBillOnPage, isQrIban } from './swiss-qr-bill';
import { isValidQrBillIban } from '../iban';

export async function generateInvoicePdf(invoice: any): Promise<Uint8Array> {
  const pdfDoc = await PDFDocument.create();
  const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);

  const currency = invoice.currency || 'EUR';
  const formatDate = (date: string) => date ? new Date(date).toLocaleDateString('de-DE') : '-';
  const formatNumber = (num: number) => num.toFixed(2).replace('.', ',');

  // Page 1 - Main Invoice
  const page1 = pdfDoc.addPage([595.28, 841.89]);
  let y = 800;

  // Company Logo (if exists)
  if (invoice.company?.logo_url) {
    try {
      const logoUrl = invoice.company.logo_url.startsWith('http')
        ? invoice.company.logo_url
        : `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/logos/${invoice.company.logo_url}`;

      const logoResponse = await fetch(logoUrl);
      if (logoResponse.ok) {
        const logoBytes = await logoResponse.arrayBuffer();
        const logoImage = await pdfDoc.embedPng(logoBytes).catch(() => pdfDoc.embedJpg(logoBytes));

        const logoWidth = 70;
        const logoHeight = (logoImage.height / logoImage.width) * logoWidth;
        page1.drawImage(logoImage, { x: 50, y: y - logoHeight + 10, width: logoWidth, height: logoHeight });
        y -= logoHeight + 15;
      }
    } catch (e) {
      // Logo failed to load, continue without it
    }
  }

  // Header - Company Info (left)
  page1.drawText(invoice.company?.name || '', { x: 50, y, size: 12, font: fontBold });
  y -= 15;
  page1.drawText(invoice.company?.street || '', { x: 50, y, size: 10, font });
  y -= 12;
  page1.drawText(`${invoice.company?.postal_code || ''} ${invoice.company?.city || ''}`, { x: 50, y, size: 10, font });
  y -= 12;
  page1.drawText(invoice.company?.country || '', { x: 50, y, size: 10, font });
  y -= 12;
  page1.drawText(invoice.company?.email || '', { x: 50, y, size: 9, font });
  y -= 20;

  // INVOICE TO (right)
  y = 800;
  const rightCol = 420;
  page1.drawText('INVOICE TO:', { x: rightCol, y, size: 9, font });
  y -= 15;
  page1.drawText(invoice.customer?.company_name || '', { x: rightCol, y, size: 12, font: fontBold });
  y -= 15;
  page1.drawText(invoice.customer?.street || '', { x: rightCol, y, size: 10, font });
  y -= 12;
  page1.drawText(`${invoice.customer?.postal_code || ''} ${invoice.customer?.city || ''}`, { x: rightCol, y, size: 10, font });
  y -= 12;
  page1.drawText(invoice.customer?.country || '', { x: rightCol, y, size: 10, font });
  if (invoice.customer?.contact_person) {
    y -= 12;
    page1.drawText(`Attn: ${invoice.customer.contact_person}`, { x: rightCol, y, size: 9, font });
  }

  // Title
  y = 560;
  page1.drawText('INVOICE', { x: 50, y, size: 32, font: fontBold });

  // Divider line
  y = 505;
  page1.drawLine({ start: { x: 50, y }, end: { x: 530, y }, thickness: 1 });

  // Invoice Info Row
  y = 490;
  const col1Center = 130;
  const col2Center = 290;
  const col3Center = 450;

  const centerText = (text: string, cx: number, size: number, f: typeof font) => {
    const tw = f.widthOfTextAtSize(text, size);
    return cx - tw / 2;
  };

  page1.drawText('INVOICE NUMBER', { x: centerText('INVOICE NUMBER', col1Center, 9, font), y, size: 9, font });
  page1.drawText('INVOICE DATE', { x: centerText('INVOICE DATE', col2Center, 9, font), y, size: 9, font });
  page1.drawText('DUE DATE', { x: centerText('DUE DATE', col3Center, 9, font), y, size: 9, font });

  y -= 12;
  page1.drawText(invoice.invoice_number, { x: centerText(invoice.invoice_number, col1Center, 11, fontBold), y, size: 11, font: fontBold });
  page1.drawText(formatDate(invoice.invoice_date), { x: centerText(formatDate(invoice.invoice_date), col2Center, 11, fontBold), y, size: 11, font: fontBold });
  page1.drawText(formatDate(invoice.due_date), { x: centerText(formatDate(invoice.due_date), col3Center, 11, fontBold), y, size: 11, font: fontBold });

  y -= 10;
  page1.drawLine({ start: { x: 50, y }, end: { x: 530, y }, thickness: 1 });

  // Table Header
  y -= 35;
  const descX = 55;
  const dateX = 290;
  const qtyX = 370;
  const unitX = 415;
  const priceX = 475;

  page1.drawRectangle({
    x: 50,
    y: y - 5,
    width: 480,
    height: 22,
    color: rgb(0.9, 0.9, 0.9),
  });

  page1.drawText('DESCRIPTION', { x: descX, y, size: 9, font: fontBold });
  page1.drawText('DATE', { x: dateX, y, size: 9, font: fontBold });
  page1.drawText('QTY', { x: qtyX, y, size: 9, font: fontBold });
  page1.drawText('UNIT', { x: unitX, y, size: 9, font: fontBold });
  page1.drawText('PRICE', { x: priceX, y, size: 9, font: fontBold });

  y -= 5;
  page1.drawLine({ start: { x: 50, y }, end: { x: 530, y }, thickness: 1 });

  // Table Rows
  y -= 18;
  for (const item of invoice.items || []) {
    const itemDate = item.service_date || invoice.service_date;
    page1.drawText((item.description || '').substring(0, 40), { x: descX, y, size: 10, font });
    page1.drawText(itemDate ? formatDate(itemDate) : '-', { x: dateX, y, size: 10, font });
    page1.drawText(String(item.quantity), { x: qtyX + 15, y, size: 10, font });
    page1.drawText(item.unit || 'piece', { x: unitX, y, size: 10, font });
    page1.drawText(`${formatNumber(item.price)} ${currency}`, { x: priceX - 10, y, size: 10, font });
    y -= 14;
    page1.drawLine({ start: { x: 50, y }, end: { x: 530, y }, thickness: 0.3 });
    y -= 14;
  }

  // Totals
  y -= 20;
  const labelX = 380;
  const valueX = 470;

  page1.drawLine({ start: { x: labelX, y }, end: { x: 530, y }, thickness: 0.5 });
  y -= 18;
  page1.drawText('Subtotal', { x: labelX, y, size: 10, font });
  page1.drawText(`${formatNumber(invoice.subtotal)} ${currency}`, { x: valueX - 10, y, size: 10, font });
  y -= 18;
  page1.drawText(`Tax (${invoice.tax_rate}%)`, { x: labelX, y, size: 10, font });
  page1.drawText(`${formatNumber(invoice.tax)} ${currency}`, { x: valueX - 10, y, size: 10, font });

  y -= 12;
  page1.drawLine({ start: { x: labelX, y }, end: { x: 530, y }, thickness: 1 });
  y -= 22;
  page1.drawText('TOTAL', { x: labelX, y, size: 12, font: fontBold });
  page1.drawText(`${formatNumber(invoice.total)} ${currency}`, { x: valueX - 10, y, size: 12, font: fontBold });

  y -= 12;
  page1.drawLine({ start: { x: labelX, y }, end: { x: 530, y }, thickness: 1 });

  // AHV Waiver
  if (invoice.ahv_waiver) {
    y -= 30;
    page1.drawText('AHV verzicht / Self-employment notice:', { x: 50, y, size: 9, font: fontBold });
    y -= 14;
    page1.drawText('Social insurance contributions (AHV, IV, EO) are settled by the contractor.', { x: 50, y, size: 9, font });
  }

  // Notes
  if (invoice.notes) {
    y = 130;
    page1.drawText('NOTES:', { x: 50, y, size: 10, font: fontBold });
    y -= 15;
    const maxWidth = 480;
    const words = invoice.notes.split(' ');
    let line = '';
    for (const word of words) {
      const testLine = line + word + ' ';
      const lineWidth = font.widthOfTextAtSize(testLine, 9);
      if (lineWidth > maxWidth && line !== '') {
        page1.drawText(line.trim(), { x: 50, y, size: 9, font });
        y -= 12;
        line = word + ' ';
      } else {
        line = testLine;
      }
    }
    if (line.trim()) {
      page1.drawText(line.trim(), { x: 50, y, size: 9, font });
    }
  }

  // Footer
  y = 100;
  page1.drawLine({ start: { x: 50, y }, end: { x: 530, y }, thickness: 0.3 });
  y -= 15;
  page1.drawText('Thank you for your business!', { x: 50, y, size: 10, font });
  y -= 15;
  page1.drawText(`Questions? Contact: ${invoice.company?.email}`, { x: 50, y, size: 9, font });
  y -= 12;
  page1.drawText('Payment information on next page', { x: 50, y, size: 8, font });

  // Page 2 - QR bill or legacy payment information
  const page2 = pdfDoc.addPage([595.28, 841.89]);
  const qrIban = invoice.company?.qr_iban;

  if (qrIban && isValidQrBillIban(qrIban)) {
    await drawQrPaymentPage(page2, pdfDoc, invoice, font, fontBold, currency);
  } else {
    drawLegacyPaymentPage(page2, invoice, font, fontBold, currency, formatNumber);
  }

  return await pdfDoc.save();
}

async function drawQrPaymentPage(
  page2: PDFPage,
  pdfDoc: PDFDocument,
  invoice: any,
  font: PDFFont,
  fontBold: PDFFont,
  currency: string
) {
  const mm2pt = (mm: number) => mm * 2.83465;
  const margin = 55;
  const { width, height } = page2.getSize();
  const black = rgb(0, 0, 0);
  const gray = rgb(0.4, 0.4, 0.4);
  const darkGray = rgb(0.2, 0.2, 0.2);
  const company = invoice.company || {};
  const customer = invoice.customer || {};

  page2.drawText(company.name || '', {
    x: margin,
    y: height - margin,
    size: 14,
    font: fontBold,
    color: black,
  });
  page2.drawText('Zahlteil / QR-Rechnung', {
    x: margin,
    y: height - margin - 22,
    size: 11,
    font: fontBold,
    color: darkGray,
  });
  page2.drawText(`Rechnung ${invoice.invoice_number}`, {
    x: width - margin - 200,
    y: height - margin - 22,
    size: 10,
    font,
    color: gray,
  });

  const qrBillY = mm2pt(35);
  try {
    const qrError = await drawSwissQrBillOnPage(page2, pdfDoc, 0, qrBillY, {
      creditor: {
        name: company.name || '',
        address: company.street || '',
        postalCode: company.postal_code || '',
        city: company.city || '',
        country: company.country || 'CH',
      },
      debtor: customer.company_name || customer.email
        ? {
            name: customer.company_name || customer.email || '',
            address: customer.street || '',
            postalCode: customer.postal_code || '',
            city: customer.city || '',
            country: customer.country || 'CH',
          }
        : undefined,
      amount: invoice.total,
      currency,
      iban: company.qr_iban,
      isQrIban: isQrIban(company.qr_iban),
      reference: invoice.invoice_number,
      additionalInformation: `Rechnung ${invoice.invoice_number}`,
    });

    if (qrError) {
      console.error('[QR-Bill] generation failed:', qrError);
      page2.drawText('Hinweis: QR-Zahlschein konnte nicht erzeugt werden.', {
        x: margin,
        y: qrBillY + mm2pt(110),
        size: 9,
        font: fontBold,
        color: rgb(0.8, 0.2, 0.2),
      });
      page2.drawText(qrError, {
        x: margin,
        y: qrBillY + mm2pt(100),
        size: 8,
        font,
        color: rgb(0.5, 0.5, 0.5),
      });
    }
  } catch (err) {
    console.error('[QR-Bill] unexpected error:', err);
  }

  const footerLeft = [
    company.name,
    [company.street, `${company.postal_code || ''} ${company.city || ''}`.trim()].filter(Boolean).join(', '),
    company.vat_id || company.tax_number ? `UID: ${company.vat_id || company.tax_number}` : undefined,
  ].filter(Boolean) as string[];

  const footerMiddle = [
    company.phone ? `Telefon: ${company.phone}` : undefined,
    company.email ? `E-Mail: ${company.email}` : undefined,
  ].filter(Boolean) as string[];

  const footerRight = [
    company.bank_name,
    company.bic ? `BIC: ${company.bic}` : undefined,
    company.iban ? `IBAN: ${company.iban}` : undefined,
  ].filter(Boolean) as string[];

  const footerY = mm2pt(8);
  page2.drawLine({
    start: { x: margin, y: footerY + mm2pt(22) },
    end: { x: width - margin, y: footerY + mm2pt(22) },
    thickness: 0.5,
    color: gray,
  });

  let fy = footerY + mm2pt(14);
  for (const line of footerLeft) {
    page2.drawText(line, { x: margin, y: fy, size: 8, font, color: gray });
    fy -= 11;
  }

  fy = footerY + mm2pt(14);
  for (const line of footerMiddle) {
    page2.drawText(line, { x: margin + 170, y: fy, size: 8, font, color: gray });
    fy -= 11;
  }

  fy = footerY + mm2pt(14);
  for (const line of footerRight) {
    page2.drawText(line, { x: width - margin - 150, y: fy, size: 8, font, color: gray });
    fy -= 11;
  }
}

function drawLegacyPaymentPage(
  page2: PDFPage,
  invoice: any,
  font: PDFFont,
  fontBold: PDFFont,
  currency: string,
  formatNumber: (num: number) => string
) {
  page2.drawText('Techno on the Block', { x: 50, y: 780, size: 14, font: fontBold });
  page2.drawText('Invoice Center', { x: 50, y: 765, size: 10, font });

  let titleY = 680;
  page2.drawText('PAYMENT INFORMATION', { x: 170, y: titleY, size: 24, font: fontBold });
  titleY -= 25;
  page2.drawText(`Invoice ${invoice.invoice_number}`, { x: 250, y: titleY, size: 12, font });

  const boxX = 100;
  const boxWidth = 400;
  const boxTopY = 580;
  const lineHeight = 40;

  let numRows = 3;
  if (invoice.company?.bank_name) numRows++;
  if (invoice.company?.iban) numRows++;
  if (invoice.company?.bic) numRows++;

  const boxHeight = (numRows * lineHeight) + 20;

  page2.drawRectangle({
    x: boxX,
    y: boxTopY - boxHeight,
    width: boxWidth,
    height: boxHeight,
    borderWidth: 2,
    borderColor: rgb(0, 0, 0)
  });

  const leftX = boxX + 25;
  const rightX = boxX + boxWidth - 25;
  let contentY = boxTopY - 30;

  page2.drawText('INVOICE NUMBER', { x: leftX, y: contentY, size: 10, font: fontBold });
  const invoiceNumWidth = font.widthOfTextAtSize(invoice.invoice_number, 11);
  page2.drawText(invoice.invoice_number, { x: rightX - invoiceNumWidth, y: contentY, size: 11, font });
  contentY -= lineHeight;

  page2.drawLine({ start: { x: leftX, y: contentY + 25 }, end: { x: rightX, y: contentY + 25 }, thickness: 1 });
  page2.drawText('AMOUNT DUE', { x: leftX, y: contentY, size: 10, font: fontBold });
  const amountText = `${formatNumber(invoice.total)} ${currency}`;
  const amountWidth = font.widthOfTextAtSize(amountText, 11);
  page2.drawText(amountText, { x: rightX - amountWidth, y: contentY, size: 11, font });
  contentY -= lineHeight;

  if (invoice.company?.bank_name) {
    page2.drawLine({ start: { x: leftX, y: contentY + 25 }, end: { x: rightX, y: contentY + 25 }, thickness: 1 });
    page2.drawText('BANK NAME', { x: leftX, y: contentY, size: 10, font: fontBold });
    const bankNameWidth = font.widthOfTextAtSize(invoice.company.bank_name, 11);
    page2.drawText(invoice.company.bank_name, { x: rightX - bankNameWidth, y: contentY, size: 11, font });
    contentY -= lineHeight;
  }

  if (invoice.company?.iban) {
    page2.drawLine({ start: { x: leftX, y: contentY + 25 }, end: { x: rightX, y: contentY + 25 }, thickness: 1 });
    page2.drawText('IBAN', { x: leftX, y: contentY, size: 10, font: fontBold });
    const ibanWidth = font.widthOfTextAtSize(invoice.company.iban, 11);
    page2.drawText(invoice.company.iban, { x: rightX - ibanWidth, y: contentY, size: 11, font });
    contentY -= lineHeight;
  }

  if (invoice.company?.bic) {
    page2.drawLine({ start: { x: leftX, y: contentY + 25 }, end: { x: rightX, y: contentY + 25 }, thickness: 1 });
    page2.drawText('BIC', { x: leftX, y: contentY, size: 10, font: fontBold });
    const bicWidth = font.widthOfTextAtSize(invoice.company.bic, 11);
    page2.drawText(invoice.company.bic, { x: rightX - bicWidth, y: contentY, size: 11, font });
    contentY -= lineHeight;
  }

  page2.drawLine({ start: { x: leftX, y: contentY + 25 }, end: { x: rightX, y: contentY + 25 }, thickness: 1 });
  page2.drawText('REFERENCE', { x: leftX, y: contentY, size: 10, font: fontBold });
  const refWidth = font.widthOfTextAtSize(invoice.invoice_number, 11);
  page2.drawText(invoice.invoice_number, { x: rightX - refWidth, y: contentY, size: 11, font });

  const footerY = boxTopY - boxHeight - 50;
  page2.drawText('Please use the invoice number as payment reference.', { x: 150, y: footerY, size: 10, font });
  page2.drawText('Thank you for your business!', { x: 210, y: footerY - 20, size: 10, font });
}

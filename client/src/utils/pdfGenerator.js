import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

export const generateBillPDF = (bill) => {
  const doc = new jsPDF();
  const shopName = 'THE LIQUOR SHOP';
  const shopAddress = '123 Main Street, City - 400001';
  const shopPhone = '+91 98765 43210';
  const shopGST = 'GST: 27AABCU9603R1ZX';

  // Header background
  doc.setFillColor(245, 158, 11); // amber-500
  doc.rect(0, 0, 210, 40, 'F');

  // Shop name
  doc.setTextColor(15, 23, 42);
  doc.setFontSize(22);
  doc.setFont('helvetica', 'bold');
  doc.text(shopName, 105, 14, { align: 'center' });

  doc.setFontSize(9);
  doc.setFont('helvetica', 'normal');
  doc.text(shopAddress, 105, 21, { align: 'center' });
  doc.text(`${shopPhone}  |  ${shopGST}`, 105, 27, { align: 'center' });

  // INVOICE title
  doc.setFillColor(31, 41, 55);
  doc.rect(0, 40, 210, 12, 'F');
  doc.setTextColor(245, 158, 11);
  doc.setFontSize(13);
  doc.setFont('helvetica', 'bold');
  doc.text('TAX INVOICE', 105, 49, { align: 'center' });

  // Bill info
  doc.setTextColor(55, 65, 81);
  doc.setFontSize(9);
  doc.setFont('helvetica', 'normal');

  const date = new Date(bill.createdAt);
  const dateStr = date.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
  const timeStr = date.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });

  doc.text(`Bill No: ${bill.billNumber}`, 14, 60);
  doc.text(`Date: ${dateStr}  ${timeStr}`, 14, 66);
  if (bill.customerName) doc.text(`Customer: ${bill.customerName}`, 14, 72);
  if (bill.customerPhone) doc.text(`Phone: ${bill.customerPhone}`, 14, 78);

  const isSplit    = bill.payments && bill.payments.length > 1;
  const hasDiscount = (bill.discountAmount || 0) > 0;
  const rawSubtotal = (bill.subtotal || 0) + (bill.discountAmount || 0);

  // Payment method info
  if (isSplit) {
    const splitStr = bill.payments.map((p) => `${p.method.toUpperCase()}: ₹${Number(p.amount).toFixed(2)}`).join('  |  ');
    doc.text(`Payment: SPLIT — ${splitStr}`, 14, bill.customerName ? 84 : 72);
  } else {
    doc.text(`Payment: ${bill.paymentMethod?.toUpperCase()}`, 150, 60);
  }
  doc.text(`Cashier: ${bill.createdBy?.name || 'Staff'}`, 150, 66);

  // Items table
  const tableStartY = (bill.customerName || isSplit) ? 91 : 72;
  autoTable(doc, {
    startY: tableStartY,
    head: [['#', 'Product', 'Category', 'Vol', 'MRP', 'Qty', 'Subtotal']],
    body: bill.items.map((item, i) => [
      i + 1,
      item.productName,
      item.category,
      item.volume,
      `₹${Number(item.mrp).toFixed(2)}`,
      item.quantity,
      `₹${Number(item.subtotal).toFixed(2)}`,
    ]),
    headStyles: {
      fillColor: [245, 158, 11],
      textColor: [15, 23, 42],
      fontStyle: 'bold',
      fontSize: 8,
    },
    bodyStyles: { fontSize: 8, textColor: [31, 41, 55] },
    alternateRowStyles: { fillColor: [249, 250, 251] },
    columnStyles: {
      0: { cellWidth: 8 },
      1: { cellWidth: 55 },
      2: { cellWidth: 25 },
      3: { cellWidth: 18 },
      4: { cellWidth: 22 },
      5: { cellWidth: 12 },
      6: { cellWidth: 25 },
    },
  });

  const finalY = doc.lastAutoTable.finalY + 8;

  // Totals box — height depends on whether discount is present
  const boxRows  = hasDiscount ? 5 : 3;  // subtotal [+disc +after-disc] gst divider total
  const boxH     = 10 + boxRows * 7;
  doc.setFillColor(249, 250, 251);
  doc.roundedRect(120, finalY - 2, 76, boxH, 2, 2, 'F');

  doc.setFontSize(9);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(75, 85, 99);

  let ty = finalY + 5;
  doc.text('Subtotal (MRP):', 125, ty);
  doc.text(`₹${rawSubtotal.toFixed(2)}`, 190, ty, { align: 'right' });
  ty += 7;

  if (hasDiscount) {
    const discLabel = bill.discountType === 'percent'
      ? `Discount (${bill.discountValue}%):`
      : 'Discount (Fixed):';
    doc.setTextColor(22, 163, 74); // green
    doc.text(discLabel, 125, ty);
    doc.text(`-₹${Number(bill.discountAmount).toFixed(2)}`, 190, ty, { align: 'right' });
    ty += 7;

    doc.setTextColor(75, 85, 99);
    doc.text('After Discount:', 125, ty);
    doc.text(`₹${Number(bill.subtotal).toFixed(2)}`, 190, ty, { align: 'right' });
    ty += 7;
  }

  doc.setTextColor(75, 85, 99);
  doc.text(`GST (${bill.gstRate}%):`, 125, ty);
  doc.text(`₹${Number(bill.gstAmount).toFixed(2)}`, 190, ty, { align: 'right' });
  ty += 4;

  doc.setDrawColor(245, 158, 11);
  doc.setLineWidth(0.5);
  doc.line(125, ty, 193, ty);
  ty += 7;

  doc.setFontSize(11);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(15, 23, 42);
  doc.text('TOTAL:', 125, ty);
  doc.setTextColor(180, 83, 9);
  doc.text(`₹${Number(bill.totalAmount).toFixed(2)}`, 190, ty, { align: 'right' });

  // Split payment breakdown box (left side)
  if (isSplit) {
    doc.setFillColor(249, 250, 251);
    const spH = 10 + bill.payments.length * 7;
    doc.roundedRect(14, finalY - 2, 80, spH, 2, 2, 'F');
    doc.setFontSize(8);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(107, 114, 128);
    doc.text('PAYMENT BREAKDOWN', 18, finalY + 5);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(31, 41, 55);
    bill.payments.forEach((p, i) => {
      doc.text(`${p.method.toUpperCase()}:`, 18, finalY + 12 + i * 7);
      doc.text(`₹${Number(p.amount).toFixed(2)}`, 88, finalY + 12 + i * 7, { align: 'right' });
    });
  }

  // Footer — push below the tallest block (totals box or split payment box)
  const totalsBottom = ty + 10;
  const footerY = Math.max(totalsBottom, finalY + 50);
  doc.setFontSize(8);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(156, 163, 175);
  doc.text('Thank you for your purchase! Please drink responsibly.', 105, footerY, { align: 'center' });
  doc.text('Government Warning: Alcohol consumption is injurious to health.', 105, footerY + 5, { align: 'center' });

  // Save
  doc.save(`${bill.billNumber}.pdf`);
};

const Bill = require('../models/Bill');

const getClient = () => {
  const { TWILIO_SID, TWILIO_AUTH_TOKEN } = process.env;
  if (!TWILIO_SID || !TWILIO_AUTH_TOKEN || TWILIO_SID.startsWith('AC_PASTE')) {
    throw new Error('Twilio credentials not configured. Fill TWILIO_SID and TWILIO_AUTH_TOKEN in server/.env');
  }
  return require('twilio')(TWILIO_SID, TWILIO_AUTH_TOKEN);
};

const toE164 = (phone) => (phone.startsWith('+') ? phone : `+91${phone.replace(/\D/g, '')}`);

const buildMessage = (bill) => {
  const shopName = process.env.SHOP_NAME || 'THE LIQUOR SHOP';
  const lines = [
    `*${shopName}*`,
    `Bill: ${bill.billNumber}`,
    `Date: ${new Date(bill.createdAt).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}`,
    '',
    ...bill.items.map((i) => `• ${i.productName} x${i.quantity}  ₹${Number(i.subtotal).toFixed(2)}`),
    '',
  ];
  if ((bill.discountAmount || 0) > 0)
    lines.push(`Discount: -₹${Number(bill.discountAmount).toFixed(2)}`);
  lines.push(`GST (${bill.gstRate}%): ₹${Number(bill.gstAmount).toFixed(2)}`);
  if ((bill.pointsRedeemed || 0) > 0)
    lines.push(`Points redeemed: ${bill.pointsRedeemed} pts (-₹${bill.pointsRedeemed})`);
  lines.push(`*Total: ₹${Number(bill.totalAmount).toFixed(2)}*`);
  if ((bill.pointsEarned || 0) > 0)
    lines.push(`\n🎁 +${bill.pointsEarned} loyalty points earned!`);
  lines.push('\nThank you! 🍷');
  return lines.join('\n');
};

// POST /api/sms/send
const sendSMS = async (req, res) => {
  try {
    const { billId, phone } = req.body;
    if (!billId || !phone)
      return res.status(400).json({ success: false, message: 'billId and phone required' });
    const bill = await Bill.findById(billId);
    if (!bill) return res.status(404).json({ success: false, message: 'Bill not found' });
    const from = process.env.TWILIO_FROM_NUMBER;
    if (!from) throw new Error('TWILIO_FROM_NUMBER not set in .env');
    const client = getClient();
    await client.messages.create({ body: buildMessage(bill), from, to: toE164(phone) });
    res.json({ success: true, message: `SMS sent to ${toE164(phone)}` });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// POST /api/sms/whatsapp
const sendWhatsApp = async (req, res) => {
  try {
    const { billId, phone } = req.body;
    if (!billId || !phone)
      return res.status(400).json({ success: false, message: 'billId and phone required' });
    const bill = await Bill.findById(billId);
    if (!bill) return res.status(404).json({ success: false, message: 'Bill not found' });
    const waFrom = process.env.TWILIO_WHATSAPP_FROM || 'whatsapp:+14155238886';
    const client = getClient();
    await client.messages.create({ body: buildMessage(bill), from: waFrom, to: `whatsapp:${toE164(phone)}` });
    res.json({ success: true, message: `WhatsApp sent to ${toE164(phone)}` });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

module.exports = { sendSMS, sendWhatsApp };

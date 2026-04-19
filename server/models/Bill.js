const mongoose = require('mongoose');

const billItemSchema = new mongoose.Schema({
  product: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Product',
    required: true,
  },
  productName: String,
  productBarcode: String,
  category: String,
  volume: String,
  mrp: Number,
  costPrice: { type: Number, default: 0 },
  quantity: {
    type: Number,
    required: true,
    min: 1,
  },
  subtotal: Number,
  itemProfit: { type: Number, default: 0 }, // (mrp - costPrice) * quantity
});

const billSchema = new mongoose.Schema(
  {
    billNumber: {
      type: String,
      unique: true,
    },
    items: [billItemSchema],
    subtotal: {
      type: Number,
      required: true,
    },
    gstRate: {
      type: Number,
      default: 18,
    },
    gstAmount: {
      type: Number,
      required: true,
    },
    totalAmount: {
      type: Number,
      required: true,
    },
    // ── Payment ─────────────────────────────────────────────
    // For single payments: one entry. For split: two entries (e.g. cash + upi).
    payments: [
      {
        method: { type: String, enum: ['cash', 'card', 'upi'], required: true },
        amount: { type: Number, required: true, min: 0 },
      },
    ],
    // Convenience field: 'cash'|'card'|'upi' for single, 'split' for multiple
    paymentMethod: {
      type: String,
      enum: ['cash', 'card', 'upi', 'split'],
      default: 'cash',
    },

    // ── Discount ────────────────────────────────────────────
    discountType: {
      type: String,
      enum: ['none', 'fixed', 'percent'],
      default: 'none',
    },
    discountValue:  { type: Number, default: 0 },   // % or ₹ entered by user
    discountAmount: { type: Number, default: 0 },   // actual ₹ deducted
    discountApprovedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },

    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    // CRM link (optional)
    customer:      { type: mongoose.Schema.Types.ObjectId, ref: 'Customer', default: null },
    customerName:  { type: String, trim: true },
    customerPhone: { type: String, trim: true },

    // Loyalty
    pointsEarned:   { type: Number, default: 0 },
    pointsRedeemed: { type: Number, default: 0 },

    totalProfit: { type: Number, default: 0 },
  },
  { timestamps: true }
);

// Auto-generate bill number before saving
billSchema.pre('save', async function (next) {
  if (!this.billNumber) {
    const date = new Date();
    const dateStr = date.toISOString().slice(0, 10).replace(/-/g, '');
    const count = await mongoose.model('Bill').countDocuments();
    this.billNumber = `BILL-${dateStr}-${String(count + 1).padStart(4, '0')}`;
  }
  next();
});

module.exports = mongoose.model('Bill', billSchema);

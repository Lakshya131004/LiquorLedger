const mongoose = require('mongoose');

// Loyalty: 1 point per ₹100 spent; 1 point = ₹10 discount (max 10% of bill)
const customerSchema = new mongoose.Schema(
  {
    name:    { type: String, required: true, trim: true },
    phone:   { type: String, required: true, unique: true, trim: true },
    email:   { type: String, trim: true, lowercase: true },
    address: { type: String, trim: true },
    notes:   { type: String, trim: true },

    loyaltyPoints: { type: Number, default: 0, min: 0 },
    totalSpent:    { type: Number, default: 0 },
    totalVisits:   { type: Number, default: 0 },

    isActive:  { type: Boolean, default: true },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true }
);

customerSchema.index({ name: 'text', phone: 'text' });

// Points earned on a bill (1 pt per ₹100)
customerSchema.statics.calcPointsEarned = (totalAmount) =>
  Math.floor(totalAmount / 100);

// Max points redeemable on a bill (each pt = ₹10; cap = 10% of bill value)
// maxDiscount₹ = billAmount * 0.1  →  maxPoints = floor(maxDiscount₹ / 10)
customerSchema.statics.calcMaxRedeemable = (billAmount, availablePoints) =>
  Math.min(availablePoints, Math.floor(billAmount / 100));

module.exports = mongoose.model('Customer', customerSchema);

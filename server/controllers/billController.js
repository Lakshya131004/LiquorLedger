const Bill     = require('../models/Bill');
const Product  = require('../models/Product');
const Customer = require('../models/Customer');

// @desc    Create a new bill
// @route   POST /api/bill
// @access  Private
const createBill = async (req, res) => {
  try {
    const {
      items,
      gstRate = 18,
      payments,
      paymentMethod,
      customerName,
      customerPhone,
      customerId      = null,
      pointsToRedeem  = 0,
      discountType    = 'none',
      discountValue   = 0,
      discountApprovedBy = null,
    } = req.body;

    if (!items || items.length === 0)
      return res.status(400).json({ success: false, message: 'No items in bill' });

    // ── Resolve linked CRM customer ──────────────────────────
    let linkedCustomer = null;
    if (customerId) {
      linkedCustomer = await Customer.findById(customerId);
      if (!linkedCustomer || !linkedCustomer.isActive)
        return res.status(404).json({ success: false, message: 'Customer not found' });
    }

    // ── Build enriched items & raw subtotal ──────────────────
    const enrichedItems = [];
    let rawSubtotal = 0;

    for (const item of items) {
      const product = await Product.findById(item.productId);
      if (!product || !product.isActive)
        return res.status(404).json({ success: false, message: `Product not found: ${item.productId}` });
      if (product.stock < item.quantity)
        return res.status(400).json({
          success: false,
          message: `Insufficient stock for ${product.name}. Available: ${product.stock}`,
        });

      const itemSubtotal = product.mrp * item.quantity;
      const itemProfit   = parseFloat(((product.mrp - (product.costPrice || 0)) * item.quantity).toFixed(2));
      rawSubtotal += itemSubtotal;

      enrichedItems.push({
        product:        product._id,
        productName:    product.name,
        productBarcode: product.barcode,
        category:       product.category,
        volume:         product.volume,
        mrp:            product.mrp,
        costPrice:      product.costPrice || 0,
        quantity:       item.quantity,
        subtotal:       itemSubtotal,
        itemProfit,
      });
    }

    // ── Discount calculation ─────────────────────────────────
    let discountAmount = 0;
    if (discountType === 'fixed') {
      discountAmount = Math.min(parseFloat(discountValue) || 0, rawSubtotal);
    } else if (discountType === 'percent') {
      const pct = Math.min(parseFloat(discountValue) || 0, 100);
      discountAmount = parseFloat(((rawSubtotal * pct) / 100).toFixed(2));
    }
    discountAmount = parseFloat(discountAmount.toFixed(2));

    // ── Loyalty point redemption ─────────────────────────────
    // 1 point = ₹1 discount, capped at 10% of post-discount subtotal
    let pointsRedeemed = 0;
    let pointsDiscount = 0;
    if (linkedCustomer && pointsToRedeem > 0) {
      const maxRedeemable = Customer.calcMaxRedeemable(
        rawSubtotal - discountAmount,
        linkedCustomer.loyaltyPoints
      );
      pointsRedeemed = Math.min(Math.floor(pointsToRedeem), maxRedeemable);
      pointsDiscount = pointsRedeemed * 10; // 1 point = ₹10
    }

    const subtotal    = parseFloat((rawSubtotal - discountAmount - pointsDiscount).toFixed(2));
    const gstAmount   = parseFloat(((subtotal * gstRate) / 100).toFixed(2));
    const totalAmount = parseFloat((subtotal + gstAmount).toFixed(2));
    const totalProfit = parseFloat(
      (enrichedItems.reduce((s, i) => s + i.itemProfit, 0) - discountAmount - pointsDiscount).toFixed(2)
    );

    // ── Points earned on this bill ───────────────────────────
    const pointsEarned = linkedCustomer ? Customer.calcPointsEarned(totalAmount) : 0;

    // ── Payment normalisation ────────────────────────────────
    let normalisedPayments, derivedMethod;
    if (payments && Array.isArray(payments) && payments.length > 0) {
      const paidTotal = parseFloat(
        payments.reduce((s, p) => s + (parseFloat(p.amount) || 0), 0).toFixed(2)
      );
      if (Math.abs(paidTotal - totalAmount) > 0.5)
        return res.status(400).json({
          success: false,
          message: `Payment total ₹${paidTotal} does not match bill total ₹${totalAmount}`,
        });
      normalisedPayments = payments.map((p) => ({
        method: p.method,
        amount: parseFloat(parseFloat(p.amount).toFixed(2)),
      }));
      derivedMethod = normalisedPayments.length > 1 ? 'split' : normalisedPayments[0].method;
    } else {
      const method = paymentMethod || 'cash';
      normalisedPayments = [{ method, amount: totalAmount }];
      derivedMethod = method;
    }

    // ── Persist bill ─────────────────────────────────────────
    const bill = await Bill.create({
      items:         enrichedItems,
      subtotal,
      gstRate,
      gstAmount,
      totalAmount,
      totalProfit,
      payments:      normalisedPayments,
      paymentMethod: derivedMethod,
      discountType,
      discountValue:      parseFloat(discountValue) || 0,
      discountAmount,
      discountApprovedBy: discountAmount > 0 ? discountApprovedBy : null,
      customer:      linkedCustomer?._id || null,
      customerName:  linkedCustomer?.name  || customerName,
      customerPhone: linkedCustomer?.phone || customerPhone,
      pointsEarned,
      pointsRedeemed,
      createdBy:     req.user._id,
    });

    // ── Deduct stock ─────────────────────────────────────────
    for (const item of items) {
      await Product.findByIdAndUpdate(item.productId, { $inc: { stock: -item.quantity } });
    }

    // ── Update customer loyalty & stats ─────────────────────
    if (linkedCustomer) {
      await Customer.findByIdAndUpdate(linkedCustomer._id, {
        $inc: {
          loyaltyPoints: pointsEarned - pointsRedeemed,
          totalSpent:    totalAmount,
          totalVisits:   1,
        },
      });
    }

    const populatedBill = await Bill.findById(bill._id)
      .populate('createdBy', 'name email')
      .populate('customer',  'name phone loyaltyPoints');

    res.status(201).json({ success: true, message: 'Bill created successfully', data: populatedBill });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get all bills
// @route   GET /api/bill
// @access  Private
const getBills = async (req, res) => {
  try {
    const { startDate, endDate, page = 1, limit = 20 } = req.query;
    const filter = {};
    if (startDate || endDate) {
      filter.createdAt = {};
      if (startDate) filter.createdAt.$gte = new Date(startDate);
      if (endDate) {
        const end = new Date(endDate);
        end.setHours(23, 59, 59, 999);
        filter.createdAt.$lte = end;
      }
    }
    const skip = (page - 1) * limit;
    const [bills, total] = await Promise.all([
      Bill.find(filter)
        .populate('createdBy', 'name email')
        .populate('customer',  'name phone')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(Number(limit)),
      Bill.countDocuments(filter),
    ]);
    res.json({ success: true, data: bills, pagination: { total, page: Number(page), pages: Math.ceil(total / limit) } });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get a single bill
// @route   GET /api/bill/:id
// @access  Private
const getBillById = async (req, res) => {
  try {
    const bill = await Bill.findById(req.params.id)
      .populate('createdBy', 'name email')
      .populate('customer',  'name phone loyaltyPoints');
    if (!bill)
      return res.status(404).json({ success: false, message: 'Bill not found' });
    res.json({ success: true, data: bill });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

module.exports = { createBill, getBills, getBillById };

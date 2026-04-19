const Customer = require('../models/Customer');
const Bill     = require('../models/Bill');

// GET /api/customers?q=&page=&limit=
const getCustomers = async (req, res) => {
  try {
    const { q, page = 1, limit = 20 } = req.query;
    const filter = { isActive: true };
    if (q) filter.$or = [
      { name:  { $regex: q, $options: 'i' } },
      { phone: { $regex: q, $options: 'i' } },
      { email: { $regex: q, $options: 'i' } },
    ];
    const skip = (page - 1) * limit;
    const [customers, total] = await Promise.all([
      Customer.find(filter).sort({ totalSpent: -1 }).skip(skip).limit(Number(limit)),
      Customer.countDocuments(filter),
    ]);
    res.json({ success: true, data: customers, pagination: { total, page: Number(page), pages: Math.ceil(total / limit) } });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
};

// GET /api/customers/search?phone=  — used from Billing (any logged-in user)
const searchByPhone = async (req, res) => {
  try {
    const { phone } = req.query;
    if (!phone) return res.json({ success: true, data: [] });
    const customers = await Customer.find({
      isActive: true,
      $or: [
        { phone: { $regex: phone, $options: 'i' } },
        { name:  { $regex: phone, $options: 'i' } },
      ],
    }).limit(6);
    res.json({ success: true, data: customers });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
};

// GET /api/customers/:id
const getCustomerById = async (req, res) => {
  try {
    const customer = await Customer.findById(req.params.id);
    if (!customer || !customer.isActive)
      return res.status(404).json({ success: false, message: 'Customer not found' });
    const bills = await Bill.find({ customer: customer._id })
      .select('billNumber createdAt totalAmount discountAmount pointsEarned pointsRedeemed paymentMethod items')
      .sort({ createdAt: -1 }).limit(50);
    res.json({ success: true, data: { ...customer.toObject(), bills } });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
};

// POST /api/customers
const createCustomer = async (req, res) => {
  try {
    const { name, phone, email, address, notes } = req.body;
    if (!name || !phone)
      return res.status(400).json({ success: false, message: 'Name and phone are required' });
    const existing = await Customer.findOne({ phone });
    if (existing)
      return res.status(400).json({ success: false, message: 'Customer with this phone already exists' });
    const customer = await Customer.create({ name, phone, email, address, notes, createdBy: req.user._id });
    res.status(201).json({ success: true, message: 'Customer created', data: customer });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
};

// PUT /api/customers/:id
const updateCustomer = async (req, res) => {
  try {
    const { name, phone, email, address, notes } = req.body;
    const customer = await Customer.findByIdAndUpdate(
      req.params.id, { name, phone, email, address, notes }, { new: true, runValidators: true }
    );
    if (!customer) return res.status(404).json({ success: false, message: 'Customer not found' });
    res.json({ success: true, message: 'Customer updated', data: customer });
  } catch (err) {
    if (err.code === 11000) return res.status(400).json({ success: false, message: 'Phone already in use' });
    res.status(500).json({ success: false, message: err.message });
  }
};

// DELETE /api/customers/:id
const deleteCustomer = async (req, res) => {
  try {
    await Customer.findByIdAndUpdate(req.params.id, { isActive: false });
    res.json({ success: true, message: 'Customer deleted' });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
};

// GET /api/customers/:id/report
const customerReport = async (req, res) => {
  try {
    const customer = await Customer.findById(req.params.id);
    if (!customer) return res.status(404).json({ success: false, message: 'Customer not found' });

    const bills = await Bill.find({ customer: customer._id }).sort({ createdAt: -1 });

    const totalSpent        = bills.reduce((s, b) => s + b.totalAmount, 0);
    const totalDiscount     = bills.reduce((s, b) => s + (b.discountAmount || 0), 0);
    const totalPointsEarned = bills.reduce((s, b) => s + (b.pointsEarned || 0), 0);
    const totalPointsRedeemed = bills.reduce((s, b) => s + (b.pointsRedeemed || 0), 0);

    // Monthly breakdown
    const monthly = {};
    bills.forEach((b) => {
      const key = b.createdAt.toISOString().slice(0, 7);
      if (!monthly[key]) monthly[key] = { month: key, visits: 0, spent: 0 };
      monthly[key].visits += 1;
      monthly[key].spent  += b.totalAmount;
    });

    res.json({
      success: true,
      data: {
        customer,
        totalSpent:           parseFloat(totalSpent.toFixed(2)),
        totalDiscount:        parseFloat(totalDiscount.toFixed(2)),
        totalVisits:          bills.length,
        totalPointsEarned,
        totalPointsRedeemed,
        currentPoints:        customer.loyaltyPoints,
        monthlyBreakdown:     Object.values(monthly).sort((a, b) => b.month.localeCompare(a.month)),
        recentBills:          bills.slice(0, 20),
      },
    });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
};

module.exports = { getCustomers, searchByPhone, getCustomerById, createCustomer, updateCustomer, deleteCustomer, customerReport };

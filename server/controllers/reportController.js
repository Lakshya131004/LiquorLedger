const Bill = require('../models/Bill');
const Product = require('../models/Product');

// @desc    Get daily sales report
// @route   GET /api/reports/daily
// @access  Admin
const getDailyReport = async (req, res) => {
  try {
    const { date } = req.query;
    const targetDate = date ? new Date(date) : new Date();

    const startOfDay = new Date(targetDate);
    startOfDay.setHours(0, 0, 0, 0);

    const endOfDay = new Date(targetDate);
    endOfDay.setHours(23, 59, 59, 999);

    const bills = await Bill.find({
      createdAt: { $gte: startOfDay, $lte: endOfDay },
    });

    const totalSales = bills.reduce((sum, b) => sum + b.totalAmount, 0);
    const totalTransactions = bills.length;
    const totalGST = bills.reduce((sum, b) => sum + b.gstAmount, 0);

    // Top selling products
    const productSales = {};
    bills.forEach((bill) => {
      bill.items.forEach((item) => {
        const key = item.productName;
        if (!productSales[key]) {
          productSales[key] = { name: key, quantity: 0, revenue: 0 };
        }
        productSales[key].quantity += item.quantity;
        productSales[key].revenue += item.subtotal;
      });
    });

    const topProducts = Object.values(productSales)
      .sort((a, b) => b.quantity - a.quantity)
      .slice(0, 10);

    res.json({
      success: true,
      data: {
        date: targetDate.toISOString().slice(0, 10),
        totalSales: parseFloat(totalSales.toFixed(2)),
        totalTransactions,
        totalGST: parseFloat(totalGST.toFixed(2)),
        topProducts,
        bills,
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get sales summary for date range
// @route   GET /api/reports/summary
// @access  Admin
const getSummaryReport = async (req, res) => {
  try {
    const { startDate, endDate } = req.query;

    const start = startDate ? new Date(startDate) : new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
    start.setHours(0, 0, 0, 0);

    const end = endDate ? new Date(endDate) : new Date();
    end.setHours(23, 59, 59, 999);

    const summary = await Bill.aggregate([
      { $match: { createdAt: { $gte: start, $lte: end } } },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
          totalSales: { $sum: '$totalAmount' },
          transactions: { $sum: 1 },
          totalGST: { $sum: '$gstAmount' },
        },
      },
      { $sort: { _id: 1 } },
    ]);

    res.json({ success: true, data: summary });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get low stock products
// @route   GET /api/reports/low-stock
// @access  Admin
const getLowStockProducts = async (req, res) => {
  try {
    const products = await Product.find({
      isActive: true,
      $expr: { $lte: ['$stock', '$lowStockThreshold'] },
    }).sort({ stock: 1 });

    res.json({ success: true, data: products, count: products.length });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get profit report (today / weekly / monthly / custom date)
// @route   GET /api/reports/profit?range=today|week|month&date=YYYY-MM-DD
// @access  Admin
const getProfitReport = async (req, res) => {
  try {
    const { range = 'today', date } = req.query;

    const now = new Date();

    // Build time ranges
    const ranges = {
      today: () => {
        const s = new Date(now); s.setHours(0, 0, 0, 0);
        const e = new Date(now); e.setHours(23, 59, 59, 999);
        return { start: s, end: e };
      },
      week: () => {
        const s = new Date(now); s.setDate(now.getDate() - 6); s.setHours(0, 0, 0, 0);
        const e = new Date(now); e.setHours(23, 59, 59, 999);
        return { start: s, end: e };
      },
      month: () => {
        const s = new Date(now.getFullYear(), now.getMonth(), 1);
        const e = new Date(now); e.setHours(23, 59, 59, 999);
        return { start: s, end: e };
      },
      custom: () => {
        const d = date ? new Date(date) : now;
        const s = new Date(d); s.setHours(0, 0, 0, 0);
        const e = new Date(d); e.setHours(23, 59, 59, 999);
        return { start: s, end: e };
      },
    };

    const { start, end } = (ranges[range] || ranges.today)();

    const bills = await Bill.find({ createdAt: { $gte: start, $lte: end } });

    const totalProfit = bills.reduce((s, b) => s + (b.totalProfit || 0), 0);
    const totalRevenue = bills.reduce((s, b) => s + b.totalAmount, 0);
    const totalTransactions = bills.length;

    // Profit per product
    const productProfit = {};
    bills.forEach((bill) => {
      bill.items.forEach((item) => {
        const key = item.productName;
        if (!productProfit[key]) {
          productProfit[key] = {
            name: key,
            category: item.category,
            unitsSold: 0,
            revenue: 0,
            profit: 0,
            mrp: item.mrp,
            costPrice: item.costPrice || 0,
          };
        }
        productProfit[key].unitsSold += item.quantity;
        productProfit[key].revenue += item.subtotal;
        productProfit[key].profit += item.itemProfit || 0;
      });
    });

    const topProfitProducts = Object.values(productProfit)
      .sort((a, b) => b.profit - a.profit)
      .slice(0, 10);

    // Daily trend for charts (only for week/month ranges)
    const dailyTrend = await Bill.aggregate([
      { $match: { createdAt: { $gte: start, $lte: end } } },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
          profit: { $sum: '$totalProfit' },
          revenue: { $sum: '$totalAmount' },
          transactions: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
    ]);

    res.json({
      success: true,
      data: {
        range,
        period: { start, end },
        totalProfit: parseFloat(totalProfit.toFixed(2)),
        totalRevenue: parseFloat(totalRevenue.toFixed(2)),
        totalTransactions,
        profitMargin: totalRevenue > 0 ? parseFloat(((totalProfit / totalRevenue) * 100).toFixed(1)) : 0,
        topProfitProducts,
        dailyTrend,
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

module.exports = { getDailyReport, getSummaryReport, getLowStockProducts, getProfitReport };

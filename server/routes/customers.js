const express = require('express');
const router  = express.Router();
const {
  getCustomers, searchByPhone, getCustomerById,
  createCustomer, updateCustomer, deleteCustomer, customerReport,
} = require('../controllers/customerController');
const { protect, adminOnly } = require('../middleware/auth');

router.get('/search',      protect, searchByPhone);           // any staff — used from billing
router.get('/',            protect, adminOnly, getCustomers);
router.get('/:id/report',  protect, adminOnly, customerReport);
router.get('/:id',         protect, adminOnly, getCustomerById);
router.post('/',           protect, createCustomer);          // staff can create customers
router.put('/:id',         protect, adminOnly, updateCustomer);
router.delete('/:id',      protect, adminOnly, deleteCustomer);

module.exports = router;

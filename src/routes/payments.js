const express = require('express');
const router = express.Router();
const { body, param } = require('express-validator');
const validate = require('../middleware/validate');
const { authenticate, authorize } = require('../middleware/auth');
const {
  getPayments,
  getPayment,
  getPaymentBySession,
  createPayment,
  updatePayment,
  generateReceipt,
  refundPayment
} = require('../controllers/paymentController');

// All routes require authentication
router.use(authenticate);

/**
 * @route   GET /api/payments
 * @desc    Get all payments with filters
 * @access  Private
 */
router.get('/', getPayments);

/**
 * @route   GET /api/payments/session/:sessionId
 * @desc    Get payment for session
 * @access  Private
 */
router.get(
  '/session/:sessionId',
  [param('sessionId').isInt().withMessage('Invalid session ID')],
  validate,
  getPaymentBySession
);

/**
 * @route   GET /api/payments/:id
 * @desc    Get single payment
 * @access  Private
 */
router.get(
  '/:id',
  [param('id').isInt().withMessage('Invalid payment ID')],
  validate,
  getPayment
);

/**
 * @route   POST /api/payments
 * @desc    Process payment
 * @access  Private
 */
router.post(
  '/',
  [
    body('session_id')
      .isInt()
      .withMessage('Valid session ID is required'),
    body('amount')
      .isFloat({ min: 0 })
      .withMessage('Amount must be a positive number'),
    body('payment_method')
      .isIn(['cash', 'card', 'upi', 'wallet'])
      .withMessage('Invalid payment method'),
    body('transaction_id')
      .optional()
      .trim(),
    body('notes')
      .optional()
      .trim()
  ],
  validate,
  createPayment
);

/**
 * @route   PUT /api/payments/:id
 * @desc    Update payment status
 * @access  Private (Admin only)
 */
router.put(
  '/:id',
  authorize('admin'),
  [
    param('id').isInt().withMessage('Invalid payment ID'),
    body('payment_status')
      .optional()
      .isIn(['pending', 'completed', 'failed', 'refunded'])
      .withMessage('Invalid payment status'),
    body('notes')
      .optional()
      .trim()
  ],
  validate,
  updatePayment
);

/**
 * @route   POST /api/payments/:id/receipt
 * @desc    Generate receipt
 * @access  Private
 */
router.post(
  '/:id/receipt',
  [param('id').isInt().withMessage('Invalid payment ID')],
  validate,
  generateReceipt
);

/**
 * @route   POST /api/payments/refund/:id
 * @desc    Refund payment
 * @access  Private (Admin only)
 */
router.post(
  '/refund/:id',
  authorize('admin'),
  [
    param('id').isInt().withMessage('Invalid payment ID'),
    body('reason')
      .optional()
      .trim()
  ],
  validate,
  refundPayment
);

module.exports = router;

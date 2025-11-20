const express = require('express');
const router = express.Router();
const { body, param } = require('express-validator');
const validate = require('../middleware/validate');
const { authenticate, authorize } = require('../middleware/auth');
const {
  getPrinters,
  getPrinter,
  createPrinter,
  updatePrinter,
  deletePrinter,
  testPrint,
  printReceipt
} = require('../controllers/printerController');

// All routes require authentication
router.use(authenticate);

/**
 * @route   GET /api/printers
 * @desc    Get all printers
 * @access  Private
 */
router.get('/', getPrinters);

/**
 * @route   GET /api/printers/:id
 * @desc    Get single printer
 * @access  Private
 */
router.get(
  '/:id',
  [param('id').isInt().withMessage('Invalid printer ID')],
  validate,
  getPrinter
);

/**
 * @route   POST /api/printers
 * @desc    Add printer
 * @access  Private (Admin only)
 */
router.post(
  '/',
  authorize('admin'),
  [
    body('printer_name')
      .trim()
      .notEmpty()
      .withMessage('Printer name is required'),
    body('printer_type')
      .isIn(['thermal', 'network', 'usb', 'bluetooth'])
      .withMessage('Invalid printer type'),
    body('ip_address')
      .optional()
      .isIP()
      .withMessage('Invalid IP address'),
    body('port')
      .optional()
      .isInt({ min: 1, max: 65535 })
      .withMessage('Port must be between 1 and 65535'),
    body('is_default')
      .optional()
      .isBoolean()
      .withMessage('is_default must be boolean'),
    body('paper_width')
      .optional()
      .isInt({ min: 30, max: 120 })
      .withMessage('Paper width must be between 30mm and 120mm')
  ],
  validate,
  createPrinter
);

/**
 * @route   PUT /api/printers/:id
 * @desc    Update printer
 * @access  Private (Admin only)
 */
router.put(
  '/:id',
  authorize('admin'),
  [
    param('id').isInt().withMessage('Invalid printer ID'),
    body('status')
      .optional()
      .isIn(['online', 'offline', 'error'])
      .withMessage('Invalid status'),
    body('is_default')
      .optional()
      .isBoolean()
      .withMessage('is_default must be boolean')
  ],
  validate,
  updatePrinter
);

/**
 * @route   DELETE /api/printers/:id
 * @desc    Remove printer
 * @access  Private (Admin only)
 */
router.delete(
  '/:id',
  authorize('admin'),
  [param('id').isInt().withMessage('Invalid printer ID')],
  validate,
  deletePrinter
);

/**
 * @route   POST /api/printers/test
 * @desc    Test print
 * @access  Private
 */
router.post(
  '/test',
  [
    body('printer_id')
      .optional()
      .isInt()
      .withMessage('Printer ID must be an integer')
  ],
  validate,
  testPrint
);

/**
 * @route   POST /api/printers/print-receipt
 * @desc    Print receipt
 * @access  Private
 */
router.post(
  '/print-receipt',
  [
    body('payment_id')
      .isInt()
      .withMessage('Payment ID is required'),
    body('printer_id')
      .optional()
      .isInt()
      .withMessage('Printer ID must be an integer')
  ],
  validate,
  printReceipt
);

module.exports = router;

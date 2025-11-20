const express = require('express');
const router = express.Router();
const { body, param } = require('express-validator');
const validate = require('../middleware/validate');
const { authenticate, authorize } = require('../middleware/auth');
const {
  getTables,
  getTable,
  createTable,
  updateTable,
  deleteTable,
  getTableStatus,
  assignDevice
} = require('../controllers/tableController');

// All routes require authentication
router.use(authenticate);

/**
 * @route   GET /api/tables
 * @desc    Get all tables
 * @access  Private
 */
router.get('/', getTables);

/**
 * @route   GET /api/tables/:id
 * @desc    Get single table
 * @access  Private
 */
router.get(
  '/:id',
  [param('id').isInt().withMessage('Invalid table ID')],
  validate,
  getTable
);

/**
 * @route   POST /api/tables
 * @desc    Create new table
 * @access  Private (Admin only)
 */
router.post(
  '/',
  authorize('admin'),
  [
    body('table_number')
      .isInt({ min: 1 })
      .withMessage('Table number must be a positive integer'),
    body('capacity')
      .isInt({ min: 1, max: 50 })
      .withMessage('Capacity must be between 1 and 50'),
    body('location')
      .optional()
      .trim()
      .isLength({ max: 255 })
      .withMessage('Location must not exceed 255 characters'),
    body('description')
      .optional()
      .trim(),
    body('smart_device_id')
      .optional()
      .isInt()
      .withMessage('Device ID must be an integer')
  ],
  validate,
  createTable
);

/**
 * @route   PUT /api/tables/:id
 * @desc    Update table
 * @access  Private (Admin only)
 */
router.put(
  '/:id',
  authorize('admin'),
  [
    param('id').isInt().withMessage('Invalid table ID'),
    body('table_number')
      .optional()
      .isInt({ min: 1 })
      .withMessage('Table number must be a positive integer'),
    body('capacity')
      .optional()
      .isInt({ min: 1, max: 50 })
      .withMessage('Capacity must be between 1 and 50'),
    body('status')
      .optional()
      .isIn(['available', 'occupied', 'reserved', 'maintenance'])
      .withMessage('Invalid status'),
    body('location')
      .optional()
      .trim(),
    body('description')
      .optional()
      .trim(),
    body('smart_device_id')
      .optional()
      .isInt()
      .withMessage('Device ID must be an integer')
  ],
  validate,
  updateTable
);

/**
 * @route   DELETE /api/tables/:id
 * @desc    Delete table
 * @access  Private (Admin only)
 */
router.delete(
  '/:id',
  authorize('admin'),
  [param('id').isInt().withMessage('Invalid table ID')],
  validate,
  deleteTable
);

/**
 * @route   GET /api/tables/:id/status
 * @desc    Get table status with current session info
 * @access  Private
 */
router.get(
  '/:id/status',
  [param('id').isInt().withMessage('Invalid table ID')],
  validate,
  getTableStatus
);

/**
 * @route   PUT /api/tables/:id/assign-device
 * @desc    Assign smart device to table
 * @access  Private (Admin only)
 */
router.put(
  '/:id/assign-device',
  authorize('admin'),
  [
    param('id').isInt().withMessage('Invalid table ID'),
    body('device_id')
      .optional({ nullable: true })
      .isInt()
      .withMessage('Device ID must be an integer')
  ],
  validate,
  assignDevice
);

module.exports = router;

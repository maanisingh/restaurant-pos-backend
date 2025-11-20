const express = require('express');
const router = express.Router();
const { body, param } = require('express-validator');
const validate = require('../middleware/validate');
const { authenticate, authorize } = require('../middleware/auth');
const {
  getStats,
  getRevenue,
  getUsage,
  getUsers,
  updateUser
} = require('../controllers/adminController');

// All routes require authentication and admin role
router.use(authenticate);
router.use(authorize('admin'));

/**
 * @route   GET /api/admin/stats
 * @desc    Get dashboard statistics
 * @access  Private (Admin only)
 */
router.get('/stats', getStats);

/**
 * @route   GET /api/admin/revenue
 * @desc    Get revenue reports
 * @access  Private (Admin only)
 */
router.get('/revenue', getRevenue);

/**
 * @route   GET /api/admin/usage
 * @desc    Get usage analytics
 * @access  Private (Admin only)
 */
router.get('/usage', getUsage);

/**
 * @route   GET /api/admin/users
 * @desc    Get all users
 * @access  Private (Admin only)
 */
router.get('/users', getUsers);

/**
 * @route   PUT /api/admin/users/:id
 * @desc    Update user
 * @access  Private (Admin only)
 */
router.put(
  '/users/:id',
  [
    param('id').isInt().withMessage('Invalid user ID'),
    body('role')
      .optional()
      .isIn(['admin', 'staff', 'user'])
      .withMessage('Invalid role'),
    body('is_active')
      .optional()
      .isBoolean()
      .withMessage('is_active must be boolean'),
    body('full_name')
      .optional()
      .trim()
  ],
  validate,
  updateUser
);

module.exports = router;

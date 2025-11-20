const express = require('express');
const router = express.Router();
const { body, param } = require('express-validator');
const validate = require('../middleware/validate');
const { authenticate, authorize } = require('../middleware/auth');
const {
  getSessions,
  getActiveSessions,
  getSession,
  getTableSessions,
  createSession,
  endSession,
  cancelSession
} = require('../controllers/sessionController');

// All routes require authentication
router.use(authenticate);

/**
 * @route   GET /api/sessions
 * @desc    Get all sessions with filters
 * @access  Private
 */
router.get('/', getSessions);

/**
 * @route   GET /api/sessions/active
 * @desc    Get all active sessions
 * @access  Private
 */
router.get('/active', getActiveSessions);

/**
 * @route   GET /api/sessions/table/:tableId
 * @desc    Get sessions for specific table
 * @access  Private
 */
router.get(
  '/table/:tableId',
  [param('tableId').isInt().withMessage('Invalid table ID')],
  validate,
  getTableSessions
);

/**
 * @route   GET /api/sessions/:id
 * @desc    Get single session
 * @access  Private
 */
router.get(
  '/:id',
  [param('id').isInt().withMessage('Invalid session ID')],
  validate,
  getSession
);

/**
 * @route   POST /api/sessions
 * @desc    Start new session
 * @access  Private
 */
router.post(
  '/',
  [
    body('table_id')
      .isInt()
      .withMessage('Valid table ID is required'),
    body('hourly_rate')
      .optional()
      .isFloat({ min: 0 })
      .withMessage('Hourly rate must be a positive number'),
    body('notes')
      .optional()
      .trim()
  ],
  validate,
  createSession
);

/**
 * @route   PUT /api/sessions/:id/end
 * @desc    End session
 * @access  Private
 */
router.put(
  '/:id/end',
  [param('id').isInt().withMessage('Invalid session ID')],
  validate,
  endSession
);

/**
 * @route   DELETE /api/sessions/:id
 * @desc    Cancel session
 * @access  Private (Admin only)
 */
router.delete(
  '/:id',
  authorize('admin'),
  [param('id').isInt().withMessage('Invalid session ID')],
  validate,
  cancelSession
);

module.exports = router;

const express = require('express');
const router = express.Router();
const { body, param } = require('express-validator');
const validate = require('../middleware/validate');
const { authenticate, authorize } = require('../middleware/auth');
const {
  getDevices,
  getDevice,
  createDevice,
  updateDevice,
  deleteDevice,
  controlDevice,
  getDeviceStatus,
  getDeviceEnergy
} = require('../controllers/deviceController');

// All routes require authentication
router.use(authenticate);

/**
 * @route   GET /api/devices
 * @desc    Get all smart devices
 * @access  Private
 */
router.get('/', getDevices);

/**
 * @route   GET /api/devices/:id
 * @desc    Get single device
 * @access  Private
 */
router.get(
  '/:id',
  [param('id').isInt().withMessage('Invalid device ID')],
  validate,
  getDevice
);

/**
 * @route   POST /api/devices
 * @desc    Add new device
 * @access  Private (Admin only)
 */
router.post(
  '/',
  authorize('admin'),
  [
    body('device_name')
      .trim()
      .notEmpty()
      .withMessage('Device name is required'),
    body('device_type')
      .isIn(['plug', 'bulb', 'strip'])
      .withMessage('Device type must be plug, bulb, or strip'),
    body('device_model')
      .optional()
      .trim(),
    body('ip_address')
      .optional()
      .isIP()
      .withMessage('Invalid IP address'),
    body('mac_address')
      .optional()
      .matches(/^([0-9A-Fa-f]{2}[:-]){5}([0-9A-Fa-f]{2})$/)
      .withMessage('Invalid MAC address format'),
    body('brightness')
      .optional()
      .isInt({ min: 0, max: 100 })
      .withMessage('Brightness must be between 0 and 100'),
    body('energy_monitoring')
      .optional()
      .isBoolean()
      .withMessage('Energy monitoring must be boolean')
  ],
  validate,
  createDevice
);

/**
 * @route   PUT /api/devices/:id
 * @desc    Update device
 * @access  Private (Admin only)
 */
router.put(
  '/:id',
  authorize('admin'),
  [
    param('id').isInt().withMessage('Invalid device ID'),
    body('device_name')
      .optional()
      .trim(),
    body('device_type')
      .optional()
      .isIn(['plug', 'bulb', 'strip'])
      .withMessage('Device type must be plug, bulb, or strip'),
    body('ip_address')
      .optional()
      .isIP()
      .withMessage('Invalid IP address'),
    body('status')
      .optional()
      .isIn(['online', 'offline', 'error'])
      .withMessage('Invalid status'),
    body('brightness')
      .optional()
      .isInt({ min: 0, max: 100 })
      .withMessage('Brightness must be between 0 and 100')
  ],
  validate,
  updateDevice
);

/**
 * @route   DELETE /api/devices/:id
 * @desc    Remove device
 * @access  Private (Admin only)
 */
router.delete(
  '/:id',
  authorize('admin'),
  [param('id').isInt().withMessage('Invalid device ID')],
  validate,
  deleteDevice
);

/**
 * @route   POST /api/devices/:id/control
 * @desc    Control device (on/off, brightness)
 * @access  Private
 */
router.post(
  '/:id/control',
  [
    param('id').isInt().withMessage('Invalid device ID'),
    body('action')
      .isIn(['on', 'off', 'toggle', 'brightness', 'color_temp'])
      .withMessage('Invalid action'),
    body('brightness')
      .optional()
      .isInt({ min: 0, max: 100 })
      .withMessage('Brightness must be between 0 and 100'),
    body('color_temp')
      .optional()
      .isInt({ min: 2500, max: 6500 })
      .withMessage('Color temperature must be between 2500K and 6500K')
  ],
  validate,
  controlDevice
);

/**
 * @route   GET /api/devices/:id/status
 * @desc    Get device status
 * @access  Private
 */
router.get(
  '/:id/status',
  [param('id').isInt().withMessage('Invalid device ID')],
  validate,
  getDeviceStatus
);

/**
 * @route   GET /api/devices/:id/energy
 * @desc    Get device energy usage
 * @access  Private
 */
router.get(
  '/:id/energy',
  [param('id').isInt().withMessage('Invalid device ID')],
  validate,
  getDeviceEnergy
);

module.exports = router;

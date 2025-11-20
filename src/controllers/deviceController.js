const db = require('../config/database');
const { asyncHandler } = require('../middleware/errorHandler');

/**
 * @route   GET /api/devices
 * @desc    Get all smart devices
 * @access  Private
 */
const getDevices = asyncHandler(async (req, res) => {
  const { device_type, status } = req.query;

  let query = `
    SELECT d.*,
           t.table_number, t.id as table_id
    FROM smart_devices d
    LEFT JOIN restaurant_tables t ON d.id = t.smart_device_id
    WHERE 1=1
  `;
  const params = [];
  let paramCount = 1;

  if (device_type) {
    query += ` AND d.device_type = $${paramCount}`;
    params.push(device_type);
    paramCount++;
  }

  if (status) {
    query += ` AND d.status = $${paramCount}`;
    params.push(status);
    paramCount++;
  }

  query += ' ORDER BY d.device_name';

  const result = await db.query(query, params);

  res.json({
    success: true,
    data: result.rows,
    count: result.rows.length
  });
});

/**
 * @route   GET /api/devices/:id
 * @desc    Get single device
 * @access  Private
 */
const getDevice = asyncHandler(async (req, res) => {
  const { id } = req.params;

  const result = await db.query(
    `SELECT d.*,
            t.table_number, t.id as table_id, t.location
     FROM smart_devices d
     LEFT JOIN restaurant_tables t ON d.id = t.smart_device_id
     WHERE d.id = $1`,
    [id]
  );

  if (result.rows.length === 0) {
    return res.status(404).json({
      success: false,
      message: 'Device not found'
    });
  }

  res.json({
    success: true,
    data: result.rows[0]
  });
});

/**
 * @route   POST /api/devices
 * @desc    Add new device
 * @access  Private (Admin only)
 */
const createDevice = asyncHandler(async (req, res) => {
  const {
    device_name,
    device_type,
    device_model,
    ip_address,
    mac_address,
    brightness = 100,
    color_temp,
    energy_monitoring = false
  } = req.body;

  const result = await db.query(
    `INSERT INTO smart_devices (
      device_name, device_type, device_model, ip_address, mac_address,
      brightness, color_temp, energy_monitoring, status
    ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, 'offline')
    RETURNING *`,
    [device_name, device_type, device_model, ip_address, mac_address, brightness, color_temp, energy_monitoring]
  );

  res.status(201).json({
    success: true,
    message: 'Device added successfully',
    data: result.rows[0]
  });
});

/**
 * @route   PUT /api/devices/:id
 * @desc    Update device
 * @access  Private (Admin only)
 */
const updateDevice = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const {
    device_name,
    device_type,
    device_model,
    ip_address,
    mac_address,
    status,
    brightness,
    color_temp,
    energy_monitoring
  } = req.body;

  const result = await db.query(
    `UPDATE smart_devices
     SET device_name = COALESCE($1, device_name),
         device_type = COALESCE($2, device_type),
         device_model = COALESCE($3, device_model),
         ip_address = COALESCE($4, ip_address),
         mac_address = COALESCE($5, mac_address),
         status = COALESCE($6, status),
         brightness = COALESCE($7, brightness),
         color_temp = COALESCE($8, color_temp),
         energy_monitoring = COALESCE($9, energy_monitoring),
         last_seen = CURRENT_TIMESTAMP
     WHERE id = $10
     RETURNING *`,
    [device_name, device_type, device_model, ip_address, mac_address, status, brightness, color_temp, energy_monitoring, id]
  );

  if (result.rows.length === 0) {
    return res.status(404).json({
      success: false,
      message: 'Device not found'
    });
  }

  res.json({
    success: true,
    message: 'Device updated successfully',
    data: result.rows[0]
  });
});

/**
 * @route   DELETE /api/devices/:id
 * @desc    Remove device
 * @access  Private (Admin only)
 */
const deleteDevice = asyncHandler(async (req, res) => {
  const { id } = req.params;

  // Check if device is assigned to any table
  const tableCheck = await db.query(
    'SELECT table_number FROM restaurant_tables WHERE smart_device_id = $1',
    [id]
  );

  if (tableCheck.rows.length > 0) {
    return res.status(400).json({
      success: false,
      message: `Device is assigned to table ${tableCheck.rows[0].table_number}. Please unassign it first.`
    });
  }

  const result = await db.query(
    'DELETE FROM smart_devices WHERE id = $1 RETURNING *',
    [id]
  );

  if (result.rows.length === 0) {
    return res.status(404).json({
      success: false,
      message: 'Device not found'
    });
  }

  res.json({
    success: true,
    message: 'Device removed successfully',
    data: result.rows[0]
  });
});

/**
 * @route   POST /api/devices/:id/control
 * @desc    Control device (on/off, brightness)
 * @access  Private
 */
const controlDevice = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { action, brightness, color_temp } = req.body;

  // Get device info
  const deviceResult = await db.query(
    'SELECT * FROM smart_devices WHERE id = $1',
    [id]
  );

  if (deviceResult.rows.length === 0) {
    return res.status(404).json({
      success: false,
      message: 'Device not found'
    });
  }

  const device = deviceResult.rows[0];

  // Prepare update values based on action
  let updateFields = {};

  switch (action) {
    case 'on':
      updateFields.current_state = true;
      updateFields.status = 'online';
      break;
    case 'off':
      updateFields.current_state = false;
      updateFields.status = 'online';
      break;
    case 'toggle':
      updateFields.current_state = !device.current_state;
      updateFields.status = 'online';
      break;
    case 'brightness':
      if (device.device_type !== 'bulb') {
        return res.status(400).json({
          success: false,
          message: 'Brightness control only available for bulbs'
        });
      }
      updateFields.brightness = brightness;
      updateFields.status = 'online';
      break;
    case 'color_temp':
      if (device.device_type !== 'bulb') {
        return res.status(400).json({
          success: false,
          message: 'Color temperature control only available for bulbs'
        });
      }
      updateFields.color_temp = color_temp;
      updateFields.status = 'online';
      break;
    default:
      return res.status(400).json({
        success: false,
        message: 'Invalid action. Use: on, off, toggle, brightness, color_temp'
      });
  }

  // Update device
  const result = await db.query(
    `UPDATE smart_devices
     SET current_state = COALESCE($1, current_state),
         status = COALESCE($2, status),
         brightness = COALESCE($3, brightness),
         color_temp = COALESCE($4, color_temp),
         last_seen = CURRENT_TIMESTAMP
     WHERE id = $5
     RETURNING *`,
    [updateFields.current_state, updateFields.status, updateFields.brightness, updateFields.color_temp, id]
  );

  res.json({
    success: true,
    message: `Device ${action} command executed`,
    data: result.rows[0]
  });
});

/**
 * @route   GET /api/devices/:id/status
 * @desc    Get device status
 * @access  Private
 */
const getDeviceStatus = asyncHandler(async (req, res) => {
  const { id } = req.params;

  const result = await db.query(
    `SELECT d.*,
            t.table_number, t.id as table_id
     FROM smart_devices d
     LEFT JOIN restaurant_tables t ON d.id = t.smart_device_id
     WHERE d.id = $1`,
    [id]
  );

  if (result.rows.length === 0) {
    return res.status(404).json({
      success: false,
      message: 'Device not found'
    });
  }

  const device = result.rows[0];

  res.json({
    success: true,
    data: {
      device_id: device.id,
      device_name: device.device_name,
      device_type: device.device_type,
      device_model: device.device_model,
      status: device.status,
      is_on: device.current_state,
      brightness: device.brightness,
      color_temp: device.color_temp,
      energy_monitoring: device.energy_monitoring,
      table_number: device.table_number,
      last_seen: device.last_seen
    }
  });
});

/**
 * @route   GET /api/devices/:id/energy
 * @desc    Get device energy usage (for P110/P115)
 * @access  Private
 */
const getDeviceEnergy = asyncHandler(async (req, res) => {
  const { id } = req.params;

  const result = await db.query(
    'SELECT * FROM smart_devices WHERE id = $1',
    [id]
  );

  if (result.rows.length === 0) {
    return res.status(404).json({
      success: false,
      message: 'Device not found'
    });
  }

  const device = result.rows[0];

  if (!device.energy_monitoring) {
    return res.status(400).json({
      success: false,
      message: 'Energy monitoring not available for this device'
    });
  }

  // In a real implementation, this would fetch actual energy data from the Tapo device
  // For now, return mock data structure
  res.json({
    success: true,
    data: {
      device_id: device.id,
      device_name: device.device_name,
      energy_monitoring: true,
      energy_data: {
        current_power: 0, // Watts
        today_energy: 0, // Wh
        month_energy: 0, // Wh
        runtime_today: 0 // minutes
      },
      message: 'Note: This is a placeholder. Implement actual Tapo API integration for real energy data.'
    }
  });
});

module.exports = {
  getDevices,
  getDevice,
  createDevice,
  updateDevice,
  deleteDevice,
  controlDevice,
  getDeviceStatus,
  getDeviceEnergy
};

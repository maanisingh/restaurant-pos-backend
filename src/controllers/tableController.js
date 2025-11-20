const db = require('../config/database');
const { asyncHandler } = require('../middleware/errorHandler');

/**
 * @route   GET /api/tables
 * @desc    Get all tables
 * @access  Private
 */
const getTables = asyncHandler(async (req, res) => {
  const { status, location } = req.query;

  let query = `
    SELECT t.*,
           d.device_name, d.device_type, d.status as device_status, d.current_state as device_state
    FROM restaurant_tables t
    LEFT JOIN smart_devices d ON t.smart_device_id = d.id
    WHERE 1=1
  `;
  const params = [];
  let paramCount = 1;

  if (status) {
    query += ` AND t.status = $${paramCount}`;
    params.push(status);
    paramCount++;
  }

  if (location) {
    query += ` AND t.location ILIKE $${paramCount}`;
    params.push(`%${location}%`);
    paramCount++;
  }

  query += ' ORDER BY t.table_number';

  const result = await db.query(query, params);

  res.json({
    success: true,
    data: result.rows,
    count: result.rows.length
  });
});

/**
 * @route   GET /api/tables/:id
 * @desc    Get single table
 * @access  Private
 */
const getTable = asyncHandler(async (req, res) => {
  const { id } = req.params;

  const result = await db.query(
    `SELECT t.*,
            d.device_name, d.device_type, d.status as device_status, d.current_state as device_state
     FROM restaurant_tables t
     LEFT JOIN smart_devices d ON t.smart_device_id = d.id
     WHERE t.id = $1`,
    [id]
  );

  if (result.rows.length === 0) {
    return res.status(404).json({
      success: false,
      message: 'Table not found'
    });
  }

  res.json({
    success: true,
    data: result.rows[0]
  });
});

/**
 * @route   POST /api/tables
 * @desc    Create new table
 * @access  Private (Admin only)
 */
const createTable = asyncHandler(async (req, res) => {
  const { table_number, capacity, location, description, smart_device_id } = req.body;

  const result = await db.query(
    `INSERT INTO restaurant_tables (table_number, capacity, location, description, smart_device_id)
     VALUES ($1, $2, $3, $4, $5)
     RETURNING *`,
    [table_number, capacity, location, description, smart_device_id || null]
  );

  res.status(201).json({
    success: true,
    message: 'Table created successfully',
    data: result.rows[0]
  });
});

/**
 * @route   PUT /api/tables/:id
 * @desc    Update table
 * @access  Private (Admin only)
 */
const updateTable = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { table_number, capacity, status, location, description, smart_device_id } = req.body;

  // Check if table exists
  const checkResult = await db.query('SELECT id FROM restaurant_tables WHERE id = $1', [id]);

  if (checkResult.rows.length === 0) {
    return res.status(404).json({
      success: false,
      message: 'Table not found'
    });
  }

  const result = await db.query(
    `UPDATE restaurant_tables
     SET table_number = COALESCE($1, table_number),
         capacity = COALESCE($2, capacity),
         status = COALESCE($3, status),
         location = COALESCE($4, location),
         description = COALESCE($5, description),
         smart_device_id = COALESCE($6, smart_device_id)
     WHERE id = $7
     RETURNING *`,
    [table_number, capacity, status, location, description, smart_device_id, id]
  );

  res.json({
    success: true,
    message: 'Table updated successfully',
    data: result.rows[0]
  });
});

/**
 * @route   DELETE /api/tables/:id
 * @desc    Delete table
 * @access  Private (Admin only)
 */
const deleteTable = asyncHandler(async (req, res) => {
  const { id } = req.params;

  // Check if table has active sessions
  const sessionCheck = await db.query(
    'SELECT id FROM sessions WHERE table_id = $1 AND status = $2',
    [id, 'active']
  );

  if (sessionCheck.rows.length > 0) {
    return res.status(400).json({
      success: false,
      message: 'Cannot delete table with active sessions'
    });
  }

  const result = await db.query(
    'DELETE FROM restaurant_tables WHERE id = $1 RETURNING *',
    [id]
  );

  if (result.rows.length === 0) {
    return res.status(404).json({
      success: false,
      message: 'Table not found'
    });
  }

  res.json({
    success: true,
    message: 'Table deleted successfully',
    data: result.rows[0]
  });
});

/**
 * @route   GET /api/tables/:id/status
 * @desc    Get table status with current session info
 * @access  Private
 */
const getTableStatus = asyncHandler(async (req, res) => {
  const { id } = req.params;

  const result = await db.query(
    `SELECT t.*,
            d.device_name, d.current_state as device_on,
            s.id as session_id, s.start_time, s.hourly_rate, s.status as session_status,
            u.username, u.full_name
     FROM restaurant_tables t
     LEFT JOIN smart_devices d ON t.smart_device_id = d.id
     LEFT JOIN sessions s ON t.id = s.table_id AND s.status = 'active'
     LEFT JOIN users u ON s.user_id = u.id
     WHERE t.id = $1`,
    [id]
  );

  if (result.rows.length === 0) {
    return res.status(404).json({
      success: false,
      message: 'Table not found'
    });
  }

  const tableData = result.rows[0];

  // Calculate current amount if session is active
  let currentAmount = null;
  let duration = null;

  if (tableData.session_id && tableData.start_time) {
    const now = new Date();
    const startTime = new Date(tableData.start_time);
    duration = Math.floor((now - startTime) / (1000 * 60)); // minutes
    currentAmount = (duration / 60) * parseFloat(tableData.hourly_rate);
  }

  res.json({
    success: true,
    data: {
      table: {
        id: tableData.id,
        table_number: tableData.table_number,
        capacity: tableData.capacity,
        status: tableData.status,
        location: tableData.location,
        description: tableData.description
      },
      device: tableData.device_name ? {
        name: tableData.device_name,
        is_on: tableData.device_on
      } : null,
      currentSession: tableData.session_id ? {
        id: tableData.session_id,
        start_time: tableData.start_time,
        duration,
        hourly_rate: parseFloat(tableData.hourly_rate),
        current_amount: currentAmount,
        user: {
          username: tableData.username,
          full_name: tableData.full_name
        }
      } : null
    }
  });
});

/**
 * @route   PUT /api/tables/:id/assign-device
 * @desc    Assign smart device to table
 * @access  Private (Admin only)
 */
const assignDevice = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { device_id } = req.body;

  // Verify device exists
  if (device_id) {
    const deviceCheck = await db.query('SELECT id FROM smart_devices WHERE id = $1', [device_id]);
    if (deviceCheck.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Device not found'
      });
    }
  }

  const result = await db.query(
    'UPDATE restaurant_tables SET smart_device_id = $1 WHERE id = $2 RETURNING *',
    [device_id || null, id]
  );

  if (result.rows.length === 0) {
    return res.status(404).json({
      success: false,
      message: 'Table not found'
    });
  }

  res.json({
    success: true,
    message: device_id ? 'Device assigned successfully' : 'Device unassigned successfully',
    data: result.rows[0]
  });
});

module.exports = {
  getTables,
  getTable,
  createTable,
  updateTable,
  deleteTable,
  getTableStatus,
  assignDevice
};

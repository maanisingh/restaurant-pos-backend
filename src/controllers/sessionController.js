const db = require('../config/database');
const config = require('../config/config');
const { asyncHandler } = require('../middleware/errorHandler');

/**
 * @route   GET /api/sessions
 * @desc    Get all sessions with filters
 * @access  Private
 */
const getSessions = asyncHandler(async (req, res) => {
  const { status, table_id, user_id, from_date, to_date, page = 1, limit = 20 } = req.query;

  let query = `
    SELECT s.*,
           t.table_number, t.location,
           u.username, u.full_name,
           p.payment_method, p.payment_status
    FROM sessions s
    LEFT JOIN restaurant_tables t ON s.table_id = t.id
    LEFT JOIN users u ON s.user_id = u.id
    LEFT JOIN payments p ON s.id = p.session_id
    WHERE 1=1
  `;
  const params = [];
  let paramCount = 1;

  if (status) {
    query += ` AND s.status = $${paramCount}`;
    params.push(status);
    paramCount++;
  }

  if (table_id) {
    query += ` AND s.table_id = $${paramCount}`;
    params.push(table_id);
    paramCount++;
  }

  if (user_id) {
    query += ` AND s.user_id = $${paramCount}`;
    params.push(user_id);
    paramCount++;
  }

  if (from_date) {
    query += ` AND s.start_time >= $${paramCount}`;
    params.push(from_date);
    paramCount++;
  }

  if (to_date) {
    query += ` AND s.start_time <= $${paramCount}`;
    params.push(to_date);
    paramCount++;
  }

  query += ' ORDER BY s.start_time DESC';

  // Add pagination
  const offset = (page - 1) * limit;
  query += ` LIMIT $${paramCount} OFFSET $${paramCount + 1}`;
  params.push(limit, offset);

  const result = await db.query(query, params);

  // Get total count
  let countQuery = `SELECT COUNT(*) FROM sessions s WHERE 1=1`;
  const countParams = params.slice(0, -2); // Remove limit and offset

  if (status) countQuery += ` AND s.status = $1`;
  if (table_id) countQuery += ` AND s.table_id = $${status ? 2 : 1}`;
  if (user_id) countQuery += ` AND s.user_id = $${[status, table_id].filter(Boolean).length + 1}`;

  const countResult = await db.query(countQuery, countParams);
  const total = parseInt(countResult.rows[0].count);

  res.json({
    success: true,
    data: result.rows,
    pagination: {
      page: parseInt(page),
      limit: parseInt(limit),
      total,
      pages: Math.ceil(total / limit)
    }
  });
});

/**
 * @route   GET /api/sessions/active
 * @desc    Get all active sessions
 * @access  Private
 */
const getActiveSessions = asyncHandler(async (req, res) => {
  const result = await db.query(
    `SELECT s.*,
            t.table_number, t.location,
            u.username, u.full_name,
            d.device_name, d.current_state as device_on
     FROM sessions s
     LEFT JOIN restaurant_tables t ON s.table_id = t.id
     LEFT JOIN users u ON s.user_id = u.id
     LEFT JOIN smart_devices d ON t.smart_device_id = d.id
     WHERE s.status = 'active'
     ORDER BY s.start_time DESC`
  );

  // Calculate current amounts
  const now = new Date();
  const sessions = result.rows.map(session => {
    const startTime = new Date(session.start_time);
    const duration = Math.floor((now - startTime) / (1000 * 60)); // minutes
    const currentAmount = (duration / 60) * parseFloat(session.hourly_rate);

    return {
      ...session,
      duration,
      current_amount: currentAmount
    };
  });

  res.json({
    success: true,
    data: sessions,
    count: sessions.length
  });
});

/**
 * @route   GET /api/sessions/:id
 * @desc    Get single session
 * @access  Private
 */
const getSession = asyncHandler(async (req, res) => {
  const { id } = req.params;

  const result = await db.query(
    `SELECT s.*,
            t.table_number, t.location, t.capacity,
            u.username, u.full_name, u.email,
            p.id as payment_id, p.amount as payment_amount, p.payment_method, p.payment_status, p.receipt_number
     FROM sessions s
     LEFT JOIN restaurant_tables t ON s.table_id = t.id
     LEFT JOIN users u ON s.user_id = u.id
     LEFT JOIN payments p ON s.id = p.session_id
     WHERE s.id = $1`,
    [id]
  );

  if (result.rows.length === 0) {
    return res.status(404).json({
      success: false,
      message: 'Session not found'
    });
  }

  const session = result.rows[0];

  // Calculate current amount if active
  if (session.status === 'active') {
    const now = new Date();
    const startTime = new Date(session.start_time);
    session.duration = Math.floor((now - startTime) / (1000 * 60));
    session.current_amount = (session.duration / 60) * parseFloat(session.hourly_rate);
  }

  res.json({
    success: true,
    data: session
  });
});

/**
 * @route   GET /api/sessions/table/:tableId
 * @desc    Get sessions for specific table
 * @access  Private
 */
const getTableSessions = asyncHandler(async (req, res) => {
  const { tableId } = req.params;
  const { limit = 10 } = req.query;

  const result = await db.query(
    `SELECT s.*,
            u.username, u.full_name,
            p.payment_method, p.payment_status
     FROM sessions s
     LEFT JOIN users u ON s.user_id = u.id
     LEFT JOIN payments p ON s.id = p.session_id
     WHERE s.table_id = $1
     ORDER BY s.start_time DESC
     LIMIT $2`,
    [tableId, limit]
  );

  res.json({
    success: true,
    data: result.rows,
    count: result.rows.length
  });
});

/**
 * @route   POST /api/sessions
 * @desc    Start new session
 * @access  Private
 */
const createSession = asyncHandler(async (req, res) => {
  const { table_id, hourly_rate, notes } = req.body;
  const user_id = req.user.id;

  // Check if table exists and is available
  const tableCheck = await db.query(
    'SELECT id, status FROM restaurant_tables WHERE id = $1',
    [table_id]
  );

  if (tableCheck.rows.length === 0) {
    return res.status(404).json({
      success: false,
      message: 'Table not found'
    });
  }

  if (tableCheck.rows[0].status === 'maintenance') {
    return res.status(400).json({
      success: false,
      message: 'Table is under maintenance'
    });
  }

  // Check if table has active session
  const activeSessionCheck = await db.query(
    'SELECT id FROM sessions WHERE table_id = $1 AND status = $2',
    [table_id, 'active']
  );

  if (activeSessionCheck.rows.length > 0) {
    return res.status(400).json({
      success: false,
      message: 'Table already has an active session'
    });
  }

  // Start transaction
  const client = await db.getClient();

  try {
    await client.query('BEGIN');

    // Create session
    const sessionResult = await client.query(
      `INSERT INTO sessions (table_id, user_id, start_time, hourly_rate, notes, status)
       VALUES ($1, $2, CURRENT_TIMESTAMP, $3, $4, 'active')
       RETURNING *`,
      [table_id, user_id, hourly_rate || config.app.hourlyRate, notes]
    );

    // Update table status
    await client.query(
      'UPDATE restaurant_tables SET status = $1 WHERE id = $2',
      ['occupied', table_id]
    );

    await client.query('COMMIT');

    res.status(201).json({
      success: true,
      message: 'Session started successfully',
      data: sessionResult.rows[0]
    });
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
});

/**
 * @route   PUT /api/sessions/:id/end
 * @desc    End session
 * @access  Private
 */
const endSession = asyncHandler(async (req, res) => {
  const { id } = req.params;

  // Get session
  const sessionResult = await db.query(
    'SELECT * FROM sessions WHERE id = $1',
    [id]
  );

  if (sessionResult.rows.length === 0) {
    return res.status(404).json({
      success: false,
      message: 'Session not found'
    });
  }

  const session = sessionResult.rows[0];

  if (session.status !== 'active') {
    return res.status(400).json({
      success: false,
      message: 'Session is not active'
    });
  }

  // Calculate duration and amount
  const now = new Date();
  const startTime = new Date(session.start_time);
  const duration = Math.floor((now - startTime) / (1000 * 60)); // minutes
  const amount = (duration / 60) * parseFloat(session.hourly_rate);

  // Start transaction
  const client = await db.getClient();

  try {
    await client.query('BEGIN');

    // Update session
    const updateResult = await client.query(
      `UPDATE sessions
       SET end_time = CURRENT_TIMESTAMP,
           duration = $1,
           amount_charged = $2,
           status = 'ended'
       WHERE id = $3
       RETURNING *`,
      [duration, amount, id]
    );

    // Update table status to available
    await client.query(
      'UPDATE restaurant_tables SET status = $1 WHERE id = $2',
      ['available', session.table_id]
    );

    await client.query('COMMIT');

    res.json({
      success: true,
      message: 'Session ended successfully',
      data: updateResult.rows[0]
    });
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
});

/**
 * @route   DELETE /api/sessions/:id
 * @desc    Cancel session
 * @access  Private (Admin only)
 */
const cancelSession = asyncHandler(async (req, res) => {
  const { id } = req.params;

  const result = await db.query(
    `UPDATE sessions SET status = 'cancelled' WHERE id = $1 RETURNING *`,
    [id]
  );

  if (result.rows.length === 0) {
    return res.status(404).json({
      success: false,
      message: 'Session not found'
    });
  }

  res.json({
    success: true,
    message: 'Session cancelled successfully',
    data: result.rows[0]
  });
});

module.exports = {
  getSessions,
  getActiveSessions,
  getSession,
  getTableSessions,
  createSession,
  endSession,
  cancelSession
};

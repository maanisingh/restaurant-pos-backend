const db = require('../config/database');
const { asyncHandler } = require('../middleware/errorHandler');

/**
 * @route   GET /api/admin/stats
 * @desc    Get dashboard statistics
 * @access  Private (Admin only)
 */
const getStats = asyncHandler(async (req, res) => {
  // Get active sessions count
  const activeSessionsResult = await db.query(
    'SELECT COUNT(*) FROM sessions WHERE status = $1',
    ['active']
  );

  // Get total revenue today
  const todayRevenueResult = await db.query(
    `SELECT COALESCE(SUM(amount), 0) as revenue
     FROM payments
     WHERE payment_status = 'completed'
     AND DATE(payment_date) = CURRENT_DATE`
  );

  // Get total revenue this month
  const monthRevenueResult = await db.query(
    `SELECT COALESCE(SUM(amount), 0) as revenue
     FROM payments
     WHERE payment_status = 'completed'
     AND EXTRACT(MONTH FROM payment_date) = EXTRACT(MONTH FROM CURRENT_DATE)
     AND EXTRACT(YEAR FROM payment_date) = EXTRACT(YEAR FROM CURRENT_DATE)`
  );

  // Get total sessions today
  const todaySessionsResult = await db.query(
    `SELECT COUNT(*) FROM sessions
     WHERE DATE(start_time) = CURRENT_DATE`
  );

  // Get total tables
  const tablesResult = await db.query(
    'SELECT COUNT(*) as total, status FROM restaurant_tables GROUP BY status'
  );

  const tableStats = {
    total: 0,
    available: 0,
    occupied: 0,
    reserved: 0,
    maintenance: 0
  };

  tablesResult.rows.forEach(row => {
    tableStats.total += parseInt(row.count);
    tableStats[row.status] = parseInt(row.count);
  });

  // Get online devices count
  const devicesResult = await db.query(
    'SELECT COUNT(*) FROM smart_devices WHERE status = $1',
    ['online']
  );

  // Get recent payments (last 5)
  const recentPaymentsResult = await db.query(
    `SELECT p.*, t.table_number, u.full_name
     FROM payments p
     LEFT JOIN sessions s ON p.session_id = s.id
     LEFT JOIN restaurant_tables t ON s.table_id = t.id
     LEFT JOIN users u ON s.user_id = u.id
     ORDER BY p.payment_date DESC
     LIMIT 5`
  );

  res.json({
    success: true,
    data: {
      activeSessions: parseInt(activeSessionsResult.rows[0].count),
      todayRevenue: parseFloat(todayRevenueResult.rows[0].revenue),
      monthRevenue: parseFloat(monthRevenueResult.rows[0].revenue),
      todaySessions: parseInt(todaySessionsResult.rows[0].count),
      tables: tableStats,
      onlineDevices: parseInt(devicesResult.rows[0].count),
      recentPayments: recentPaymentsResult.rows
    }
  });
});

/**
 * @route   GET /api/admin/revenue
 * @desc    Get revenue reports
 * @access  Private (Admin only)
 */
const getRevenue = asyncHandler(async (req, res) => {
  const { period = 'week', from_date, to_date } = req.query;

  let query;
  let params = [];

  if (from_date && to_date) {
    // Custom date range
    query = `
      SELECT
        DATE(payment_date) as date,
        COUNT(*) as transaction_count,
        SUM(amount) as total_revenue,
        AVG(amount) as avg_transaction
      FROM payments
      WHERE payment_status = 'completed'
      AND payment_date >= $1
      AND payment_date <= $2
      GROUP BY DATE(payment_date)
      ORDER BY date DESC
    `;
    params = [from_date, to_date];
  } else {
    // Predefined periods
    switch (period) {
      case 'today':
        query = `
          SELECT
            EXTRACT(HOUR FROM payment_date) as hour,
            COUNT(*) as transaction_count,
            SUM(amount) as total_revenue
          FROM payments
          WHERE payment_status = 'completed'
          AND DATE(payment_date) = CURRENT_DATE
          GROUP BY EXTRACT(HOUR FROM payment_date)
          ORDER BY hour
        `;
        break;

      case 'week':
        query = `
          SELECT
            DATE(payment_date) as date,
            COUNT(*) as transaction_count,
            SUM(amount) as total_revenue
          FROM payments
          WHERE payment_status = 'completed'
          AND payment_date >= CURRENT_DATE - INTERVAL '7 days'
          GROUP BY DATE(payment_date)
          ORDER BY date DESC
        `;
        break;

      case 'month':
        query = `
          SELECT
            DATE(payment_date) as date,
            COUNT(*) as transaction_count,
            SUM(amount) as total_revenue
          FROM payments
          WHERE payment_status = 'completed'
          AND EXTRACT(MONTH FROM payment_date) = EXTRACT(MONTH FROM CURRENT_DATE)
          AND EXTRACT(YEAR FROM payment_date) = EXTRACT(YEAR FROM CURRENT_DATE)
          GROUP BY DATE(payment_date)
          ORDER BY date DESC
        `;
        break;

      case 'year':
        query = `
          SELECT
            EXTRACT(MONTH FROM payment_date) as month,
            COUNT(*) as transaction_count,
            SUM(amount) as total_revenue
          FROM payments
          WHERE payment_status = 'completed'
          AND EXTRACT(YEAR FROM payment_date) = EXTRACT(YEAR FROM CURRENT_DATE)
          GROUP BY EXTRACT(MONTH FROM payment_date)
          ORDER BY month
        `;
        break;

      default:
        return res.status(400).json({
          success: false,
          message: 'Invalid period. Use: today, week, month, year'
        });
    }
  }

  const result = await db.query(query, params);

  // Calculate totals
  let totalRevenue = 0;
  let totalTransactions = 0;

  result.rows.forEach(row => {
    totalRevenue += parseFloat(row.total_revenue || 0);
    totalTransactions += parseInt(row.transaction_count || 0);
  });

  res.json({
    success: true,
    data: {
      period,
      from_date: from_date || null,
      to_date: to_date || null,
      summary: {
        total_revenue: totalRevenue,
        total_transactions: totalTransactions,
        avg_transaction: totalTransactions > 0 ? totalRevenue / totalTransactions : 0
      },
      breakdown: result.rows
    }
  });
});

/**
 * @route   GET /api/admin/usage
 * @desc    Get usage analytics
 * @access  Private (Admin only)
 */
const getUsage = asyncHandler(async (req, res) => {
  const { period = 'week' } = req.query;

  let dateFilter;
  switch (period) {
    case 'today':
      dateFilter = "DATE(start_time) = CURRENT_DATE";
      break;
    case 'week':
      dateFilter = "start_time >= CURRENT_DATE - INTERVAL '7 days'";
      break;
    case 'month':
      dateFilter = "EXTRACT(MONTH FROM start_time) = EXTRACT(MONTH FROM CURRENT_DATE) AND EXTRACT(YEAR FROM start_time) = EXTRACT(YEAR FROM CURRENT_DATE)";
      break;
    default:
      dateFilter = "start_time >= CURRENT_DATE - INTERVAL '7 days'";
  }

  // Table usage statistics
  const tableUsageResult = await db.query(`
    SELECT
      t.table_number,
      t.capacity,
      t.location,
      COUNT(s.id) as session_count,
      COALESCE(SUM(s.duration), 0) as total_minutes,
      COALESCE(SUM(s.amount_charged), 0) as total_revenue
    FROM restaurant_tables t
    LEFT JOIN sessions s ON t.id = s.table_id AND ${dateFilter}
    GROUP BY t.id, t.table_number, t.capacity, t.location
    ORDER BY session_count DESC
  `);

  // Peak hours analysis
  const peakHoursResult = await db.query(`
    SELECT
      EXTRACT(HOUR FROM start_time) as hour,
      COUNT(*) as session_count
    FROM sessions
    WHERE ${dateFilter}
    GROUP BY EXTRACT(HOUR FROM start_time)
    ORDER BY hour
  `);

  // Average session duration
  const avgDurationResult = await db.query(`
    SELECT
      AVG(duration) as avg_duration,
      MIN(duration) as min_duration,
      MAX(duration) as max_duration
    FROM sessions
    WHERE ${dateFilter} AND duration IS NOT NULL
  `);

  // Payment method distribution
  const paymentMethodResult = await db.query(`
    SELECT
      payment_method,
      COUNT(*) as count,
      SUM(amount) as total_amount
    FROM payments p
    LEFT JOIN sessions s ON p.session_id = s.id
    WHERE ${dateFilter.replace('start_time', 's.start_time')} AND p.payment_status = 'completed'
    GROUP BY payment_method
    ORDER BY count DESC
  `);

  res.json({
    success: true,
    data: {
      period,
      tableUsage: tableUsageResult.rows,
      peakHours: peakHoursResult.rows,
      sessionDuration: avgDurationResult.rows[0] || {
        avg_duration: 0,
        min_duration: 0,
        max_duration: 0
      },
      paymentMethods: paymentMethodResult.rows
    }
  });
});

/**
 * @route   GET /api/admin/users
 * @desc    Get all users (admin management)
 * @access  Private (Admin only)
 */
const getUsers = asyncHandler(async (req, res) => {
  const result = await db.query(
    `SELECT id, username, email, role, full_name, is_active, last_login, created_at
     FROM users
     ORDER BY created_at DESC`
  );

  res.json({
    success: true,
    data: result.rows,
    count: result.rows.length
  });
});

/**
 * @route   PUT /api/admin/users/:id
 * @desc    Update user (admin management)
 * @access  Private (Admin only)
 */
const updateUser = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { role, is_active, full_name } = req.body;

  const result = await db.query(
    `UPDATE users
     SET role = COALESCE($1, role),
         is_active = COALESCE($2, is_active),
         full_name = COALESCE($3, full_name)
     WHERE id = $4
     RETURNING id, username, email, role, full_name, is_active`,
    [role, is_active, full_name, id]
  );

  if (result.rows.length === 0) {
    return res.status(404).json({
      success: false,
      message: 'User not found'
    });
  }

  res.json({
    success: true,
    message: 'User updated successfully',
    data: result.rows[0]
  });
});

module.exports = {
  getStats,
  getRevenue,
  getUsage,
  getUsers,
  updateUser
};

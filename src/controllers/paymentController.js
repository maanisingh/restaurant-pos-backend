const db = require('../config/database');
const { asyncHandler } = require('../middleware/errorHandler');
const { generateReceiptNumber, formatReceipt, generateTextReceipt, generateHTMLReceipt } = require('../utils/receiptGenerator');

/**
 * @route   GET /api/payments
 * @desc    Get all payments with filters
 * @access  Private
 */
const getPayments = asyncHandler(async (req, res) => {
  const { payment_status, payment_method, from_date, to_date, page = 1, limit = 20 } = req.query;

  let query = `
    SELECT p.*,
           s.table_id, s.start_time, s.end_time, s.duration,
           t.table_number,
           u.username, u.full_name
    FROM payments p
    LEFT JOIN sessions s ON p.session_id = s.id
    LEFT JOIN restaurant_tables t ON s.table_id = t.id
    LEFT JOIN users u ON s.user_id = u.id
    WHERE 1=1
  `;
  const params = [];
  let paramCount = 1;

  if (payment_status) {
    query += ` AND p.payment_status = $${paramCount}`;
    params.push(payment_status);
    paramCount++;
  }

  if (payment_method) {
    query += ` AND p.payment_method = $${paramCount}`;
    params.push(payment_method);
    paramCount++;
  }

  if (from_date) {
    query += ` AND p.payment_date >= $${paramCount}`;
    params.push(from_date);
    paramCount++;
  }

  if (to_date) {
    query += ` AND p.payment_date <= $${paramCount}`;
    params.push(to_date);
    paramCount++;
  }

  query += ' ORDER BY p.payment_date DESC';

  // Add pagination
  const offset = (page - 1) * limit;
  query += ` LIMIT $${paramCount} OFFSET $${paramCount + 1}`;
  params.push(limit, offset);

  const result = await db.query(query, params);

  // Get total count
  let countQuery = `SELECT COUNT(*) FROM payments p WHERE 1=1`;
  const countParams = params.slice(0, -2);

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
 * @route   GET /api/payments/:id
 * @desc    Get single payment
 * @access  Private
 */
const getPayment = asyncHandler(async (req, res) => {
  const { id } = req.params;

  const result = await db.query(
    `SELECT p.*,
            s.table_id, s.start_time, s.end_time, s.duration, s.hourly_rate,
            t.table_number, t.location,
            u.username, u.full_name, u.email
     FROM payments p
     LEFT JOIN sessions s ON p.session_id = s.id
     LEFT JOIN restaurant_tables t ON s.table_id = t.id
     LEFT JOIN users u ON s.user_id = u.id
     WHERE p.id = $1`,
    [id]
  );

  if (result.rows.length === 0) {
    return res.status(404).json({
      success: false,
      message: 'Payment not found'
    });
  }

  res.json({
    success: true,
    data: result.rows[0]
  });
});

/**
 * @route   GET /api/payments/session/:sessionId
 * @desc    Get payment for session
 * @access  Private
 */
const getPaymentBySession = asyncHandler(async (req, res) => {
  const { sessionId } = req.params;

  const result = await db.query(
    `SELECT p.*,
            s.table_id, s.start_time, s.end_time, s.duration,
            t.table_number
     FROM payments p
     LEFT JOIN sessions s ON p.session_id = s.id
     LEFT JOIN restaurant_tables t ON s.table_id = t.id
     WHERE p.session_id = $1`,
    [sessionId]
  );

  if (result.rows.length === 0) {
    return res.status(404).json({
      success: false,
      message: 'Payment not found for this session'
    });
  }

  res.json({
    success: true,
    data: result.rows[0]
  });
});

/**
 * @route   POST /api/payments
 * @desc    Process payment
 * @access  Private
 */
const createPayment = asyncHandler(async (req, res) => {
  const { session_id, amount, payment_method, transaction_id, notes } = req.body;

  // Check if session exists
  const sessionResult = await db.query(
    'SELECT * FROM sessions WHERE id = $1',
    [session_id]
  );

  if (sessionResult.rows.length === 0) {
    return res.status(404).json({
      success: false,
      message: 'Session not found'
    });
  }

  const session = sessionResult.rows[0];

  // Check if session already has payment
  const existingPayment = await db.query(
    'SELECT id FROM payments WHERE session_id = $1',
    [session_id]
  );

  if (existingPayment.rows.length > 0) {
    return res.status(400).json({
      success: false,
      message: 'Payment already exists for this session'
    });
  }

  // Generate receipt number
  const receipt_number = generateReceiptNumber();

  // Start transaction
  const client = await db.getClient();

  try {
    await client.query('BEGIN');

    // Create payment
    const paymentResult = await client.query(
      `INSERT INTO payments (session_id, amount, payment_method, transaction_id, receipt_number, payment_status, notes)
       VALUES ($1, $2, $3, $4, $5, 'completed', $6)
       RETURNING *`,
      [session_id, amount, payment_method, transaction_id, receipt_number, notes]
    );

    // Update session status to paid
    await client.query(
      'UPDATE sessions SET status = $1 WHERE id = $2',
      ['paid', session_id]
    );

    // Update table status to available if session is ended
    if (session.status === 'ended' || session.end_time) {
      await client.query(
        'UPDATE restaurant_tables SET status = $1 WHERE id = $2',
        ['available', session.table_id]
      );
    }

    await client.query('COMMIT');

    res.status(201).json({
      success: true,
      message: 'Payment processed successfully',
      data: paymentResult.rows[0]
    });
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
});

/**
 * @route   PUT /api/payments/:id
 * @desc    Update payment status
 * @access  Private (Admin only)
 */
const updatePayment = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { payment_status, notes } = req.body;

  const result = await db.query(
    `UPDATE payments
     SET payment_status = COALESCE($1, payment_status),
         notes = COALESCE($2, notes)
     WHERE id = $3
     RETURNING *`,
    [payment_status, notes, id]
  );

  if (result.rows.length === 0) {
    return res.status(404).json({
      success: false,
      message: 'Payment not found'
    });
  }

  res.json({
    success: true,
    message: 'Payment updated successfully',
    data: result.rows[0]
  });
});

/**
 * @route   POST /api/payments/:id/receipt
 * @desc    Generate receipt
 * @access  Private
 */
const generateReceipt = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { format = 'text' } = req.query; // text or html

  // Get payment with full details
  const result = await db.query(
    `SELECT p.*,
            s.table_id, s.start_time, s.end_time, s.duration, s.hourly_rate,
            t.table_number, t.location,
            u.username, u.full_name
     FROM payments p
     LEFT JOIN sessions s ON p.session_id = s.id
     LEFT JOIN restaurant_tables t ON s.table_id = t.id
     LEFT JOIN users u ON s.user_id = u.id
     WHERE p.id = $1`,
    [id]
  );

  if (result.rows.length === 0) {
    return res.status(404).json({
      success: false,
      message: 'Payment not found'
    });
  }

  const payment = result.rows[0];
  const session = {
    start_time: payment.start_time,
    end_time: payment.end_time,
    duration: payment.duration,
    hourly_rate: payment.hourly_rate
  };
  const table = {
    table_number: payment.table_number
  };

  const receiptData = formatReceipt(session, payment, table);

  let receiptContent;
  let contentType;

  if (format === 'html') {
    receiptContent = generateHTMLReceipt(receiptData);
    contentType = 'text/html';
  } else {
    receiptContent = generateTextReceipt(receiptData);
    contentType = 'text/plain';
  }

  res.json({
    success: true,
    data: {
      receipt_number: receiptData.receiptNumber,
      format,
      content: receiptContent,
      receipt_data: receiptData
    }
  });
});

/**
 * @route   POST /api/payments/refund/:id
 * @desc    Refund payment
 * @access  Private (Admin only)
 */
const refundPayment = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { reason } = req.body;

  const result = await db.query(
    `UPDATE payments
     SET payment_status = 'refunded',
         notes = CONCAT(COALESCE(notes, ''), ' | Refund reason: ', $1)
     WHERE id = $2 AND payment_status = 'completed'
     RETURNING *`,
    [reason || 'No reason provided', id]
  );

  if (result.rows.length === 0) {
    return res.status(404).json({
      success: false,
      message: 'Payment not found or cannot be refunded'
    });
  }

  res.json({
    success: true,
    message: 'Payment refunded successfully',
    data: result.rows[0]
  });
});

module.exports = {
  getPayments,
  getPayment,
  getPaymentBySession,
  createPayment,
  updatePayment,
  generateReceipt,
  refundPayment
};

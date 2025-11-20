const db = require('../config/database');
const { asyncHandler } = require('../middleware/errorHandler');
const { generateTextReceipt, formatReceipt } = require('../utils/receiptGenerator');

/**
 * @route   GET /api/printers
 * @desc    Get all printers
 * @access  Private
 */
const getPrinters = asyncHandler(async (req, res) => {
  const { status, printer_type } = req.query;

  let query = 'SELECT * FROM printer_configs WHERE 1=1';
  const params = [];
  let paramCount = 1;

  if (status) {
    query += ` AND status = $${paramCount}`;
    params.push(status);
    paramCount++;
  }

  if (printer_type) {
    query += ` AND printer_type = $${paramCount}`;
    params.push(printer_type);
    paramCount++;
  }

  query += ' ORDER BY is_default DESC, printer_name';

  const result = await db.query(query, params);

  res.json({
    success: true,
    data: result.rows,
    count: result.rows.length
  });
});

/**
 * @route   GET /api/printers/:id
 * @desc    Get single printer
 * @access  Private
 */
const getPrinter = asyncHandler(async (req, res) => {
  const { id } = req.params;

  const result = await db.query(
    'SELECT * FROM printer_configs WHERE id = $1',
    [id]
  );

  if (result.rows.length === 0) {
    return res.status(404).json({
      success: false,
      message: 'Printer not found'
    });
  }

  res.json({
    success: true,
    data: result.rows[0]
  });
});

/**
 * @route   POST /api/printers
 * @desc    Add printer
 * @access  Private (Admin only)
 */
const createPrinter = asyncHandler(async (req, res) => {
  const {
    printer_name,
    printer_type,
    ip_address,
    port = 9100,
    is_default = false,
    paper_width = 80,
    encoding = 'UTF-8'
  } = req.body;

  // If this printer is set as default, unset other defaults
  if (is_default) {
    await db.query(
      'UPDATE printer_configs SET is_default = false WHERE is_default = true'
    );
  }

  const result = await db.query(
    `INSERT INTO printer_configs (
      printer_name, printer_type, ip_address, port,
      is_default, paper_width, encoding, status
    ) VALUES ($1, $2, $3, $4, $5, $6, $7, 'offline')
    RETURNING *`,
    [printer_name, printer_type, ip_address, port, is_default, paper_width, encoding]
  );

  res.status(201).json({
    success: true,
    message: 'Printer added successfully',
    data: result.rows[0]
  });
});

/**
 * @route   PUT /api/printers/:id
 * @desc    Update printer
 * @access  Private (Admin only)
 */
const updatePrinter = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const {
    printer_name,
    printer_type,
    ip_address,
    port,
    status,
    is_default,
    paper_width,
    encoding
  } = req.body;

  // If this printer is set as default, unset other defaults
  if (is_default === true) {
    await db.query(
      'UPDATE printer_configs SET is_default = false WHERE is_default = true AND id != $1',
      [id]
    );
  }

  const result = await db.query(
    `UPDATE printer_configs
     SET printer_name = COALESCE($1, printer_name),
         printer_type = COALESCE($2, printer_type),
         ip_address = COALESCE($3, ip_address),
         port = COALESCE($4, port),
         status = COALESCE($5, status),
         is_default = COALESCE($6, is_default),
         paper_width = COALESCE($7, paper_width),
         encoding = COALESCE($8, encoding)
     WHERE id = $9
     RETURNING *`,
    [printer_name, printer_type, ip_address, port, status, is_default, paper_width, encoding, id]
  );

  if (result.rows.length === 0) {
    return res.status(404).json({
      success: false,
      message: 'Printer not found'
    });
  }

  res.json({
    success: true,
    message: 'Printer updated successfully',
    data: result.rows[0]
  });
});

/**
 * @route   DELETE /api/printers/:id
 * @desc    Remove printer
 * @access  Private (Admin only)
 */
const deletePrinter = asyncHandler(async (req, res) => {
  const { id } = req.params;

  const result = await db.query(
    'DELETE FROM printer_configs WHERE id = $1 RETURNING *',
    [id]
  );

  if (result.rows.length === 0) {
    return res.status(404).json({
      success: false,
      message: 'Printer not found'
    });
  }

  res.json({
    success: true,
    message: 'Printer removed successfully',
    data: result.rows[0]
  });
});

/**
 * @route   POST /api/printers/test
 * @desc    Test print
 * @access  Private
 */
const testPrint = asyncHandler(async (req, res) => {
  const { printer_id } = req.body;

  // Get printer
  let printer;
  if (printer_id) {
    const result = await db.query(
      'SELECT * FROM printer_configs WHERE id = $1',
      [printer_id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Printer not found'
      });
    }
    printer = result.rows[0];
  } else {
    // Use default printer
    const result = await db.query(
      'SELECT * FROM printer_configs WHERE is_default = true'
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'No default printer configured'
      });
    }
    printer = result.rows[0];
  }

  // Generate test receipt
  const testReceipt = `
================================
      PRINTER TEST
================================

Printer: ${printer.printer_name}
Type: ${printer.printer_type}
IP: ${printer.ip_address}:${printer.port}

Date: ${new Date().toLocaleString()}

================================
    TEST SUCCESSFUL
================================
`;

  // In a real implementation, this would send to actual printer
  // For now, return the test receipt as response
  res.json({
    success: true,
    message: 'Test print command sent',
    data: {
      printer: printer.printer_name,
      content: testReceipt,
      note: 'Note: This is a placeholder. Implement actual printer integration for real printing.'
    }
  });
});

/**
 * @route   POST /api/printers/print-receipt
 * @desc    Print receipt
 * @access  Private
 */
const printReceipt = asyncHandler(async (req, res) => {
  const { payment_id, printer_id } = req.body;

  // Get payment with full details
  const paymentResult = await db.query(
    `SELECT p.*,
            s.table_id, s.start_time, s.end_time, s.duration, s.hourly_rate,
            t.table_number, t.location,
            u.username, u.full_name
     FROM payments p
     LEFT JOIN sessions s ON p.session_id = s.id
     LEFT JOIN restaurant_tables t ON s.table_id = t.id
     LEFT JOIN users u ON s.user_id = u.id
     WHERE p.id = $1`,
    [payment_id]
  );

  if (paymentResult.rows.length === 0) {
    return res.status(404).json({
      success: false,
      message: 'Payment not found'
    });
  }

  const payment = paymentResult.rows[0];

  // Get printer
  let printer;
  if (printer_id) {
    const result = await db.query(
      'SELECT * FROM printer_configs WHERE id = $1',
      [printer_id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Printer not found'
      });
    }
    printer = result.rows[0];
  } else {
    // Use default printer
    const result = await db.query(
      'SELECT * FROM printer_configs WHERE is_default = true'
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'No default printer configured'
      });
    }
    printer = result.rows[0];
  }

  // Format receipt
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
  const receiptContent = generateTextReceipt(receiptData);

  // In a real implementation, this would send to actual printer
  // For now, return the receipt content
  res.json({
    success: true,
    message: 'Receipt sent to printer',
    data: {
      printer: printer.printer_name,
      receipt_number: receiptData.receiptNumber,
      content: receiptContent,
      note: 'Note: This is a placeholder. Implement actual printer integration for real printing.'
    }
  });
});

module.exports = {
  getPrinters,
  getPrinter,
  createPrinter,
  updatePrinter,
  deletePrinter,
  testPrint,
  printReceipt
};

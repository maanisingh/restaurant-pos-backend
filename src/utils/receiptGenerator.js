const config = require('../config/config');

/**
 * Generate unique receipt number
 * @returns {String} Receipt number in format RCP-YYYY-NNNN
 */
const generateReceiptNumber = () => {
  const year = new Date().getFullYear();
  const random = Math.floor(Math.random() * 9999) + 1;
  const paddedRandom = String(random).padStart(4, '0');
  return `RCP-${year}-${paddedRandom}`;
};

/**
 * Format receipt data for printing
 * @param {Object} session - Session data
 * @param {Object} payment - Payment data
 * @param {Object} table - Table data
 * @returns {Object} Formatted receipt data
 */
const formatReceipt = (session, payment, table) => {
  const receiptData = {
    receiptNumber: payment.receipt_number || generateReceiptNumber(),
    date: new Date().toLocaleString('en-IN', { timeZone: config.app.timezone }),
    tableNumber: table.table_number,

    // Session details
    startTime: new Date(session.start_time).toLocaleString('en-IN', { timeZone: config.app.timezone }),
    endTime: session.end_time ? new Date(session.end_time).toLocaleString('en-IN', { timeZone: config.app.timezone }) : 'N/A',
    duration: session.duration || 0,
    hourlyRate: parseFloat(session.hourly_rate || config.app.hourlyRate),

    // Payment details
    amount: parseFloat(payment.amount),
    paymentMethod: payment.payment_method.toUpperCase(),
    paymentStatus: payment.payment_status,
    transactionId: payment.transaction_id || 'N/A',

    // Currency
    currency: config.app.currency
  };

  return receiptData;
};

/**
 * Generate text receipt for thermal printer
 * @param {Object} receiptData - Formatted receipt data
 * @returns {String} Text receipt
 */
const generateTextReceipt = (receiptData) => {
  const line = '================================';
  const halfLine = '----------------';

  return `
${line}
      RESTAURANT POS
      Tax Invoice
${line}

Receipt #: ${receiptData.receiptNumber}
Date: ${receiptData.date}
Table: ${receiptData.tableNumber}

${halfLine}
Session Details
${halfLine}
Start Time: ${receiptData.startTime}
End Time: ${receiptData.endTime}
Duration: ${receiptData.duration} minutes

Hourly Rate: ${receiptData.currency} ${receiptData.hourlyRate.toFixed(2)}

${halfLine}
Payment Details
${halfLine}
Amount: ${receiptData.currency} ${receiptData.amount.toFixed(2)}
Method: ${receiptData.paymentMethod}
Status: ${receiptData.paymentStatus.toUpperCase()}
Transaction ID: ${receiptData.transactionId}

${line}
    THANK YOU FOR VISITING!
${line}

`;
};

/**
 * Generate HTML receipt for web/email
 * @param {Object} receiptData - Formatted receipt data
 * @returns {String} HTML receipt
 */
const generateHTMLReceipt = (receiptData) => {
  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <title>Receipt - ${receiptData.receiptNumber}</title>
  <style>
    body { font-family: Arial, sans-serif; max-width: 400px; margin: 0 auto; padding: 20px; }
    h1 { text-align: center; color: #333; }
    .header { text-align: center; border-bottom: 2px solid #333; padding-bottom: 10px; margin-bottom: 20px; }
    .section { margin-bottom: 20px; }
    .section-title { font-weight: bold; border-bottom: 1px solid #ccc; padding-bottom: 5px; margin-bottom: 10px; }
    .row { display: flex; justify-content: space-between; padding: 5px 0; }
    .total { font-size: 18px; font-weight: bold; border-top: 2px solid #333; padding-top: 10px; margin-top: 10px; }
    .footer { text-align: center; margin-top: 30px; font-style: italic; color: #666; }
  </style>
</head>
<body>
  <div class="header">
    <h1>RESTAURANT POS</h1>
    <p>Tax Invoice</p>
  </div>

  <div class="section">
    <div class="row"><span>Receipt #:</span><span>${receiptData.receiptNumber}</span></div>
    <div class="row"><span>Date:</span><span>${receiptData.date}</span></div>
    <div class="row"><span>Table:</span><span>${receiptData.tableNumber}</span></div>
  </div>

  <div class="section">
    <div class="section-title">Session Details</div>
    <div class="row"><span>Start Time:</span><span>${receiptData.startTime}</span></div>
    <div class="row"><span>End Time:</span><span>${receiptData.endTime}</span></div>
    <div class="row"><span>Duration:</span><span>${receiptData.duration} minutes</span></div>
    <div class="row"><span>Hourly Rate:</span><span>${receiptData.currency} ${receiptData.hourlyRate.toFixed(2)}</span></div>
  </div>

  <div class="section">
    <div class="section-title">Payment Details</div>
    <div class="row"><span>Method:</span><span>${receiptData.paymentMethod}</span></div>
    <div class="row"><span>Status:</span><span>${receiptData.paymentStatus.toUpperCase()}</span></div>
    <div class="row"><span>Transaction ID:</span><span>${receiptData.transactionId}</span></div>
    <div class="row total"><span>Total Amount:</span><span>${receiptData.currency} ${receiptData.amount.toFixed(2)}</span></div>
  </div>

  <div class="footer">
    <p>Thank you for visiting!</p>
    <p>Please visit us again</p>
  </div>
</body>
</html>
`;
};

module.exports = {
  generateReceiptNumber,
  formatReceipt,
  generateTextReceipt,
  generateHTMLReceipt
};

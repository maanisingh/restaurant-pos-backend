require('dotenv').config();

module.exports = {
  // Server Configuration
  port: process.env.PORT || 6100,
  nodeEnv: process.env.NODE_ENV || 'development',

  // Database Configuration
  database: {
    url: process.env.DATABASE_URL,
    ssl: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : false
  },

  // JWT Configuration
  jwt: {
    secret: process.env.JWT_SECRET || 'default-secret-key-change-in-production',
    expire: process.env.JWT_EXPIRE || '7d'
  },

  // CORS Configuration
  cors: {
    origin: process.env.CORS_ORIGIN
      ? process.env.CORS_ORIGIN.split(',').map(origin => origin.trim())
      : ['http://localhost:5173', 'http://localhost:3000'],
    credentials: true,
    optionsSuccessStatus: 200
  },

  // Rate Limiting
  rateLimit: {
    windowMs: parseInt(process.env.RATE_LIMIT_WINDOW || '15') * 60 * 1000,
    max: parseInt(process.env.RATE_LIMIT_MAX || '100')
  },

  // Application Settings
  app: {
    hourlyRate: parseFloat(process.env.HOURLY_RATE || '50.00'),
    currency: process.env.CURRENCY || 'INR',
    timezone: process.env.TIMEZONE || 'Asia/Kolkata'
  }
};

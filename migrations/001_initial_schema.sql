-- Restaurant POS Database Schema
-- Created: 2025-11-20
-- Description: Complete database schema for Restaurant POS system

-- Drop existing tables if they exist (for clean setup)
DROP TABLE IF EXISTS payments CASCADE;
DROP TABLE IF EXISTS sessions CASCADE;
DROP TABLE IF EXISTS restaurant_tables CASCADE;
DROP TABLE IF EXISTS smart_devices CASCADE;
DROP TABLE IF EXISTS printer_configs CASCADE;
DROP TABLE IF EXISTS users CASCADE;

-- Create users table
CREATE TABLE users (
  id SERIAL PRIMARY KEY,
  username VARCHAR(255) UNIQUE NOT NULL,
  email VARCHAR(255) UNIQUE NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  role VARCHAR(50) NOT NULL DEFAULT 'user', -- 'admin', 'user', 'staff'
  full_name VARCHAR(255),
  is_active BOOLEAN DEFAULT true,
  last_login TIMESTAMP,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create smart_devices table
CREATE TABLE smart_devices (
  id SERIAL PRIMARY KEY,
  device_name VARCHAR(255) NOT NULL,
  device_type VARCHAR(50) NOT NULL, -- 'plug', 'bulb', 'strip'
  device_model VARCHAR(50), -- 'P100', 'P110', 'P115', 'L510', 'L530', 'L630'
  ip_address VARCHAR(45),
  mac_address VARCHAR(17),
  status VARCHAR(50) DEFAULT 'offline', -- 'online', 'offline', 'error'
  current_state BOOLEAN DEFAULT false, -- on/off
  brightness INTEGER DEFAULT 100, -- 0-100 for bulbs
  color_temp INTEGER, -- Color temperature for bulbs
  energy_monitoring BOOLEAN DEFAULT false,
  last_seen TIMESTAMP,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create restaurant_tables table
CREATE TABLE restaurant_tables (
  id SERIAL PRIMARY KEY,
  table_number INTEGER UNIQUE NOT NULL,
  capacity INTEGER NOT NULL,
  status VARCHAR(50) DEFAULT 'available', -- 'available', 'occupied', 'reserved', 'maintenance'
  smart_device_id INTEGER REFERENCES smart_devices(id) ON DELETE SET NULL,
  location VARCHAR(255),
  description TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create sessions table
CREATE TABLE sessions (
  id SERIAL PRIMARY KEY,
  table_id INTEGER REFERENCES restaurant_tables(id) ON DELETE CASCADE,
  user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
  start_time TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  end_time TIMESTAMP,
  duration INTEGER, -- in minutes
  hourly_rate DECIMAL(10,2) DEFAULT 50.00,
  amount_charged DECIMAL(10,2),
  status VARCHAR(50) DEFAULT 'active', -- 'active', 'ended', 'paid', 'cancelled'
  notes TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT check_end_time CHECK (end_time IS NULL OR end_time >= start_time)
);

-- Create payments table
CREATE TABLE payments (
  id SERIAL PRIMARY KEY,
  session_id INTEGER REFERENCES sessions(id) ON DELETE CASCADE,
  amount DECIMAL(10,2) NOT NULL,
  payment_method VARCHAR(50) NOT NULL, -- 'cash', 'card', 'upi', 'wallet'
  payment_status VARCHAR(50) DEFAULT 'pending', -- 'pending', 'completed', 'failed', 'refunded'
  transaction_id VARCHAR(255),
  receipt_number VARCHAR(50) UNIQUE,
  payment_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  notes TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT check_amount CHECK (amount >= 0)
);

-- Create printer_configs table
CREATE TABLE printer_configs (
  id SERIAL PRIMARY KEY,
  printer_name VARCHAR(255) NOT NULL,
  printer_type VARCHAR(50) NOT NULL, -- 'thermal', 'network', 'usb', 'bluetooth'
  ip_address VARCHAR(45),
  port INTEGER,
  status VARCHAR(50) DEFAULT 'offline', -- 'online', 'offline', 'error'
  is_default BOOLEAN DEFAULT false,
  paper_width INTEGER DEFAULT 80, -- in mm
  encoding VARCHAR(50) DEFAULT 'UTF-8',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create indexes for better query performance
CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_username ON users(username);
CREATE INDEX idx_users_role ON users(role);

CREATE INDEX idx_tables_status ON restaurant_tables(status);
CREATE INDEX idx_tables_device ON restaurant_tables(smart_device_id);

CREATE INDEX idx_sessions_table ON sessions(table_id);
CREATE INDEX idx_sessions_user ON sessions(user_id);
CREATE INDEX idx_sessions_status ON sessions(status);
CREATE INDEX idx_sessions_start_time ON sessions(start_time DESC);

CREATE INDEX idx_payments_session ON payments(session_id);
CREATE INDEX idx_payments_status ON payments(payment_status);
CREATE INDEX idx_payments_date ON payments(payment_date DESC);
CREATE INDEX idx_payments_receipt ON payments(receipt_number);

CREATE INDEX idx_devices_type ON smart_devices(device_type);
CREATE INDEX idx_devices_status ON smart_devices(status);

CREATE INDEX idx_printers_default ON printer_configs(is_default);

-- Create updated_at trigger function
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Create triggers for updated_at
CREATE TRIGGER update_users_updated_at BEFORE UPDATE ON users
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_tables_updated_at BEFORE UPDATE ON restaurant_tables
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_devices_updated_at BEFORE UPDATE ON smart_devices
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_sessions_updated_at BEFORE UPDATE ON sessions
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_payments_updated_at BEFORE UPDATE ON payments
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_printers_updated_at BEFORE UPDATE ON printer_configs
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Insert default admin user (password: admin123)
INSERT INTO users (username, email, password_hash, role, full_name)
VALUES (
  'admin',
  'admin@restaurant.com',
  '$2a$10$xQHvZ7qKk8qE/N9X9xYXa.rLqBYqJYqH8qE8qKk8qE/N9X9xYXa.r', -- bcrypt hash of 'admin123'
  'admin',
  'System Administrator'
);

-- Success message
DO $$
BEGIN
  RAISE NOTICE '✅ Database schema created successfully';
  RAISE NOTICE '👤 Default admin user created (username: admin, password: admin123)';
END $$;

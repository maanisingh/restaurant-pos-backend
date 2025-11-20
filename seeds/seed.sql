-- Restaurant POS Seed Data
-- Created: 2025-11-20
-- Description: Test data for development and testing

-- Note: Default admin user is already created in migration

-- Insert additional test users
INSERT INTO users (username, email, password_hash, role, full_name) VALUES
('staff1', 'staff1@restaurant.com', '$2a$10$xQHvZ7qKk8qE/N9X9xYXa.rLqBYqJYqH8qE8qKk8qE/N9X9xYXa.r', 'staff', 'John Doe'),
('staff2', 'staff2@restaurant.com', '$2a$10$xQHvZ7qKk8qE/N9X9xYXa.rLqBYqJYqH8qE8qKk8qE/N9X9xYXa.r', 'staff', 'Jane Smith'),
('user1', 'user1@restaurant.com', '$2a$10$xQHvZ7qKk8qE/N9X9xYXa.rLqBYqJYqH8qE8qKk8qE/N9X9xYXa.r', 'user', 'Test User');

-- Insert smart devices (Tapo devices)
INSERT INTO smart_devices (device_name, device_type, device_model, ip_address, mac_address, status, current_state, energy_monitoring) VALUES
('Table 1 Plug', 'plug', 'P110', '192.168.1.100', '00:11:22:33:44:55', 'online', true, true),
('Table 2 Plug', 'plug', 'P100', '192.168.1.101', '00:11:22:33:44:56', 'online', false, false),
('Table 3 Bulb', 'bulb', 'L510', '192.168.1.102', '00:11:22:33:44:57', 'online', true, false),
('Table 4 Bulb', 'bulb', 'L530', '192.168.1.103', '00:11:22:33:44:58', 'offline', false, false),
('Bar Plug', 'plug', 'P115', '192.168.1.104', '00:11:22:33:44:59', 'online', true, true),
('Entrance Light', 'bulb', 'L630', '192.168.1.105', '00:11:22:33:44:60', 'online', true, false);

-- Insert restaurant tables
INSERT INTO restaurant_tables (table_number, capacity, status, smart_device_id, location, description) VALUES
(1, 4, 'available', 1, 'Main Hall - Window', 'Window seat with garden view'),
(2, 2, 'available', 2, 'Main Hall - Center', 'Cozy corner table'),
(3, 6, 'available', 3, 'Main Hall - Center', 'Large family table'),
(4, 4, 'available', 4, 'Private Room', 'Private dining area'),
(5, 2, 'available', NULL, 'Balcony', 'Outdoor seating'),
(6, 4, 'available', NULL, 'Main Hall', 'Standard table'),
(7, 8, 'available', NULL, 'Main Hall', 'Large group table'),
(8, 2, 'maintenance', NULL, 'Main Hall', 'Under maintenance');

-- Insert sample sessions (some historical data)
INSERT INTO sessions (table_id, user_id, start_time, end_time, duration, hourly_rate, amount_charged, status, notes) VALUES
(1, 2, NOW() - INTERVAL '3 hours', NOW() - INTERVAL '1 hour', 120, 50.00, 100.00, 'paid', 'Completed session'),
(2, 2, NOW() - INTERVAL '5 hours', NOW() - INTERVAL '3 hours', 120, 50.00, 100.00, 'paid', 'Completed session'),
(3, 3, NOW() - INTERVAL '2 hours', NOW() - INTERVAL '30 minutes', 90, 50.00, 75.00, 'paid', 'Birthday party'),
(1, 2, NOW() - INTERVAL '1 hour', NULL, NULL, 50.00, NULL, 'active', 'Currently active'),
(2, 3, NOW() - INTERVAL '30 minutes', NULL, NULL, 50.00, NULL, 'active', 'Currently active');

-- Insert sample payments
INSERT INTO payments (session_id, amount, payment_method, payment_status, receipt_number, transaction_id, notes) VALUES
(1, 100.00, 'card', 'completed', 'RCP-2025-001', 'TXN-123456', 'Visa card payment'),
(2, 100.00, 'cash', 'completed', 'RCP-2025-002', NULL, 'Cash payment'),
(3, 75.00, 'upi', 'completed', 'RCP-2025-003', 'UPI-789012', 'Google Pay');

-- Insert printer configurations
INSERT INTO printer_configs (printer_name, printer_type, ip_address, port, status, is_default, paper_width) VALUES
('Main Counter Printer', 'thermal', '192.168.1.200', 9100, 'online', true, 80),
('Kitchen Printer', 'thermal', '192.168.1.201', 9100, 'online', false, 80),
('Bar Printer', 'network', '192.168.1.202', 9100, 'offline', false, 58);

-- Success message
DO $$
BEGIN
  RAISE NOTICE '✅ Seed data inserted successfully';
  RAISE NOTICE '📊 Created:';
  RAISE NOTICE '   - 4 users (1 admin, 2 staff, 1 user)';
  RAISE NOTICE '   - 6 smart devices';
  RAISE NOTICE '   - 8 restaurant tables';
  RAISE NOTICE '   - 5 sessions (2 active, 3 completed)';
  RAISE NOTICE '   - 3 payments';
  RAISE NOTICE '   - 3 printers';
END $$;

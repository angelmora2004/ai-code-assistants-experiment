-- Script to update admin credentials
-- This script will update the admin user email and password

-- First, check if the old admin exists
SELECT id, email, role FROM users WHERE email = 'admin@boleteria.local';

-- Update the admin credentials
-- Password hash for 'admin123' using BCrypt (you need to generate this in your app)
-- For now, you can run this or delete all users and restart the application

-- Option 1: Update existing admin
UPDATE users 
SET email = 'admin@demo.com'
WHERE email = 'admin@boleteria.local' AND role = 'ADMIN';

-- Option 2 (RECOMMENDED): Delete all users and let DataInitializer recreate them
-- This ensures the BCrypt password hash is correct
DELETE FROM users;

-- After running this, restart your Spring Boot application
-- The DataInitializer will recreate users with correct credentials:
-- Admin: admin@demo.com / admin123
-- Demo: demo@boleteria.local / demopass

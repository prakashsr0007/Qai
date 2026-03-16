-- ============================================================
-- QAi Stock Dashboard – MySQL Setup Script
-- Run this in MySQL Workbench (connected as root / root)
-- ============================================================

-- 1. Create the database
CREATE DATABASE IF NOT EXISTS QAI;

-- 2. Switch to it
USE QAI;

-- 3. Create the QAI users table (signup/login)
CREATE TABLE IF NOT EXISTS QAI (
    id          INT AUTO_INCREMENT PRIMARY KEY,
    username    VARCHAR(100) NOT NULL UNIQUE,
    email       VARCHAR(150) NOT NULL UNIQUE,
    password    VARCHAR(255) NOT NULL,          -- stores bcrypt hash
    created_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 4. Create the feedbacks table
CREATE TABLE IF NOT EXISTS feedbacks (
    id          INT AUTO_INCREMENT PRIMARY KEY,
    name        VARCHAR(100) NOT NULL,
    email       VARCHAR(150) NOT NULL,
    feedback    TEXT         NOT NULL,
    company     VARCHAR(100),
    rating      INT          NOT NULL,
    created_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ============================================================
-- EXAMPLE: Insert a signup record manually (plain password
--          must be hashed by the app; shown for reference only)
-- INSERT INTO QAI (username, email, password)
-- VALUES ('john', 'john@example.com', '<bcrypt_hash_here>');
-- ============================================================

-- EXAMPLE: Validate login (fetch user, then check hash in app)
-- SELECT * FROM QAI WHERE username = 'john';

-- ============================================================
-- Verify tables were created
-- ============================================================
SHOW TABLES;

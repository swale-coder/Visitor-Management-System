-- AMC Smart Visitor Management System
-- Powered by Aiventra AI
-- MySQL schema (production reference)

CREATE DATABASE IF NOT EXISTS amc_vms;
USE amc_vms;

CREATE TABLE IF NOT EXISTS users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(120) NOT NULL,
  email VARCHAR(150) NOT NULL UNIQUE,
  password VARCHAR(255) NOT NULL,
  role ENUM('admin','security') NOT NULL DEFAULT 'security',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS visitors (
  id INT AUTO_INCREMENT PRIMARY KEY,
  full_name VARCHAR(150) NOT NULL,
  mobile_number VARCHAR(20) NOT NULL,
  address VARCHAR(255) NOT NULL,
  purpose_of_visit VARCHAR(255) NOT NULL,
  department VARCHAR(120) NOT NULL,
  officer_name VARCHAR(120) NOT NULL,
  photo_path VARCHAR(255),
  status ENUM('pending','approved','rejected') NOT NULL DEFAULT 'pending',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS visitor_passes (
  id INT AUTO_INCREMENT PRIMARY KEY,
  visitor_id INT NOT NULL,
  pass_code VARCHAR(64) NOT NULL UNIQUE,
  qr_data_url TEXT,
  valid_date DATE NOT NULL,
  status ENUM('issued','checked_in','checked_out') NOT NULL DEFAULT 'issued',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (visitor_id) REFERENCES visitors(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS visit_logs (
  id INT AUTO_INCREMENT PRIMARY KEY,
  visitor_id INT NOT NULL,
  pass_id INT NOT NULL,
  action ENUM('check_in','check_out') NOT NULL,
  scanned_by INT,
  scanned_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (visitor_id) REFERENCES visitors(id) ON DELETE CASCADE,
  FOREIGN KEY (pass_id) REFERENCES visitor_passes(id) ON DELETE CASCADE,
  FOREIGN KEY (scanned_by) REFERENCES users(id)
);

-- Seed users (passwords are bcrypt hashes of 'admin123' and 'security123')
-- See backend/seed.js to auto-generate correct hashes for your environment.

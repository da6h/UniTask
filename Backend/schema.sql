-- UniTask Database Schema
-- Run: mysql -u root -p < schema.sql

CREATE DATABASE IF NOT EXISTS unitask_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE unitask_db;

CREATE TABLE IF NOT EXISTS subjects (
  id         INT AUTO_INCREMENT PRIMARY KEY,
  name       VARCHAR(80)  NOT NULL,
  code       VARCHAR(12)  NOT NULL,
  icon       VARCHAR(8)   DEFAULT '📚',
  credits    TINYINT      DEFAULT 3,
  created_at TIMESTAMP    DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS projects (
  id          INT AUTO_INCREMENT PRIMARY KEY,
  name        VARCHAR(100) NOT NULL,
  subject_id  INT,
  deadline    DATE,
  weight      TINYINT      DEFAULT 20,
  description TEXT,
  status      ENUM('active','done') DEFAULT 'active',
  created_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (subject_id) REFERENCES subjects(id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS tasks (
  id          INT AUTO_INCREMENT PRIMARY KEY,
  title       VARCHAR(120) NOT NULL,
  project_id  INT,
  deadline    DATE,
  status      ENUM('todo','doing','done') DEFAULT 'todo',
  priority    ENUM('low','medium','high') DEFAULT 'medium',
  created_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS contacts (
  id          INT AUTO_INCREMENT PRIMARY KEY,
  first_name  VARCHAR(40)  NOT NULL,
  last_name   VARCHAR(40)  NOT NULL,
  email       VARCHAR(100) NOT NULL,
  mobile      VARCHAR(16)  NOT NULL,
  dob         DATE         NOT NULL,
  gender      VARCHAR(20)  NOT NULL,
  language    VARCHAR(30)  NOT NULL,
  subject     VARCHAR(50),
  message     TEXT         NOT NULL,
  created_at  TIMESTAMP    DEFAULT CURRENT_TIMESTAMP
);

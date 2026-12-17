CREATE DATABASE IF NOT EXISTS marketing_schedule
  CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE marketing_schedule;

CREATE TABLE IF NOT EXISTS activities (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  activity_name VARCHAR(180) NOT NULL,
  target_school VARCHAR(180) NOT NULL,
  activity_date DATE NOT NULL,
  start_time TIME NOT NULL DEFAULT '09:00:00',
  end_time TIME NOT NULL DEFAULT '10:00:00',
  person_in_charge VARCHAR(120) NOT NULL,
  status ENUM('planned', 'completed') NOT NULL DEFAULT 'planned',
  documentation_url VARCHAR(2048) NULL,
  notes TEXT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  INDEX idx_activity_date (activity_date),
  INDEX idx_status (status),
  INDEX idx_person_in_charge (person_in_charge)
) ENGINE=InnoDB;

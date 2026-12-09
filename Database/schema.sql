CREATE DATABASE IF NOT EXISTS midnimo_app
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE midnimo_app;

CREATE TABLE IF NOT EXISTS users (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  email VARCHAR(255) NOT NULL UNIQUE,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS admin_accounts (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  email VARCHAR(255) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  role VARCHAR(50) NOT NULL DEFAULT 'Main Admin',
  is_system_admin BOOLEAN NOT NULL DEFAULT FALSE,
  system_admin_guard TINYINT
    GENERATED ALWAYS AS (CASE WHEN is_system_admin = TRUE THEN 1 ELSE NULL END) STORED,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY one_system_admin (system_admin_guard)
);

CREATE TABLE IF NOT EXISTS individual_course_categories (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(120) NOT NULL UNIQUE,
  description VARCHAR(500) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS individual_courses (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  title VARCHAR(220) NOT NULL,
  slug VARCHAR(255) NOT NULL UNIQUE,
  description TEXT NULL,
  pricing_model VARCHAR(20) NOT NULL DEFAULT 'free',
  price DECIMAL(12,2) NOT NULL DEFAULT 0,
  original_price DECIMAL(12,2) NULL,
  level VARCHAR(30) NOT NULL DEFAULT 'all',
  category_name VARCHAR(120) NOT NULL DEFAULT 'Uncategorized',
  visibility VARCHAR(20) NOT NULL DEFAULT 'public',
  feature_image LONGBLOB NULL,
  feature_image_mime VARCHAR(100) NULL,
  feature_image_name VARCHAR(255) NULL,
  intro_video LONGBLOB NULL,
  intro_video_mime VARCHAR(100) NULL,
  intro_video_name VARCHAR(255) NULL,
  intro_video_url VARCHAR(2048) NULL,
  what_learn LONGTEXT NULL,
  target_audience LONGTEXT NULL,
  materials LONGTEXT NULL,
  requirements LONGTEXT NULL,
  total_minutes INT UNSIGNED NOT NULL DEFAULT 0,
  status VARCHAR(20) NOT NULL DEFAULT 'draft',
  author_name VARCHAR(100) NOT NULL DEFAULT 'Main Admin',
  published_at TIMESTAMP NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  KEY individual_courses_status_created (status, created_at)
);

CREATE TABLE IF NOT EXISTS individual_course_category_links (
  course_id INT UNSIGNED NOT NULL,
  category_id INT UNSIGNED NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (course_id, category_id),
  KEY category_links_category_id (category_id),
  CONSTRAINT category_links_course_fk
    FOREIGN KEY (course_id)
    REFERENCES individual_courses (id)
    ON DELETE CASCADE,
  CONSTRAINT category_links_category_fk
    FOREIGN KEY (category_id)
    REFERENCES individual_course_categories (id)
    ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS individual_course_topics (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  course_id INT UNSIGNED NOT NULL,
  title VARCHAR(220) NOT NULL,
  sort_order INT UNSIGNED NOT NULL DEFAULT 0,
  CONSTRAINT individual_course_topics_course_fk
    FOREIGN KEY (course_id) REFERENCES individual_courses (id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS individual_course_items (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  topic_id INT UNSIGNED NOT NULL,
  item_type VARCHAR(20) NOT NULL DEFAULT 'lesson',
  title VARCHAR(220) NOT NULL,
  lesson_format VARCHAR(30) NULL,
  content LONGTEXT NULL,
  duration_minutes INT UNSIGNED NULL,
  free_preview BOOLEAN NOT NULL DEFAULT FALSE,
  sort_order INT UNSIGNED NOT NULL DEFAULT 0,
  CONSTRAINT individual_course_items_topic_fk
    FOREIGN KEY (topic_id) REFERENCES individual_course_topics (id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS individual_course_enrollments (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  course_id INT UNSIGNED NOT NULL,
  student_id INT UNSIGNED NOT NULL,
  active BOOLEAN NOT NULL DEFAULT TRUE,
  enrolled_by VARCHAR(100) NULL,
  enrolled_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY individual_course_student_unique (course_id, student_id),
  CONSTRAINT individual_course_enrollment_course_fk
    FOREIGN KEY (course_id) REFERENCES individual_courses (id) ON DELETE CASCADE,
  CONSTRAINT individual_course_enrollment_student_fk
    FOREIGN KEY (student_id) REFERENCES users (id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS individual_course_lesson_progress (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  student_id INT UNSIGNED NOT NULL,
  item_id INT UNSIGNED NOT NULL,
  completed_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY individual_lesson_student_unique (student_id, item_id),
  CONSTRAINT individual_progress_student_fk
    FOREIGN KEY (student_id) REFERENCES users (id) ON DELETE CASCADE,
  CONSTRAINT individual_progress_item_fk
    FOREIGN KEY (item_id) REFERENCES individual_course_items (id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS user_extra_permissions (
  user_id INT UNSIGNED NOT NULL,
  permission_key VARCHAR(120) NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (user_id, permission_key),
  CONSTRAINT user_extra_permissions_user_fk
    FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
);

DROP TRIGGER IF EXISTS protect_main_admin_update;
DROP TRIGGER IF EXISTS protect_main_admin_delete;

DELIMITER $$

CREATE TRIGGER protect_main_admin_update
BEFORE UPDATE ON admin_accounts
FOR EACH ROW
BEGIN
  IF OLD.is_system_admin = TRUE THEN
    IF NOT (NEW.name <=> OLD.name)
      OR NOT (NEW.email <=> OLD.email)
      OR NOT (NEW.role <=> OLD.role)
      OR NOT (NEW.is_system_admin <=> OLD.is_system_admin) THEN
      SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'The default Main Admin identity cannot be changed.';
    END IF;
  END IF;
END$$

CREATE TRIGGER protect_main_admin_delete
BEFORE DELETE ON admin_accounts
FOR EACH ROW
BEGIN
  IF OLD.is_system_admin = TRUE THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'The default Main Admin cannot be deleted.';
  END IF;
END$$

DELIMITER ;

INSERT IGNORE INTO users (name, email)
VALUES ('Demo User', 'demo@halsan.local');


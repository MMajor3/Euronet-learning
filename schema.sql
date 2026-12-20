-- ============================================================================
-- Euronet Group E-Learning Platform — Relational Schema (PostgreSQL / SQLite)
-- Hierarchy: Organization -> Group -> User -> Course / Exam Attempts / Certificates
-- ============================================================================

CREATE TABLE organizations (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE TABLE groups (
  id TEXT PRIMARY KEY,
  organization_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  join_code TEXT NOT NULL UNIQUE,
  created_at TEXT NOT NULL
);

CREATE TABLE users (
  id TEXT PRIMARY KEY,
  organization_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('USER', 'ORG_ADMIN', 'SUPER_ADMIN')),
  created_at TEXT NOT NULL
);

CREATE TABLE group_members (
  group_id TEXT NOT NULL REFERENCES groups(id) ON DELETE CASCADE,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  joined_at TEXT NOT NULL,
  PRIMARY KEY (group_id, user_id)
);

CREATE TABLE courses (
  id TEXT PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  level TEXT NOT NULL,
  duration_minutes INTEGER NOT NULL,
  clause_summary TEXT NOT NULL,
  content_json TEXT NOT NULL,
  questions_to_draw INTEGER NOT NULL DEFAULT 6,
  pass_threshold INTEGER NOT NULL DEFAULT 80,
  version TEXT NOT NULL DEFAULT 'v1.0',
  is_active INTEGER NOT NULL DEFAULT 1,
  media_type TEXT NOT NULL DEFAULT 'NONE' CHECK (media_type IN ('NONE', 'VIDEO', 'LIVE')),
  media_url TEXT,
  media_title TEXT,
  media_poster_url TEXT,
  live_starts_at TEXT,
  live_status TEXT NOT NULL DEFAULT 'SCHEDULED' CHECK (live_status IN ('SCHEDULED', 'LIVE', 'ENDED'))
);

CREATE TABLE group_courses (
  group_id TEXT NOT NULL REFERENCES groups(id) ON DELETE CASCADE,
  course_id TEXT NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
  assigned_at TEXT NOT NULL,
  PRIMARY KEY (group_id, course_id)
);

CREATE TABLE questions (
  id TEXT PRIMARY KEY,
  course_id TEXT NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
  question_text TEXT NOT NULL,
  options_json TEXT NOT NULL,
  correct_index INTEGER NOT NULL CHECK (correct_index BETWEEN 0 AND 3),
  explanation TEXT NOT NULL,
  tag TEXT NOT NULL
);

CREATE TABLE exam_attempts (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  group_id TEXT REFERENCES groups(id) ON DELETE SET NULL,
  course_id TEXT NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
  score_percent INTEGER NOT NULL,
  passed INTEGER NOT NULL,
  answers_json TEXT NOT NULL,
  started_at TEXT NOT NULL,
  submitted_at TEXT NOT NULL
);

CREATE TABLE certificates (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  organization_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  group_id TEXT REFERENCES groups(id) ON DELETE SET NULL,
  course_id TEXT NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
  course_version TEXT NOT NULL,
  score_percent INTEGER NOT NULL,
  certificate_code TEXT NOT NULL UNIQUE,
  issued_at TEXT NOT NULL
);

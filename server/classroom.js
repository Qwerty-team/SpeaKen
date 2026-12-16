// Classes, assignments, submissions and vocabulary progress for SpeaKen (instructor, student and admin API).
//
// On start it adds the tables/columns it needs if they are missing (safe to run many times):
//   classes, class_members, user_known_words, and new columns on assignments / assignment_submissions / users.
// A submission is a normal practice session (practice_sessions) linked to an assignment,
// so the video, transcript and AI scores come from the same flow as free practice.

const express = require('express');
const crypto = require('crypto');
const { toCsv } = require('./csv');

const ROLES = { STUDENT: 'STUDENT', INSTRUCTOR: 'INSTRUCTOR', ADMIN: 'SYSTEM_ADMINISTRATOR' };
const LEVELS = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'];
const SCALES = ['100-point', 'ielts'];
const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // no 0/O, 1/I

// Builds the migration as separate steps. Column types of foreign keys follow the real types of
// users.id / practice_sessions.id in this database (they may be integer, bigint or uuid).
function migrationSteps(userIdType, sessionIdType) {
  const U = userIdType;
  const S = sessionIdType;
  return [
    ['assignments table', `CREATE TABLE IF NOT EXISTS assignments (
        id BIGSERIAL PRIMARY KEY,
        instructor_id ${U} NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        title VARCHAR(200) NOT NULL,
        prompt_text TEXT NOT NULL,
        max_duration_seconds INTEGER NOT NULL DEFAULT 180,
        due_date TIMESTAMP,
        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP)`],
    ['assignment_submissions table', `CREATE TABLE IF NOT EXISTS assignment_submissions (
        id BIGSERIAL PRIMARY KEY,
        assignment_id BIGINT NOT NULL REFERENCES assignments(id) ON DELETE CASCADE,
        student_id ${U} NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        submitted_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP)`],
    ['classes table', `CREATE TABLE IF NOT EXISTS classes (
        id BIGSERIAL PRIMARY KEY,
        instructor_id ${U} NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        name VARCHAR(100) NOT NULL,
        level VARCHAR(2),
        join_code VARCHAR(12) NOT NULL UNIQUE,
        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP)`],
    ['class_members table', `CREATE TABLE IF NOT EXISTS class_members (
        class_id BIGINT NOT NULL REFERENCES classes(id) ON DELETE CASCADE,
        student_id ${U} NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        joined_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        PRIMARY KEY (class_id, student_id))`],
    ['user_known_words table', `CREATE TABLE IF NOT EXISTS user_known_words (
        user_id ${U} NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        word_id VARCHAR(40) NOT NULL,
        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        PRIMARY KEY (user_id, word_id))`],
    // Older databases created word_id as a number; the app stores codes like 'en-a1-2'.
    ['user_known_words.word_id: drop foreign key', `DO $$
        DECLARE c text;
        BEGIN
          FOR c IN
            SELECT con.conname FROM pg_constraint con
              JOIN pg_attribute att ON att.attrelid = con.conrelid AND att.attnum = ANY (con.conkey)
             WHERE con.conrelid = 'user_known_words'::regclass AND con.contype = 'f' AND att.attname = 'word_id'
          LOOP
            EXECUTE format('ALTER TABLE user_known_words DROP CONSTRAINT %I', c);
          END LOOP;
        END $$`],
    ['user_known_words.word_id: text', `ALTER TABLE user_known_words ALTER COLUMN word_id TYPE VARCHAR(40) USING word_id::text`],
    ['assignments.class_id', `ALTER TABLE assignments ADD COLUMN IF NOT EXISTS class_id BIGINT REFERENCES classes(id) ON DELETE CASCADE`],
    ['assignments.level', `ALTER TABLE assignments ADD COLUMN IF NOT EXISTS level VARCHAR(2)`],
    ['assignments.evaluation_scale', `ALTER TABLE assignments ADD COLUMN IF NOT EXISTS evaluation_scale VARCHAR(20) NOT NULL DEFAULT '100-point'`],
    ['assignments.closed_at', `ALTER TABLE assignments ADD COLUMN IF NOT EXISTS closed_at TIMESTAMP`],
    ['assignments.max_duration_seconds', `ALTER TABLE assignments ADD COLUMN IF NOT EXISTS max_duration_seconds INTEGER NOT NULL DEFAULT 180`],
    ['assignments.due_date', `ALTER TABLE assignments ADD COLUMN IF NOT EXISTS due_date TIMESTAMP`],
    ['assignments.created_at', `ALTER TABLE assignments ADD COLUMN IF NOT EXISTS created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP`],
    ['assignment_submissions.submitted_at', `ALTER TABLE assignment_submissions ADD COLUMN IF NOT EXISTS submitted_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP`],
    ['assignment_submissions.session_id', `ALTER TABLE assignment_submissions ADD COLUMN IF NOT EXISTS session_id ${S} REFERENCES practice_sessions(id) ON DELETE SET NULL`],
    ['assignment_submissions.teacher_score', `ALTER TABLE assignment_submissions ADD COLUMN IF NOT EXISTS teacher_score NUMERIC(5,2)`],
    ['assignment_submissions.teacher_comment', `ALTER TABLE assignment_submissions ADD COLUMN IF NOT EXISTS teacher_comment TEXT`],
    ['assignment_submissions.reviewed_at', `ALTER TABLE assignment_submissions ADD COLUMN IF NOT EXISTS reviewed_at TIMESTAMP`],
    ['users.display_name', `ALTER TABLE users ADD COLUMN IF NOT EXISTS display_name VARCHAR(100)`],
    ['practice_sessions.words_per_minute', `ALTER TABLE practice_sessions ADD COLUMN IF NOT EXISTS words_per_minute INTEGER`],
    ['index classes', `CREATE INDEX IF NOT EXISTS idx_classes_instructor ON classes(instructor_id)`],
    ['index class_members', `CREATE INDEX IF NOT EXISTS idx_class_members_student ON class_members(student_id)`],
    ['index assignments', `CREATE INDEX IF NOT EXISTS idx_assignments_class ON assignments(class_id)`],
    ['index submissions', `CREATE INDEX IF NOT EXISTS idx_submissions_assignment ON assignment_submissions(assignment_id)`],
  ];
}

async function columnType(pool, table, column) {
  const { rows } = await pool.query(
    `SELECT data_type FROM information_schema.columns
      WHERE table_schema = current_schema() AND table_name = $1 AND column_name = $2`,
    [table, column]
  );
  const t = rows[0]?.data_type;
  if (t === 'integer') return 'INTEGER';
  if (t === 'uuid') return 'UUID';
  if (t === 'text' || t === 'character varying') return 'TEXT';
  return 'BIGINT';
}

// Runs every step on its own, so one failure does not block the rest. Returns a report.
async function migrate(pool) {
  const report = { ok: [], failed: [] };
  let userIdType = 'BIGINT';
  let sessionIdType = 'BIGINT';
  try {
    userIdType = await columnType(pool, 'users', 'id');
    sessionIdType = await columnType(pool, 'practice_sessions', 'id');
  } catch (err) {
    report.failed.push({ step: 'read column types', error: err.message });
  }
  report.types = { users_id: userIdType, practice_sessions_id: sessionIdType };
  for (const [step, sql] of migrationSteps(userIdType, sessionIdType)) {
    try {
      await pool.query(sql);
      report.ok.push(step);
    } catch (err) {
      report.failed.push({ step, error: err.message });
    }
  }
  return report;
}

function newJoinCode() {
  const bytes = crypto.randomBytes(6);
  return Array.from(bytes, (b) => CODE_ALPHABET[b % CODE_ALPHABET.length]).join('');
}

function cleanText(value, max) {
  if (value === undefined || value === null) return '';
  return String(value).trim().slice(0, max);
}

function parseId(value) {
  const n = Number(value);
  return Number.isInteger(n) && n > 0 ? n : null;
}

// "2026-12-20" -> end of that day; full timestamps are kept; empty -> null.
function parseDueDate(value) {
  if (value === undefined) return undefined;
  if (value === null || value === '') return null;
  const s = String(value).trim();
  const date = /^\d{4}-\d{2}-\d{2}$/.test(s) ? new Date(`${s}T23:59:59`) : new Date(s);
  return Number.isNaN(date.getTime()) ? 'invalid' : date;
}

function num(v) {
  return v === null || v === undefined ? null : Number(v);
}

function scoreOf(row) {
  // AI score of the linked practice session, on the assignment's scale.
  if (row.evaluation_scale === 'ielts') return num(row.overall_band);
  return num(row.overall_score);
}

function submissionStatus(row, dueDate) {
  if (!row.submission_id) {
    return dueDate && new Date(dueDate) < new Date() ? 'missing' : 'not_submitted';
  }
  if (row.reviewed_at) return 'reviewed';
  return dueDate && new Date(row.submitted_at) > new Date(dueDate) ? 'late' : 'submitted';
}

module.exports = function classroomRoutes({ pool, requireAuth }) {
  const router = express.Router();

  let migrationReport = null;
  const ready = migrate(pool).then((report) => {
    migrationReport = report;
    if (report.failed.length === 0) console.log('✅ Classroom tables ready');
    else console.error('❌ Classroom migration problems:', JSON.stringify(report.failed));
  });

  const wrap = (fn) => async (req, res) => {
    try {
      await ready;
      await fn(req, res);
    } catch (err) {
      console.error(`❌ ${req.method} ${req.path}:`, err.message);
      // details help the team find the cause without server logs
      res.status(500).json({ error: 'Internal Server Error', details: err.message });
    }
  };

  // Open in the browser (while logged in) to see whether the database tables were created.
  // ?retry=1 runs the migration again.
  router.get('/api/classroom/status', requireAuth, async (req, res) => {
    await ready;
    if (req.query.retry) migrationReport = await migrate(pool);
    res.json({ ready: migrationReport?.failed.length === 0, ...migrationReport });
  });

  const requireRole = (...roles) => (req, res, next) => {
    if (!req.user) return res.status(401).json({ error: 'Not authenticated' });
    if (!roles.includes(req.user.role || ROLES.STUDENT)) {
      return res.status(403).json({ error: 'You do not have access to this' });
    }
    next();
  };
  const staff = [requireAuth, requireRole(ROLES.INSTRUCTOR, ROLES.ADMIN)];
  const student = [requireAuth, requireRole(ROLES.STUDENT)];
  const admin = [requireAuth, requireRole(ROLES.ADMIN)];

  const me = (req) => req.user.id;
  const isAdmin = (req) => req.user.role === ROLES.ADMIN;

  // A class the current instructor owns (admins may open any class).
  async function ownedClass(req, classId) {
    const id = parseId(classId);
    if (!id) return null;
    const { rows } = await pool.query(
      `SELECT * FROM classes WHERE id = $1 AND ($2::boolean OR instructor_id = $3)`,
      [id, isAdmin(req), me(req)]
    );
    return rows[0] || null;
  }

  async function ownedAssignment(req, assignmentId) {
    const id = parseId(assignmentId);
    if (!id) return null;
    const { rows } = await pool.query(
      `SELECT a.*, c.name AS class_name, c.level AS class_level, c.instructor_id AS class_instructor_id
         FROM assignments a JOIN classes c ON c.id = a.class_id
        WHERE a.id = $1 AND ($2::boolean OR c.instructor_id = $3)`,
      [id, isAdmin(req), me(req)]
    );
    return rows[0] || null;
  }

  async function uniqueJoinCode() {
    for (let i = 0; i < 10; i += 1) {
      const code = newJoinCode();
      const { rows } = await pool.query('SELECT 1 FROM classes WHERE join_code = $1', [code]);
      if (!rows[0]) return code;
    }
    throw new Error('Could not generate a unique class code');
  }

  const classOut = (c) => ({
    id: String(c.id),
    name: c.name,
    level: c.level,
    join_code: c.join_code,
    created_at: c.created_at,
    student_count: num(c.student_count) ?? undefined,
    open_assignments: num(c.open_assignments) ?? undefined,
    to_review: num(c.to_review) ?? undefined,
  });

  /* ======================= Instructor: classes ======================= */

  router.get('/api/classes', ...staff, wrap(async (req, res) => {
    const { rows } = await pool.query(
      `SELECT c.*,
              (SELECT count(*) FROM class_members m WHERE m.class_id = c.id) AS student_count,
              (SELECT count(*) FROM assignments a WHERE a.class_id = c.id AND a.closed_at IS NULL) AS open_assignments,
              (SELECT count(*) FROM assignment_submissions s JOIN assignments a ON a.id = s.assignment_id
                WHERE a.class_id = c.id AND s.reviewed_at IS NULL) AS to_review
         FROM classes c WHERE c.instructor_id = $1 ORDER BY c.created_at`,
      [me(req)]
    );
    res.json(rows.map(classOut));
  }));

  router.post('/api/classes', ...staff, wrap(async (req, res) => {
    const name = cleanText(req.body?.name, 100);
    const level = req.body?.level ? String(req.body.level).toUpperCase() : null;
    if (!name) return res.status(400).json({ error: 'Give the class a name' });
    if (level && !LEVELS.includes(level)) return res.status(400).json({ error: 'Level must be A1–C2' });
    const { rows } = await pool.query(
      `INSERT INTO classes (instructor_id, name, level, join_code) VALUES ($1, $2, $3, $4) RETURNING *`,
      [me(req), name, level, await uniqueJoinCode()]
    );
    res.status(201).json(classOut({ ...rows[0], student_count: 0, open_assignments: 0, to_review: 0 }));
  }));

  router.patch('/api/classes/:id', ...staff, wrap(async (req, res) => {
    const cls = await ownedClass(req, req.params.id);
    if (!cls) return res.status(404).json({ error: 'Class not found' });
    const name = req.body?.name !== undefined ? cleanText(req.body.name, 100) : cls.name;
    const level = req.body?.level !== undefined ? (req.body.level ? String(req.body.level).toUpperCase() : null) : cls.level;
    if (!name) return res.status(400).json({ error: 'Give the class a name' });
    if (level && !LEVELS.includes(level)) return res.status(400).json({ error: 'Level must be A1–C2' });
    const { rows } = await pool.query(
      'UPDATE classes SET name = $2, level = $3 WHERE id = $1 RETURNING *',
      [cls.id, name, level]
    );
    res.json(classOut(rows[0]));
  }));

  router.delete('/api/classes/:id', ...staff, wrap(async (req, res) => {
    const cls = await ownedClass(req, req.params.id);
    if (!cls) return res.status(404).json({ error: 'Class not found' });
    await pool.query('DELETE FROM classes WHERE id = $1', [cls.id]);
    res.status(204).end();
  }));

  router.post('/api/classes/:id/code', ...staff, wrap(async (req, res) => {
    const cls = await ownedClass(req, req.params.id);
    if (!cls) return res.status(404).json({ error: 'Class not found' });
    const { rows } = await pool.query(
      'UPDATE classes SET join_code = $2 WHERE id = $1 RETURNING *',
      [cls.id, await uniqueJoinCode()]
    );
    res.json(classOut(rows[0]));
  }));

  router.get('/api/classes/:id/students', ...staff, wrap(async (req, res) => {
    const cls = await ownedClass(req, req.params.id);
    if (!cls) return res.status(404).json({ error: 'Class not found' });
    const { rows } = await pool.query(
      `SELECT u.id, u.email, m.joined_at,
              (SELECT count(*) FROM practice_sessions p WHERE p.user_id = u.id AND p.status = 'completed') AS sessions,
              (SELECT round(avg(p.overall_score)) FROM practice_sessions p
                WHERE p.user_id = u.id AND p.status = 'completed' AND p.overall_score IS NOT NULL) AS avg_score,
              (SELECT max(p.session_date) FROM practice_sessions p WHERE p.user_id = u.id) AS last_active,
              (SELECT count(*) FROM assignment_submissions s JOIN assignments a ON a.id = s.assignment_id
                WHERE a.class_id = $1 AND s.student_id = u.id) AS submitted
         FROM class_members m JOIN users u ON u.id = m.student_id
        WHERE m.class_id = $1
        ORDER BY u.email`,
      [cls.id]
    );
    res.json(rows.map((r) => ({
      id: String(r.id),
      email: r.email,
      joined_at: r.joined_at,
      sessions: num(r.sessions),
      avg_score: num(r.avg_score),
      last_active: r.last_active,
      submitted: num(r.submitted),
    })));
  }));

  router.delete('/api/classes/:id/students/:studentId', ...staff, wrap(async (req, res) => {
    const cls = await ownedClass(req, req.params.id);
    if (!cls) return res.status(404).json({ error: 'Class not found' });
    await pool.query('DELETE FROM class_members WHERE class_id = $1 AND student_id = $2', [cls.id, parseId(req.params.studentId)]);
    res.status(204).end();
  }));

  // Results of the whole class as a CSV file: one row for each student and assignment.
  router.get('/api/classes/:id/export', ...staff, wrap(async (req, res) => {
    const cls = await ownedClass(req, req.params.id);
    if (!cls) return res.status(404).json({ error: 'Class not found' });
    const { rows } = await pool.query(
      `SELECT u.email, u.display_name, a.title, a.due_date, a.evaluation_scale,
              s.id AS submission_id, s.submitted_at, s.teacher_score, s.teacher_comment, s.reviewed_at,
              p.overall_score, p.overall_band, p.speaking_duration_seconds, p.words_per_minute
         FROM class_members m
         JOIN users u ON u.id = m.student_id
         LEFT JOIN assignments a ON a.class_id = m.class_id
         LEFT JOIN assignment_submissions s ON s.assignment_id = a.id AND s.student_id = u.id
         LEFT JOIN practice_sessions p ON p.id = s.session_id
        WHERE m.class_id = $1
        ORDER BY u.email, a.created_at`,
      [cls.id]
    );
    const csv = toCsv(
      ['Student', 'E-mail', 'Assignment', 'Status', 'Submitted', 'Seconds', 'Words per minute', 'Scale', 'AI score', 'Teacher score', 'Comment'],
      rows.map((r) => [
        r.display_name, r.email, r.title, r.title ? submissionStatus(r, r.due_date) : null, r.submitted_at,
        num(r.speaking_duration_seconds), num(r.words_per_minute), r.evaluation_scale, scoreOf(r),
        num(r.teacher_score), r.teacher_comment,
      ])
    );
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="speaken-class-${cls.id}.csv"`);
    res.send(csv);
  }));

  /* ======================= Instructor: assignments ======================= */

  const assignmentOut = (a) => ({
    id: String(a.id),
    class_id: a.class_id ? String(a.class_id) : null,
    class_name: a.class_name,
    title: a.title,
    prompt_text: a.prompt_text,
    level: a.level,
    max_minutes: Math.round((a.max_duration_seconds || 180) / 60),
    due_date: a.due_date,
    evaluation_scale: a.evaluation_scale || '100-point',
    created_at: a.created_at,
    closed: !!a.closed_at,
    closed_at: a.closed_at,
    total: num(a.total) ?? undefined,
    submitted: num(a.submitted) ?? undefined,
    to_review: num(a.to_review) ?? undefined,
  });

  router.get('/api/classes/:id/assignments', ...staff, wrap(async (req, res) => {
    const cls = await ownedClass(req, req.params.id);
    if (!cls) return res.status(404).json({ error: 'Class not found' });
    const { rows } = await pool.query(
      `SELECT a.*, $2::text AS class_name,
              (SELECT count(*) FROM class_members m WHERE m.class_id = a.class_id) AS total,
              (SELECT count(*) FROM assignment_submissions s WHERE s.assignment_id = a.id) AS submitted,
              (SELECT count(*) FROM assignment_submissions s WHERE s.assignment_id = a.id AND s.reviewed_at IS NULL) AS to_review
         FROM assignments a WHERE a.class_id = $1
        ORDER BY (a.closed_at IS NOT NULL), a.due_date NULLS LAST, a.created_at DESC`,
      [cls.id, cls.name]
    );
    res.json(rows.map(assignmentOut));
  }));

  router.post('/api/classes/:id/assignments', ...staff, wrap(async (req, res) => {
    const cls = await ownedClass(req, req.params.id);
    if (!cls) return res.status(404).json({ error: 'Class not found' });
    const b = req.body || {};
    const title = cleanText(b.title, 200);
    const prompt = cleanText(b.prompt_text, 4000);
    const level = b.level ? String(b.level).toUpperCase() : cls.level;
    const minutes = Math.round(Number(b.max_minutes) || 2);
    const scale = SCALES.includes(b.evaluation_scale) ? b.evaluation_scale : '100-point';
    const due = parseDueDate(b.due_date);
    if (!title) return res.status(400).json({ error: 'Give the assignment a title' });
    if (!prompt) return res.status(400).json({ error: 'Write the task for students' });
    if (level && !LEVELS.includes(level)) return res.status(400).json({ error: 'Level must be A1–C2' });
    if (minutes < 1 || minutes > 10) return res.status(400).json({ error: 'Speaking time must be 1–10 minutes' });
    if (due === 'invalid') return res.status(400).json({ error: 'Invalid due date' });
    const { rows } = await pool.query(
      `INSERT INTO assignments (instructor_id, class_id, title, prompt_text, level, max_duration_seconds, due_date, evaluation_scale)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING *`,
      [me(req), cls.id, title, prompt, level, minutes * 60, due ?? null, scale]
    );
    res.status(201).json(assignmentOut({ ...rows[0], class_name: cls.name, total: 0, submitted: 0, to_review: 0 }));
  }));

  // One assignment with every student of the class and whether they submitted.
  router.get('/api/assignments/:id', ...staff, wrap(async (req, res) => {
    const a = await ownedAssignment(req, req.params.id);
    if (!a) return res.status(404).json({ error: 'Assignment not found' });
    const { rows } = await pool.query(
      `SELECT u.id AS student_id, u.email,
              s.id AS submission_id, s.submitted_at, s.teacher_score, s.reviewed_at,
              p.overall_score, p.overall_band, p.speaking_duration_seconds
         FROM class_members m
         JOIN users u ON u.id = m.student_id
         LEFT JOIN assignment_submissions s ON s.assignment_id = $1 AND s.student_id = u.id
         LEFT JOIN practice_sessions p ON p.id = s.session_id
        WHERE m.class_id = $2
        ORDER BY (s.id IS NULL), s.submitted_at, u.email`,
      [a.id, a.class_id]
    );
    const roster = rows.map((r) => ({
      student_id: String(r.student_id),
      email: r.email,
      submission_id: r.submission_id ? String(r.submission_id) : null,
      submitted_at: r.submitted_at,
      status: submissionStatus(r, a.due_date),
      ai_score: scoreOf({ ...r, evaluation_scale: a.evaluation_scale }),
      teacher_score: num(r.teacher_score),
      speaking_seconds: num(r.speaking_duration_seconds),
    }));
    const submitted = roster.filter((r) => r.submission_id).length;
    res.json({
      ...assignmentOut({ ...a, total: roster.length, submitted }),
      class_name: a.class_name,
      roster,
    });
  }));

  router.patch('/api/assignments/:id', ...staff, wrap(async (req, res) => {
    const a = await ownedAssignment(req, req.params.id);
    if (!a) return res.status(404).json({ error: 'Assignment not found' });
    const b = req.body || {};
    const title = b.title !== undefined ? cleanText(b.title, 200) : a.title;
    const prompt = b.prompt_text !== undefined ? cleanText(b.prompt_text, 4000) : a.prompt_text;
    const due = parseDueDate(b.due_date);
    if (!title || !prompt) return res.status(400).json({ error: 'Title and task cannot be empty' });
    if (due === 'invalid') return res.status(400).json({ error: 'Invalid due date' });
    const closedAt = b.closed === undefined ? a.closed_at : b.closed ? a.closed_at || new Date() : null;
    const { rows } = await pool.query(
      `UPDATE assignments SET title = $2, prompt_text = $3, due_date = $4, closed_at = $5 WHERE id = $1 RETURNING *`,
      [a.id, title, prompt, due === undefined ? a.due_date : due, closedAt]
    );
    res.json(assignmentOut({ ...rows[0], class_name: a.class_name }));
  }));

  router.delete('/api/assignments/:id', ...staff, wrap(async (req, res) => {
    const a = await ownedAssignment(req, req.params.id);
    if (!a) return res.status(404).json({ error: 'Assignment not found' });
    await pool.query('DELETE FROM assignments WHERE id = $1', [a.id]);
    res.status(204).end();
  }));

  /* ======================= Instructor: reviewing ======================= */

  router.get('/api/review-queue', ...staff, wrap(async (req, res) => {
    const { rows } = await pool.query(
      `SELECT s.id, s.submitted_at, a.id AS assignment_id, a.title, a.due_date, a.evaluation_scale,
              c.id AS class_id, c.name AS class_name, u.email,
              p.overall_score, p.overall_band, p.speaking_duration_seconds
         FROM assignment_submissions s
         JOIN assignments a ON a.id = s.assignment_id
         JOIN classes c ON c.id = a.class_id
         JOIN users u ON u.id = s.student_id
         LEFT JOIN practice_sessions p ON p.id = s.session_id
        WHERE c.instructor_id = $1 AND s.reviewed_at IS NULL
        ORDER BY (CASE WHEN a.evaluation_scale = 'ielts' THEN p.overall_band * 100 / 9 ELSE p.overall_score END) ASC NULLS FIRST,
                 s.submitted_at`,
      [me(req)]
    );
    res.json(rows.map((r) => ({
      id: String(r.id),
      submitted_at: r.submitted_at,
      assignment_id: String(r.assignment_id),
      title: r.title,
      class_id: String(r.class_id),
      class_name: r.class_name,
      email: r.email,
      evaluation_scale: r.evaluation_scale,
      ai_score: scoreOf(r),
      speaking_seconds: num(r.speaking_duration_seconds),
      late: !!(r.due_date && new Date(r.submitted_at) > new Date(r.due_date)),
    })));
  }));

  async function ownedSubmission(req, submissionId) {
    const id = parseId(submissionId);
    if (!id) return null;
    const { rows } = await pool.query(
      `SELECT s.*, a.title, a.prompt_text, a.due_date, a.evaluation_scale, a.max_duration_seconds,
              c.name AS class_name, u.email,
              p.recording_url, p.transcript, p.feedback_summary, p.strengths, p.improvements,
              p.speaking_duration_seconds, p.words_per_minute, p.overall_score, p.overall_band, p.content_score,
              p.fluency_score, p.grammar_score, p.vocabulary_score, p.pronunciation_score
         FROM assignment_submissions s
         JOIN assignments a ON a.id = s.assignment_id
         JOIN classes c ON c.id = a.class_id
         JOIN users u ON u.id = s.student_id
         LEFT JOIN practice_sessions p ON p.id = s.session_id
        WHERE s.id = $1 AND ($2::boolean OR c.instructor_id = $3)`,
      [id, isAdmin(req), me(req)]
    );
    return rows[0] || null;
  }

  const submissionOut = (s) => ({
    id: String(s.id),
    assignment_id: String(s.assignment_id),
    title: s.title,
    prompt_text: s.prompt_text,
    class_name: s.class_name,
    email: s.email,
    submitted_at: s.submitted_at,
    late: !!(s.due_date && new Date(s.submitted_at) > new Date(s.due_date)),
    evaluation_scale: s.evaluation_scale,
    recording_url: s.recording_url || null,
    transcript: s.transcript || '',
    feedback_summary: s.feedback_summary || '',
    strengths: Array.isArray(s.strengths) ? s.strengths : [],
    improvements: Array.isArray(s.improvements) ? s.improvements : [],
    speaking_seconds: num(s.speaking_duration_seconds),
    words_per_minute: num(s.words_per_minute),
    ai_score: scoreOf(s),
    scores: {
      content: num(s.content_score), fluency: num(s.fluency_score), grammar: num(s.grammar_score),
      vocabulary: num(s.vocabulary_score), pronunciation: num(s.pronunciation_score),
    },
    teacher_score: num(s.teacher_score),
    teacher_comment: s.teacher_comment || '',
    reviewed_at: s.reviewed_at,
  });

  router.get('/api/submissions/:id', ...staff, wrap(async (req, res) => {
    const s = await ownedSubmission(req, req.params.id);
    if (!s) return res.status(404).json({ error: 'Submission not found' });
    res.json(submissionOut(s));
  }));

  router.patch('/api/submissions/:id', ...staff, wrap(async (req, res) => {
    const s = await ownedSubmission(req, req.params.id);
    if (!s) return res.status(404).json({ error: 'Submission not found' });
    const max = s.evaluation_scale === 'ielts' ? 9 : 100;
    const score = req.body?.teacher_score;
    const value = score === null || score === '' || score === undefined ? null : Number(score);
    if (value !== null && (!Number.isFinite(value) || value < 0 || value > max)) {
      return res.status(400).json({ error: `Score must be between 0 and ${max}` });
    }
    const comment = cleanText(req.body?.teacher_comment, 4000);
    await pool.query(
      `UPDATE assignment_submissions
          SET teacher_score = $2, teacher_comment = $3, reviewed_at = CURRENT_TIMESTAMP
        WHERE id = $1`,
      [s.id, value, comment || null]
    );
    res.json(submissionOut(await ownedSubmission(req, s.id)));
  }));

  /* ======================= Student ======================= */

  router.post('/api/classes/join', ...student, wrap(async (req, res) => {
    const code = cleanText(req.body?.code, 20).toUpperCase().replace(/[^A-Z0-9]/g, '');
    if (!code) return res.status(400).json({ error: 'Enter the code from your instructor' });
    const { rows } = await pool.query('SELECT * FROM classes WHERE join_code = $1', [code]);
    if (!rows[0]) return res.status(404).json({ error: 'No class found with this code. Check it with your instructor.' });
    await pool.query(
      'INSERT INTO class_members (class_id, student_id) VALUES ($1, $2) ON CONFLICT DO NOTHING',
      [rows[0].id, me(req)]
    );
    res.status(201).json({ id: String(rows[0].id), name: rows[0].name, level: rows[0].level });
  }));

  router.get('/api/my/classes', ...student, wrap(async (req, res) => {
    const { rows } = await pool.query(
      `SELECT c.id, c.name, c.level, m.joined_at,
              COALESCE(NULLIF(u.display_name, ''), u.email) AS instructor,
              (SELECT count(*) FROM class_members x WHERE x.class_id = c.id) AS student_count
         FROM class_members m JOIN classes c ON c.id = m.class_id JOIN users u ON u.id = c.instructor_id
        WHERE m.student_id = $1 ORDER BY m.joined_at`,
      [me(req)]
    );
    res.json(rows.map((r) => ({
      id: String(r.id), name: r.name, level: r.level, joined_at: r.joined_at,
      instructor: r.instructor, student_count: num(r.student_count),
    })));
  }));

  router.delete('/api/my/classes/:id', ...student, wrap(async (req, res) => {
    await pool.query('DELETE FROM class_members WHERE class_id = $1 AND student_id = $2', [parseId(req.params.id), me(req)]);
    res.status(204).end();
  }));

  const MY_ASSIGNMENTS_SQL = `
    SELECT a.*, c.name AS class_name,
           COALESCE(NULLIF(iu.display_name, ''), iu.email) AS teacher,
           s.id AS submission_id, s.submitted_at, s.teacher_score, s.teacher_comment, s.reviewed_at, s.session_id,
           p.overall_score, p.overall_band, p.recording_url, p.feedback_summary
      FROM class_members m
      JOIN classes c ON c.id = m.class_id
      JOIN assignments a ON a.class_id = c.id
      JOIN users iu ON iu.id = c.instructor_id
      LEFT JOIN assignment_submissions s ON s.assignment_id = a.id AND s.student_id = $1
      LEFT JOIN practice_sessions p ON p.id = s.session_id
     WHERE m.student_id = $1 AND (a.closed_at IS NULL OR s.id IS NOT NULL)`;

  const myAssignmentOut = (r) => ({
    ...assignmentOut(r),
    teacher: r.teacher,
    status: r.submission_id ? (r.reviewed_at ? 'graded' : 'submitted') : 'todo',
    overdue: !r.submission_id && !!r.due_date && new Date(r.due_date) < new Date(),
    submitted_at: r.submitted_at,
    session_id: r.session_id ? String(r.session_id) : null,
    recording_url: r.recording_url || null,
    feedback_summary: r.feedback_summary || '',
    ai_score: scoreOf(r),
    teacher_score: num(r.teacher_score),
    teacher_comment: r.teacher_comment || '',
  });

  router.get('/api/my/assignments', ...student, wrap(async (req, res) => {
    const { rows } = await pool.query(`${MY_ASSIGNMENTS_SQL} ORDER BY a.due_date NULLS LAST, a.created_at DESC`, [me(req)]);
    res.json(rows.map(myAssignmentOut));
  }));

  router.get('/api/my/assignments/:id', ...student, wrap(async (req, res) => {
    const { rows } = await pool.query(`${MY_ASSIGNMENTS_SQL} AND a.id = $2`, [me(req), parseId(req.params.id)]);
    if (!rows[0]) return res.status(404).json({ error: 'Assignment not found' });
    res.json(myAssignmentOut(rows[0]));
  }));

  // Hand in a finished practice session as the answer to an assignment (once).
  router.post('/api/my/assignments/:id/submit', ...student, wrap(async (req, res) => {
    const assignmentId = parseId(req.params.id);
    const sessionId = parseId(req.body?.session_id);
    if (!assignmentId || !sessionId) return res.status(400).json({ error: 'Missing assignment or session' });

    const { rows: [a] } = await pool.query(
      `SELECT a.* FROM assignments a JOIN class_members m ON m.class_id = a.class_id
        WHERE a.id = $1 AND m.student_id = $2`,
      [assignmentId, me(req)]
    );
    if (!a) return res.status(404).json({ error: 'Assignment not found' });
    if (a.closed_at) return res.status(409).json({ error: 'This assignment is closed' });

    const { rows: [session] } = await pool.query(
      `SELECT id, status FROM practice_sessions WHERE id = $1 AND user_id = $2`,
      [sessionId, me(req)]
    );
    if (!session) return res.status(404).json({ error: 'Recording not found' });
    if (session.status !== 'completed') return res.status(409).json({ error: 'Finish the recording first' });

    const { rows: [existing] } = await pool.query(
      'SELECT id FROM assignment_submissions WHERE assignment_id = $1 AND student_id = $2',
      [assignmentId, me(req)]
    );
    if (existing) return res.status(409).json({ error: 'You have already submitted this assignment' });

    const { rows: [sub] } = await pool.query(
      `INSERT INTO assignment_submissions (assignment_id, student_id, session_id) VALUES ($1, $2, $3) RETURNING *`,
      [assignmentId, me(req), sessionId]
    );
    res.status(201).json({ id: String(sub.id), submitted_at: sub.submitted_at });
  }));

  /* ======================= Vocabulary progress (words marked as known) ======================= */

  const wordId = (v) => (/^[a-z0-9-]{1,40}$/i.test(String(v || '')) ? String(v) : null);

  router.get('/api/vocabulary/known', requireAuth, wrap(async (req, res) => {
    const { rows } = await pool.query('SELECT word_id FROM user_known_words WHERE user_id = $1', [me(req)]);
    res.json(rows.map((r) => r.word_id));
  }));

  router.put('/api/vocabulary/known/:wordId', requireAuth, wrap(async (req, res) => {
    const id = wordId(req.params.wordId);
    if (!id) return res.status(400).json({ error: 'Invalid word' });
    await pool.query(
      'INSERT INTO user_known_words (user_id, word_id) VALUES ($1, $2) ON CONFLICT DO NOTHING',
      [me(req), id]
    );
    res.status(204).end();
  }));

  router.delete('/api/vocabulary/known/:wordId', requireAuth, wrap(async (req, res) => {
    const id = wordId(req.params.wordId);
    if (!id) return res.status(400).json({ error: 'Invalid word' });
    await pool.query('DELETE FROM user_known_words WHERE user_id = $1 AND word_id = $2', [me(req), id]);
    res.status(204).end();
  }));

  /* ======================= Admin ======================= */

  router.get('/api/admin/users', ...admin, wrap(async (req, res) => {
    const { rows } = await pool.query(
      `SELECT u.id, u.email, u.role, u.created_at, NULLIF(u.display_name, '') AS display_name,
              (SELECT max(p.session_date) FROM practice_sessions p WHERE p.user_id = u.id) AS last_active
         FROM users u ORDER BY u.created_at DESC LIMIT 1000`
    );
    res.json(rows.map((r) => ({
      id: String(r.id), email: r.email, role: r.role, display_name: r.display_name,
      created_at: r.created_at, last_active: r.last_active,
    })));
  }));

  router.patch('/api/admin/users/:id', ...admin, wrap(async (req, res) => {
    const id = parseId(req.params.id);
    const role = String(req.body?.role || '');
    if (!id) return res.status(400).json({ error: 'Invalid user' });
    if (!Object.values(ROLES).includes(role)) return res.status(400).json({ error: 'Unknown role' });
    if (String(id) === String(me(req))) return res.status(400).json({ error: 'You cannot change your own role' });
    const { rows } = await pool.query(
      'UPDATE users SET role = $2 WHERE id = $1 RETURNING id, email, role, created_at',
      [id, role]
    );
    if (!rows[0]) return res.status(404).json({ error: 'User not found' });
    res.json({ ...rows[0], id: String(rows[0].id) });
  }));

  router.get('/api/admin/stats', ...admin, wrap(async (req, res) => {
    const [roles, today, week, minutes, classes] = await Promise.all([
      pool.query('SELECT role, count(*) AS n FROM users GROUP BY role'),
      pool.query(`SELECT count(*) AS n FROM practice_sessions WHERE session_date >= CURRENT_DATE`),
      pool.query(
        `SELECT to_char(d, 'YYYY-MM-DD') AS day, count(p.id) AS n
           FROM generate_series(CURRENT_DATE - 6, CURRENT_DATE, interval '1 day') d
           LEFT JOIN practice_sessions p ON p.session_date::date = d::date
          GROUP BY d ORDER BY d`
      ),
      pool.query(
        `SELECT COALESCE(sum(speaking_duration_seconds), 0) AS s FROM practice_sessions
          WHERE session_date >= date_trunc('month', CURRENT_DATE)`
      ),
      pool.query(
        `SELECT (SELECT count(*) FROM classes) AS classes,
                (SELECT count(*) FROM assignments WHERE class_id IS NOT NULL) AS assignments,
                (SELECT count(*) FROM assignment_submissions) AS submissions`
      ),
    ]);
    const byRole = Object.fromEntries(roles.rows.map((r) => [r.role, num(r.n)]));
    res.json({
      users: {
        total: roles.rows.reduce((sum, r) => sum + num(r.n), 0),
        students: byRole[ROLES.STUDENT] || 0,
        instructors: byRole[ROLES.INSTRUCTOR] || 0,
        admins: byRole[ROLES.ADMIN] || 0,
      },
      sessions_today: num(today.rows[0].n),
      sessions_week: week.rows.map((r) => ({ day: r.day, count: num(r.n) })),
      speaking_minutes_month: Math.round(num(minutes.rows[0].s) / 60),
      classes: num(classes.rows[0].classes),
      assignments: num(classes.rows[0].assignments),
      submissions: num(classes.rows[0].submissions),
      services: {
        database: true,
        speech_recognition: !!(process.env.AZURE_SPEECH_KEY && process.env.AZURE_SPEECH_REGION),
        ai_feedback: !!process.env.GEMINI_API_KEY,
        email: !!process.env.RESEND_API_KEY,
        google_login: !!process.env.GOOGLE_CLIENT_ID,
      },
    });
  }));

  return router;
};

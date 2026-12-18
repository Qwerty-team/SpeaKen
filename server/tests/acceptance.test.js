// Acceptance run: every user story on a real PostgreSQL database created from db/schema.sql.
// Azure and Gemini answers are prepared, so no keys are needed. The database must be EMPTY:
//   psql "$TEST_DATABASE_URL" -f ../db/schema.sql
//   TEST_DATABASE_URL=postgres://... node --test tests/acceptance.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const { call, real, ai } = require('./harness');

const skip = real ? false : 'TEST_DATABASE_URL is not set';
const at = (name, fn) => test(name, { skip }, fn);
const ctx = {};
const password = 'Secret123';
const as = (who) => ({ cookie: `speaken_token=${ctx[who].token}` });
async function signUp(who) {
  const email = `${who}@example.com`;
  const r = await call('POST', '/api/auth/register', { body: { email, password } });
  assert.equal(r.status, 201);
  ctx[who] = { id: r.body.user.id, email, token: r.cookies.speaken_token.value };
}
const form = (data) => ({
  headers: { 'content-type': 'multipart/form-data; boundary=XX' },
  body: Buffer.from(`--XX\r\nContent-Disposition: form-data; name="file"; filename="a.webm"\r\nContent-Type: video/webm\r\n\r\n${data}\r\n--XX--\r\n`),
});
const TALK = Array(120).fill('word').join(' ');

// The same steps as the client: create a session, upload, analyse, save.
async function practise(who, scale) {
  const s = await call('POST', '/api/sessions', { ...as(who), body: { topic: 'My hometown', category: 'Travel', status: 'research', speaking_time_limit: 1, evaluation_scale: scale } });
  assert.equal(s.status, 201);
  const up = await call('POST', '/api/upload', { ...form(`voice ${who} ${scale}`), cookie: as(who).cookie });
  assert.equal(up.status, 201);
  const r = await call('POST', '/api/functions/analyzePresentation', { ...as(who), body: { audio_url: up.body.file_url, topic: 'My hometown', speaking_duration_seconds: 60, evaluation_scale: scale } });
  assert.equal(r.status, 200);
  const e = r.body;
  const saved = await call('PATCH', `/api/sessions/${s.body.id}`, { ...as(who), body: { ...e, status: 'completed', recording_url: up.body.file_url } });
  assert.equal(saved.status, 200);
  return { id: s.body.id, url: up.body.file_url, evaluation: e, saved: saved.body };
}

test.after(() => {
  for (const r of [ctx.talk, ctx.ielts]) if (r) fs.rmSync(path.join(__dirname, '..', r.url), { force: true });
  return real?.end();
});

at('AT-01 US-01: a new user registers; a wrong or used e-mail is refused', async () => {
  for (const who of ['student', 'other', 'teacher', 'admin']) await signUp(who);
  const again = await call('POST', '/api/auth/register', { body: { email: 'student@example.com', password } });
  assert.equal(again.status, 409);
  assert.equal((await call('POST', '/api/auth/register', { body: { email: 'wrong', password } })).status, 400);
});
at('AT-02 US-02: login works, a wrong password and a missing session are refused', async () => {
  const ok = await call('POST', '/api/auth/login', { body: { email: 'student@example.com', password } });
  assert.equal(ok.status, 200);
  ctx.student.token = ok.cookies.speaken_token.value;
  assert.equal((await call('GET', '/api/auth/me', as('student'))).body.email, 'student@example.com');
  assert.equal((await call('POST', '/api/auth/login', { body: { email: 'student@example.com', password: 'Wrong1234' } })).status, 401);
  assert.equal((await call('GET', '/api/sessions')).status, 401);
});
at('AT-04 US-04: a topic with the chosen category and level is returned', async () => {
  await real.query(`INSERT INTO topics (title, category, difficulty) VALUES ('My hometown', 'Travel', 'beginner'), ('Job interview', 'Business', 'advanced')`);
  const r = await call('POST', '/api/functions/generateTopic', { ...as('student'), body: { category: 'Business', difficulty: 'advanced' } });
  assert.equal(r.body.topic, 'Job interview');
  assert.equal((await call('GET', '/api/v1/topics')).body.length, 2);
});
at('AT-05 US-05, US-08, US-10: a talk is recorded, analysed and saved with feedback and pace', async () => {
  ai.azure = async () => ({ transcript: TALK, averages: { fluencyScore: 80, pronunciationScore: 90 } });
  ai.gemini = () => ({ text: JSON.stringify({ content_score: 18, grammar_score: 16, vocabulary_score: 17, feedback_summary: 'Clear talk.',
    improvements: ['Use linking words.'], grammar: [{ original: 'I goes', correction: 'I go', explanation: 'Agreement' }] }) });
  ctx.talk = await practise('student', '100-point');
  assert.equal(ctx.talk.saved.overall_score, 71);
  assert.equal(ctx.talk.saved.words_per_minute, 120);
  assert.equal(ctx.talk.evaluation.grammar[0].correction, 'I go');
  const empty = await call('POST', '/api/upload', { ...form(''), cookie: as('student').cookie });
  assert.equal(empty.status, 400);
});
at('AT-09 US-09: the IELTS scale gives a pronunciation band', async () => {
  ai.gemini = () => ({ text: JSON.stringify({ ielts: { fluency_and_coherence: { band: 6.5 }, lexical_resource: { band: 6 }, grammatical_range_and_accuracy: { band: 6 }, pronunciation: { band: 7 } } }) });
  ctx.ielts = await practise('student', 'ielts');
  assert.equal(ctx.ielts.saved.pronunciation_score, 7);
  assert.equal(ctx.ielts.saved.overall_band, 6.5);
});
at('AT-11 US-11: the student sees own sessions only', async () => {
  const mine = await call('GET', '/api/sessions', { ...as('student'), query: { status: 'completed' } });
  assert.equal(mine.body.length, 2);
  assert.equal((await call('GET', '/api/sessions', as('other'))).body.length, 0);
  assert.equal((await call('GET', `/api/sessions/${ctx.talk.id}`, as('other'))).status, 404);
});
at('AT-07 US-07: a known word is saved and can be removed', async () => {
  await call('PUT', '/api/vocabulary/known/a1-people-1', as('student'));
  assert.deepEqual((await call('GET', '/api/vocabulary/known', as('student'))).body, ['a1-people-1']);
  await call('DELETE', '/api/vocabulary/known/a1-people-1', as('student'));
  assert.deepEqual((await call('GET', '/api/vocabulary/known', as('student'))).body, []);
});
at('AT-06 US-06: the instructor creates a class and the student joins with the code', async () => {
  await real.query(`UPDATE users SET role = 'SYSTEM_ADMINISTRATOR' WHERE id = $1`, [ctx.admin.id]);
  const role = await call('PATCH', `/api/admin/users/${ctx.teacher.id}`, { ...as('admin'), body: { role: 'INSTRUCTOR' } });
  assert.equal(role.status, 200);
  const c = await call('POST', '/api/classes', { ...as('teacher'), body: { name: 'English B1', level: 'B1' } });
  assert.equal(c.status, 201);
  ctx.cls = c.body;
  assert.equal((await call('POST', '/api/classes/join', { ...as('student'), body: { code: 'WRONG9' } })).status, 404);
  assert.equal((await call('POST', '/api/classes/join', { ...as('student'), body: { code: c.body.join_code.toLowerCase() } })).status, 201);
  assert.equal((await call('GET', '/api/my/classes', as('student'))).body[0].name, 'English B1');
  assert.equal((await call('GET', `/api/classes/${c.body.id}/students`, as('teacher'))).body[0].email, 'student@example.com');
  assert.equal((await call('POST', '/api/classes', { ...as('student'), body: { name: 'X' } })).status, 403);
});
at('AT-12 US-12: the assignment reaches the student and is submitted once', async () => {
  const a = await call('POST', `/api/classes/${ctx.cls.id}/assignments`, { ...as('teacher'), body: { title: 'My hometown', prompt_text: 'Describe it.', max_minutes: 2, due_date: '2099-12-20' } });
  assert.equal(a.status, 201);
  ctx.assignment = a.body;
  assert.equal((await call('GET', '/api/my/assignments', as('student'))).body[0].status, 'todo');
  const submit = () => call('POST', `/api/my/assignments/${a.body.id}/submit`, { ...as('student'), body: { session_id: Number(ctx.talk.id) } });
  const first = await submit();
  assert.equal(first.status, 201);
  ctx.submission = first.body.id;
  assert.equal((await submit()).status, 409);
});
at('AT-13 US-13: the instructor sees the talk, the transcript and the scores', async () => {
  assert.equal((await call('GET', '/api/review-queue', as('teacher'))).body.length, 1);
  const s = (await call('GET', `/api/submissions/${ctx.submission}`, as('teacher'))).body;
  assert.deepEqual([s.ai_score, s.words_per_minute, s.recording_url, s.transcript], [71, 120, ctx.talk.url, TALK]);
});
at('AT-16 Privacy: only the author and the instructor can open the recording', async () => {
  assert.equal((await call('GET', ctx.talk.url)).status, 401);
  assert.ok((await call('GET', ctx.talk.url, as('student'))).file);
  assert.ok((await call('GET', ctx.talk.url, as('teacher'))).file);
  assert.equal((await call('GET', ctx.talk.url, as('other'))).status, 404);
  assert.equal((await call('GET', ctx.ielts.url, as('teacher'))).status, 404); // free practice was not submitted
  // Writing a foreign address into an own session does not give access.
  const own = await call('POST', '/api/sessions', { ...as('other'), body: { topic: 'X', recording_url: ctx.talk.url } });
  assert.equal(own.status, 201);
  assert.equal((await call('GET', ctx.talk.url, as('other'))).status, 404);
});
at('AT-14 US-14: the teacher score is saved and the student sees both scores', async () => {
  const bad = await call('PATCH', `/api/submissions/${ctx.submission}`, { ...as('teacher'), body: { teacher_score: 101 } });
  assert.equal(bad.status, 400);
  await call('PATCH', `/api/submissions/${ctx.submission}`, { ...as('teacher'), body: { teacher_score: 78, teacher_comment: 'Good structure' } });
  const seen = (await call('GET', `/api/my/assignments/${ctx.assignment.id}`, as('student'))).body;
  assert.deepEqual([seen.status, seen.ai_score, seen.teacher_score, seen.teacher_comment], ['graded', 71, 78, 'Good structure']);
});
at('AT-15 US-15: the class results are exported to CSV', async () => {
  const r = await call('GET', `/api/classes/${ctx.cls.id}/export`, as('teacher'));
  assert.equal(r.status, 200);
  const rows = r.body.trim().split('\r\n');
  assert.equal(rows.length, 2);
  assert.match(rows[1], /student@example\.com,My hometown,reviewed,.*,60,120,100-point,71,78,Good structure$/);
  assert.equal((await call('GET', `/api/classes/${ctx.cls.id}/export`, as('student'))).status, 403);
});
at('AT-17 Password reset: the link works once and the new password is accepted', async () => {
  const crypto = require('crypto');
  const token = crypto.randomBytes(32).toString('hex');
  await real.query(`INSERT INTO password_reset_tokens (user_id, token_hash, expires_at) VALUES ($1, $2, NOW() + INTERVAL '30 minutes')`,
    [ctx.other.id, crypto.createHash('sha256').update(token).digest('hex')]);
  const reset = () => call('POST', '/api/auth/reset-password', { body: { token, password: 'NewSecret1' } });
  assert.equal((await reset()).status, 200);
  assert.equal((await reset()).status, 400);
  assert.equal((await call('POST', '/api/auth/login', { body: { email: 'other@example.com', password: 'NewSecret1' } })).status, 200);
  assert.equal((await call('GET', '/api/admin/stats', as('admin'))).body.users.total, 4);
});

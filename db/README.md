# SpeaKen database

PostgreSQL 13 or later. `schema.sql` matches the server code, can be run many times and also upgrades an older SpeaKen database.

```
psql "$DATABASE_URL" -f db/schema.sql
psql "$DATABASE_URL" -f db/seed.sql    # starter topics
```

## Tables

| Table | Purpose |
|---|---|
| `users` | Accounts, password hashes, roles and profile data |
| `email_verification_tokens` | Hashes of e-mail confirmation links |
| `password_reset_tokens` | Hashes of password reset links with expiry time |
| `topics` | Speaking topics with level, reading text, key facts and vocabulary |
| `practice_sessions` | One attempt: recording, transcript, scores, words per minute, feedback |
| `user_known_words` | Words that a student marked as known |
| `classes` | Classes of instructors with a unique join code |
| `class_members` | Students of a class |
| `assignments` | Speaking tasks for a class |
| `assignment_submissions` | Submitted practice sessions with the teacher's score and comment |

## Integrity rules

- Deleting a user deletes the user's sessions, classes, memberships, words and tokens (`ON DELETE CASCADE`).
- Deleting a topic or a session keeps the linked session or submission and clears the link (`ON DELETE SET NULL`).
- E-mail, username and class code are unique.

An older database may also contain `audio_recordings`, `manual_feedback`, `student_analytics`, `refresh_tokens`, `user_settings` and `word_feedback`. The server does not use them.

## Tests

`server/tests/acceptance.test.js` checks every user story on an empty database created from `schema.sql`.

# SpeaKen — Entity-Relationship Diagram

The diagram shows all tables of the SpeaKen PostgreSQL database, their columns and the relationships between them.
It is generated from [`db/schema.sql`](../db/schema.sql). PK = primary key, FK = foreign key, UK = unique.

![SpeaKen ERD](erd.png)

High-resolution vector version: [erd.svg](erd.svg).

## Diagram source (Mermaid)

GitHub draws this block as a diagram automatically.

```mermaid
erDiagram
  users ||--o{ practice_sessions : "records"
  topics |o--o{ practice_sessions : "is used in"
  users ||--o{ user_known_words : "learns"
  users ||--o{ password_reset_tokens : "resets password"
  users ||--o{ email_verification_tokens : "confirms e-mail"
  users ||--o{ classes : "teaches"
  classes ||--o{ class_members : "has"
  users ||--o{ class_members : "joins"
  classes ||--o{ assignments : "receives"
  users ||--o{ assignments : "creates"
  assignments ||--o{ assignment_submissions : "collects"
  users ||--o{ assignment_submissions : "submits"
  practice_sessions |o--o{ assignment_submissions : "is handed in as"

  users {
    bigint id PK
    varchar username UK
    varchar email UK
    varchar password_hash "bcrypt hash only"
    varchar role "STUDENT / INSTRUCTOR / SYSTEM_ADMINISTRATOR"
    boolean email_verified
    timestamptz email_verified_at
    varchar display_name
    varchar full_name
    text bio
    text avatar_url
    varchar language
    timestamp created_at
  }
  topics {
    bigint id PK
    varchar title
    varchar category
    varchar difficulty
    text description
    text reading_text
    jsonb key_facts
    jsonb vocabulary
    timestamp created_at
  }
  practice_sessions {
    bigint id PK
    bigint user_id FK
    bigint topic_id FK "nullable"
    timestamp session_date
    varchar status "research / presentation / completed"
    varchar topic
    text topic_guidance
    varchar language
    varchar category
    varchar difficulty
    int research_duration_seconds
    int speaking_time_limit
    int speaking_duration_seconds
    text recording_url
    text transcript
    varchar evaluation_scale "100-point / ielts"
    numeric overall_score "0-100"
    numeric overall_band "0-9"
    numeric content_score
    numeric fluency_score
    numeric grammar_score
    numeric vocabulary_score
    numeric pronunciation_score
    int words_per_minute
    text feedback_summary
    jsonb strengths
    jsonb improvements
    text filler_words_notes
    timestamp updated_at
  }
  user_known_words {
    bigint user_id PK, FK
    varchar word_id PK "e.g. en-a1-2"
    timestamp created_at
  }
  password_reset_tokens {
    bigint id PK
    bigint user_id FK
    varchar token_hash UK
    timestamptz expires_at
    timestamptz used_at
    timestamptz created_at
  }
  email_verification_tokens {
    bigint id PK
    bigint user_id FK
    varchar token_hash UK
    timestamptz expires_at
    timestamptz created_at
  }
  classes {
    bigint id PK
    bigint instructor_id FK
    varchar name
    varchar level "A1-C2"
    varchar join_code UK
    timestamp created_at
  }
  class_members {
    bigint class_id PK, FK
    bigint student_id PK, FK
    timestamp joined_at
  }
  assignments {
    bigint id PK
    bigint instructor_id FK
    bigint class_id FK
    varchar title
    text prompt_text
    varchar level
    int max_duration_seconds
    timestamp due_date
    varchar evaluation_scale
    timestamp closed_at "NULL = open"
    timestamp created_at
  }
  assignment_submissions {
    bigint id PK
    bigint assignment_id FK
    bigint student_id FK
    bigint session_id FK "nullable"
    timestamp submitted_at
    numeric teacher_score
    text teacher_comment
    timestamp reviewed_at
  }
```

## Notes about the entities

| Entity | Comment |
|---|---|
| users | All roles in one table. `role` is STUDENT, INSTRUCTOR or SYSTEM_ADMINISTRATOR. Only a bcrypt hash of the password is stored. |
| topics | Speaking topics with category and difficulty. Key facts and vocabulary are stored as JSON lists. |
| practice_sessions | The central entity: one row is one attempt with the recording, transcript, scores, words per minute and feedback. A session has either `overall_score` (0–100) or `overall_band` (0–9), depending on `evaluation_scale`. |
| user_known_words | Words a student marked as known. The words themselves live in the client code (`client/src/data/vocabulary.js`). |
| password_reset_tokens, email_verification_tokens | Only a hash of each token is stored, with its expiry time. |
| classes | A group of one instructor. `join_code` is unique; students use it to join. |
| class_members | Many-to-many link between students and classes. The composite key prevents joining twice. |
| assignments | A speaking task for one class. A filled `closed_at` means the task no longer accepts work. |
| assignment_submissions | Links an assignment to a finished practice session, so homework uses the same recording and analysis as free practice. The teacher's score is stored apart from the automatic score. |

## Integrity rules

- Deleting a user deletes their sessions, classes, memberships and submissions (`ON DELETE CASCADE`).
- Deleting a topic or a session keeps the linked session or submission and clears the link (`ON DELETE SET NULL`).
- `users.email`, `users.username` and `classes.join_code` are unique.

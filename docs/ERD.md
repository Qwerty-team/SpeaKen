# SpeaKen — Entity-Relationship Diagram

The diagram shows all 18 tables of the SpeaKen PostgreSQL database (`public` schema), their columns and the relationships between them.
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
  users ||--o{ refresh_tokens : "holds session"
  users ||--o{ classes : "teaches"
  classes ||--o{ class_members : "has"
  users ||--o{ class_members : "joins"
  classes ||--o{ assignments : "receives"
  users ||--o{ assignments : "creates"
  assignments ||--o{ assignment_submissions : "collects"
  users ||--o{ assignment_submissions : "submits"
  practice_sessions |o--o{ assignment_submissions : "is handed in as"
  practice_sessions ||--o{ audio_recordings : "records"
  audio_recordings ||--o{ ai_feedback : "evaluated by"
  audio_recordings |o--o{ assignment_submissions : "attaches"
  assignment_submissions ||--o{ manual_feedback : "receives"
  users |o--o{ manual_feedback : "reviews"
  vocabulary_collections ||--o{ vocabulary_words : "contains"
  users ||--o{ student_analytics : "tracks"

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
  refresh_tokens {
    bigint id PK
    bigint user_id FK
    varchar token
    timestamp expires_at
    timestamp created_at
  }
  email_verification_tokens {
    bigint id PK
    bigint user_id FK
    varchar token_hash UK
    timestamptz expires_at
    timestamptz created_at
  }
  password_reset_tokens {
    bigint id PK
    bigint user_id FK
    varchar token_hash UK
    timestamptz expires_at
    timestamptz used_at
    timestamptz created_at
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
    text feedback
    text feedback_summary
    jsonb strengths
    jsonb improvements
    text filler_words_notes
    timestamp updated_at
  }
  audio_recordings {
    bigint id PK
    bigint session_id FK "nullable"
    varchar audio_url
    text transcript
    int wpm_rate
    int grammar_score
    int pronunciation_score
    jsonb ai_feedback_json
    timestamp created_at
  }
  ai_feedback {
    bigint id PK
    bigint audio_recording_id FK
    text transcript
    numeric azure_pronunciation_score
    numeric azure_accuracy_score
    numeric azure_fluency_score
    numeric azure_completeness_score
    numeric gemini_grammar_score
    numeric gemini_vocabulary_score
    numeric gemini_content_score
    text gemini_feedback
    text final_feedback
    timestamp created_at
  }
  vocabulary_collections {
    bigint id PK
    varchar title
    text description
    varchar season
    varchar level
    timestamp created_at
  }
  vocabulary_words {
    bigint id PK
    bigint collection_id FK
    varchar word
    text definition
    text example_sentence
    text pronunciation
    timestamp created_at
  }
  user_known_words {
    bigint user_id PK, FK
    varchar word_id PK "e.g. en-a1-2"
    timestamp created_at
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
    bigint audio_recording_id FK "nullable"
    timestamp submitted_at
    numeric teacher_score
    text teacher_comment
    timestamp reviewed_at
  }
  manual_feedback {
    bigint id PK
    bigint submission_id FK
    bigint instructor_id FK "nullable"
    text comment_text
    timestamp created_at
  }
  student_analytics {
    bigint id PK
    bigint student_id FK
    numeric avg_grammar_score
    numeric avg_pronunciation_score
    int avg_wpm
    int total_practice_minutes
    date recorded_date
  }
  video_advertisements {
    bigint id PK
    varchar title
    text description
    text video_url
    text thumbnail_url
    boolean is_active
    timestamp start_date
    timestamp end_date
    timestamp created_at
  }
```

## Notes about the entities

| Entity | Comment |
|---|---|
| users | All roles in one table. `role` is STUDENT, INSTRUCTOR or SYSTEM_ADMINISTRATOR. Only a password hash is stored. |
| refresh_tokens | Refresh tokens used to renew sessions. |
| email_verification_tokens, password_reset_tokens | Only token hashes are stored, along with expiry timestamps. |
| topics | Speaking topics with category, difficulty, reading text, key facts and vocabulary. |
| practice_sessions | Central practice entity: one row is one attempt with recording metadata, transcript, scores, WPM and feedback. |
| audio_recordings | Stored audio records linked to practice sessions, including WPM, scores and AI feedback JSON. |
| ai_feedback | Detailed pronunciation (Azure) and content/grammar (Gemini) evaluation per audio recording. |
| vocabulary_collections, vocabulary_words | Curated vocabulary sets and individual words with definitions, examples and pronunciations. |
| user_known_words | Words a student marked as known. |
| classes | A group owned by one instructor with a unique `join_code`. |
| class_members | Many-to-many link between students and classes. |
| assignments | Speaking tasks assigned to a class. Non-null `closed_at` closes submissions. |
| assignment_submissions | Links an assignment submission to a student, optional practice session, optional audio recording and instructor review fields. |
| manual_feedback | Written instructor comments attached to an assignment submission. |
| student_analytics | Aggregated student progress snapshots over time. |
| video_advertisements | Promotional/tutorial video entries with active status and date range. |

## Integrity rules

- Deleting a user cascades to their tokens, sessions, memberships, submissions and analytics (`ON DELETE CASCADE`).
- Deleting a topic clears `practice_sessions.topic_id`; deleting a session clears `assignment_submissions.session_id`; deleting an audio recording clears `assignment_submissions.audio_recording_id` (`ON DELETE SET NULL`).
- Deleting an instructor on `manual_feedback` sets `instructor_id` to `NULL` (`ON DELETE SET NULL`).
- `users.email`, `users.username` and `classes.join_code` are unique.

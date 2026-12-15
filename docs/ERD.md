# SpeaKen entity relationships

```mermaid
erDiagram
  users ||--o{ practice_sessions : records
  topics |o--o{ practice_sessions : "is used in"
  users ||--o{ user_known_words : learns
  users ||--o{ password_reset_tokens : resets
  users ||--o{ email_verification_tokens : confirms
  users ||--o{ classes : teaches
  classes ||--o{ class_members : has
  users ||--o{ class_members : joins
  classes ||--o{ assignments : receives
  assignments ||--o{ assignment_submissions : collects
  users ||--o{ assignment_submissions : submits
  practice_sessions |o--o{ assignment_submissions : "is handed in as"
```

The columns are defined in [`db/schema.sql`](../db/schema.sql).

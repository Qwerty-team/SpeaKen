# SpeaKen — Software Requirements Specification (SRS)

**Version:** 1.2  
**Review date:** 2026-12-05  
**Team:** QWERTY  
**Product:** AI-assisted English speaking practice platform  
**Production frontend:** https://speakken.netlify.app/

> This SRS distinguishes source-code presence from acceptance criteria verified in production. A route or source file alone is not proof that a user-facing feature works. Statuses are aligned with [MVP3 production test cases](docs/qa/test-cases.md) and current GitHub defect records.

## 1. Purpose and scope

SpeaKen helps English learners practise speaking, submit audio, and review transcript-based language feedback and speech assessment. The MVP3 Beta target is the student journey: account access, topic selection, recording/session workflow, analysis, and progress review.

The repository contains React/Vite deployment references, a Node.js/Express backend, PostgreSQL integration, Azure AI Speech code, and Gemini feedback code. The initial production login run returned to Login after briefly showing Main Page. On 2026-12-05, the user reported that a subsequent retest confirmed the application and login flow now work correctly; TC-04 is recorded as PASS (user-reported retest). AI feedback issue #13 is closed in GitHub, but TC-10 still requires production retest evidence.

## 2. Actors and release scope

| Actor | Intended responsibility | Current release status |
|---|---|---|
| Student | Register/login, choose topics, practise speaking, review results and progress | Primary Beta actor; end-to-end flow not yet accepted |
| Instructor | Create assignments, review submissions, provide feedback | Deferred from student Beta acceptance |
| Administrator | Manage users, logs and service configuration | Operational responsibility; no verified admin UI |

## 3. Functional requirements and implementation status

**Status definitions:** Done = acceptance criteria implemented and verified with evidence; Partial = some source functionality exists but full acceptance is not verified or a defect remains; Deferred = outside current student Beta scope; Not verified = evidence is insufficient.

| ID | Requirement | Priority | Status | Evidence / gap |
|---|---|---|---|---|
| US-01 | Student registration | Must | Partial | TC-01 reported PASS; invalid/duplicate and email verification cases remain untested. |
| US-02 | Secure login and persistent session | Must | Partial | HTTP-only JWT cookie and /api/auth/me exist in source. TC-04 PASS on user-reported retest; TC-16 session refresh remains NOT RUN. |
| US-03 | Microphone setup and test | Should | Not verified | No current production acceptance evidence. |
| US-04 | Browse/select speaking topics | Must | Partial | Topic API routes exist; production test remains NOT RUN. |
| US-05 | Record and submit audio | Must | Partial | Session/analysis code exists; production recording/submission test remains NOT RUN. |
| US-06 | Live transcript preview | Should | Not verified | Azure recognition code exists; real-time frontend preview is not verified. |
| US-07 | Play back submitted recording | Should | Not verified | No current test evidence. |
| US-08 | Grammar and vocabulary feedback | Must | Partial | Gemini integration code exists. Issue #13 is closed in GitHub, but TC-10 production retest evidence is not recorded. |
| US-09 | Pronunciation assessment | Must | Partial | Azure assessment code exists; production result and display are not verified. |
| US-10 | Fluency and speaking pace metrics | Should | Partial | Backend fields/code appear present; production metric correctness is not verified. |
| US-11 | Historical progress dashboard | Could | Not verified | No current MVP3 production evidence. |
| US-12 | Instructor creates speaking assignment | Should | Deferred | Outside student Beta acceptance gate. |
| US-13 | Instructor reviews student submissions | Should | Deferred | Outside current student Beta acceptance gate. |
| US-14 | Instructor manually overrides feedback | Could | Deferred | Outside current student Beta acceptance gate. |
| US-15 | Export class analytics | Won't for v1 | Deferred | Excluded from first release; a user-level CSV route does not prove class analytics. |

## 4. Non-functional requirements

| ID | Requirement | Verification method | Status |
|---|---|---|---|
| NFR-01 | API and AI response-time targets | Measure representative endpoints/audio lengths in production | Not verified |
| NFR-02 | Secure transport, cookie settings, password handling, secrets and audio-data protection | Configuration/code review plus security tests | Partial — password hashing and JWT cookie are present in source; full controls are unverified |
| NFR-03 | Usability and accessibility | Keyboard, contrast, screen-reader and task-completion checks | Not verified |
| NFR-04 | Availability target | Hosting uptime evidence over an agreed period | Not verified |
| NFR-05 | Concurrent-user capacity | Repeatable load test with documented workload/results | Not verified |

Do not claim latency, uptime, encryption-at-rest, WCAG, or concurrent-user guarantees without measured evidence.

## 5. Architecture and dependencies

- **Frontend:** React/Vite; production frontend hosted on Netlify.
- **Backend:** Node.js/Express; source entry point: `server/server.js`.
- **Database:** PostgreSQL via `pg`.
- **Authentication:** bcrypt password hashing, JWT, HTTP-only `speaken_token` cookie.
- **Speech processing:** Azure AI Speech integration code in `server/azureSpeech.js`; FFmpeg is used for audio conversion.
- **Language feedback:** Gemini integration code in `server/geminiFeedback.js`.
- **Hosting:** Netlify frontend; Render is the intended backend host, but the exact production API URL/live backend health were not confirmed in this review.

See [architecture](docs/architecture.md), [API reference](docs/API.md), and [deployment guide](docs/DEPLOY.md).

## 6. API surface

Routes found in source are inventoried in [docs/API.md](docs/API.md). This is a source review, not a generated OpenAPI contract or proof that every route is reachable in production. Verify request/response schemas and authentication against the deployed backend.

## 7. Constraints and assumptions

- Azure Speech, Gemini, PostgreSQL, and JWT credentials must be configured as deployment environment variables.
- Audio analysis depends on external AI providers and FFmpeg being available in the backend runtime.
- Current Azure speech recognition configuration uses `en-US`; other locales are not confirmed.
- The frontend source is not present in the repository root tree reviewed for this SRS. Confirm its canonical source location before documenting frontend installation steps.
- Never include passwords, JWTs, cookie values, or API secrets in QA evidence.

## 8. MVP3 Beta acceptance gate

The Beta is not release-approved until:
1. TC-04 login and TC-16 refresh/session behavior pass on production.
2. A student completes topic selection, recording submission, analysis, and result review.
3. All Critical/Major defects are fixed or explicitly accepted by the team. Issue #13 is currently **closed in GitHub**, but TC-10 must still be retested and evidenced; the login defect is tracked separately as issue #12.
4. All test cases are executed or individually justified as blocked/deferred, with dated evidence.
5. Production backend URL, environment configuration, API documentation, and README setup instructions are confirmed.
6. A reviewed Beta tag and release notes are published only after the gate is met.

**Current assessment (2026-12-05):** The available QA record shows TC-01 PASS, TC-04 PASS (user-reported retest), and 14 NOT RUN. Issue #12 was closed following the user's confirmation that login works; technical fix evidence should be linked. Issue #13 is closed in GitHub but its production retest is not evidenced in the QA log. The Beta is **not yet fully QA-approved**.

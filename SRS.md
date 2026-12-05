# SpeaKen — Software Requirements Specification (SRS)

**Version:** 1.1  
**Review date:** 2026-12-05  
**Team:** QWERTY  
**Product:** AI-assisted English speaking practice platform  
**Production frontend:** https://speakken.netlify.app/

> This SRS distinguishes implemented source code from features verified in production. A route or source file is not proof that the complete user-facing acceptance criterion works. Statuses below are based on repository inspection and the production QA results recorded in [MVP3 test cases](docs/qa/test-cases.md).

## 1. Purpose and scope

SpeaKen helps English learners practise speaking, submit audio, and review transcript-based language feedback and speech assessment. The current Beta target is the student practice flow: account access, topic selection, recording/session workflow, analysis, and progress review.

The repository contains a React/Vite frontend deployment, a Node.js/Express backend, PostgreSQL integration, Azure AI Speech code, and Gemini feedback code. The production student journey is not yet accepted: the reported login flow returns to Login, and AI feedback display is tracked as open issue #13.

## 2. Actors and release scope

| Actor | Intended responsibility | Current release status |
|---|---|---|
| Student | Register/login, choose topics, practise speaking, review results and progress | Primary Beta actor; end-to-end flow not yet stable |
| Instructor | Create assignments, review submissions, provide feedback | Future/partial scope; not accepted for Beta |
| Administrator | Manage users, logs and service configuration | Operational responsibility; no verified admin UI |

## 3. Functional requirements and implementation status

**Status definitions:**  
- **Done:** acceptance criteria implemented and successfully verified with evidence.  
- **Partial:** some source functionality or a limited test exists, but the complete acceptance criteria are not verified or a defect remains.  
- **Deferred:** explicitly outside the current student Beta scope.  
- **Not verified:** repository evidence is insufficient to classify implementation; do not present as complete.

| ID | Requirement | Priority | Status | Evidence / gap |
|---|---|---|---|---|
| US-01 | Student registration | Must | Partial | Registration endpoint exists; TC-01 was reported PASS. Email verification and invalid/duplicate cases still need production tests. |
| US-02 | Secure login and persistent authenticated session | Must | Partial | Login sets an HTTP-only JWT cookie and /api/auth/me exists. TC-04 failed: Main Page appeared briefly, then Login returned. |
| US-03 | Microphone setup and test | Should | Not verified | No current production evidence for the full microphone setup acceptance criteria. |
| US-04 | Browse/select speaking topics | Must | Partial | Topic API routes exist; production acceptance test remains NOT RUN. |
| US-05 | Record and submit audio | Must | Partial | Session and analysis workflow code exists; production recording/submission test remains NOT RUN. |
| US-06 | Live transcript preview | Should | Not verified | Azure recognition code exists in backend; real-time frontend preview is not verified. |
| US-07 | Play back submitted recording | Should | Not verified | No current test evidence. |
| US-08 | Grammar and vocabulary feedback | Must | Partial | Gemini feedback integration code exists; user-facing feedback display is tracked by open issue #13. |
| US-09 | Pronunciation assessment | Must | Partial | Azure AI Speech pronunciation assessment code exists; production result and display are not verified. |
| US-10 | Fluency and speaking pace metrics | Should | Partial | Azure fluency data and feedback fields appear in backend code; production metric correctness is not verified. |
| US-11 | Historical progress dashboard | Could | Not verified | Prior QA notes are not sufficient evidence for MVP3 production acceptance. |
| US-12 | Instructor creates speaking assignment | Should | Deferred | Not part of the student-focused Beta acceptance gate; requires separate instructor-flow implementation and tests. |
| US-13 | Instructor reviews student submissions | Should | Deferred | Not part of the current student Beta acceptance gate. |
| US-14 | Instructor manually overrides feedback | Could | Deferred | Not part of the current student Beta acceptance gate. |
| US-15 | Export class analytics | Won't for v1 | Deferred | Excluded from first release. A user-level CSV route in source does not establish instructor class-export acceptance. |

## 4. Non-functional requirements

| ID | Requirement | Verification method | Status |
|---|---|---|---|
| NFR-01 | API and AI analysis response-time targets | Measure representative endpoints and audio lengths in production | Not verified |
| NFR-02 | Secure transport, cookie settings, password handling, secrets and audio-data protection | Configuration/code review plus security tests | Partial — JWT cookie and password hashing are present in source; full controls are not verified |
| NFR-03 | Usability and accessibility | Keyboard, contrast, screen-reader and task-completion checks | Not verified |
| NFR-04 | Availability target | Hosting uptime evidence over an agreed measurement period | Not verified |
| NFR-05 | Concurrent-user capacity | Repeatable load test with documented workload and results | Not verified |

Do not claim specific latency, uptime, encryption-at-rest, WCAG, or concurrent-user guarantees without measured evidence. Any numeric target in an earlier draft is a target, not a verified result.

## 5. Architecture and external dependencies

- **Frontend:** React/Vite; production frontend hosted at Netlify.
- **Backend:** Node.js/Express; repository server entry point is `server/server.js`.
- **Database:** PostgreSQL via `pg`.
- **Authentication:** bcrypt password hashing, JWT, HTTP-only `speaken_token` cookie.
- **Speech processing:** Azure AI Speech integration code in `server/azureSpeech.js`; audio conversion uses FFmpeg.
- **Language feedback:** Gemini integration code in `server/geminiFeedback.js`.
- **Hosting:** frontend Netlify; backend deployment is intended for Render, but the exact production API URL and live backend health are not confirmed in this review.

See [architecture](docs/architecture.md), [API reference](docs/API.md), and [deployment guide](docs/DEPLOY.md).

## 6. API surface observed in source

The current source routes are documented in [docs/API.md](docs/API.md). These are source-code observations, not a guarantee that every route is reachable in production. API contracts, authentication requirements, request/response examples, and error behavior should be verified against a running deployment.

## 7. Constraints and assumptions

- Azure Speech credentials, Gemini API credentials, database credentials, and JWT secret must be configured as deployment environment variables.
- Audio analysis depends on the external AI providers and FFmpeg being available in the backend runtime.
- Current Azure speech recognition configuration uses `en-US`; other locales are not confirmed.
- The frontend source is not included in the repository root tree reviewed for this SRS. Confirm its canonical source repository/location before documenting local frontend setup.
- Production QA must use the deployed application and must not expose passwords, JWTs, cookies, or API secrets in evidence.

## 8. MVP3 release acceptance gate

The Beta is not release-approved until:
1. TC-04 login and TC-16 refresh/session behavior pass on production.
2. Student can complete topic selection, recording submission, analysis, and result review.
3. Issue #13 and any other Critical/Major defects are fixed or explicitly accepted by the project team.
4. All MVP3 test cases are executed or individually justified as blocked/deferred, with dated evidence.
5. Production backend URL, environment configuration, API documentation, and README setup instructions are confirmed.
6. A reviewed Beta release tag and release notes are published only after the above gate.

**Current assessment (2026-12-05):** QA is in progress; TC-01 PASS, TC-04 FAIL, and 14 planned cases NOT RUN. The Beta is not yet QA-approved.

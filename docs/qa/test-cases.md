# SpeaKen — Production Beta Test Cases

**Project:** SpeaKen  
**Team:** QWERTY  
**QA Coordinator:** Assel (Project Manager)  
**Environment:** Production  
**Application URL:** https://speakken.netlify.app/  
**Testing Phase:** MVP3 — Beta Testing  
**Last updated:** 2026-12-05

## 1. Test Execution Rules

Execute every scenario on the deployed production application. Record the actual result and evidence before assigning a final status.

- **PASS** — Actual result matches the expected result.
- **FAIL** — Actual result does not match the expected result.
- **BLOCKED** — A dependency or defect prevents the test from being completed.
- **NOT RUN** — The scenario has not been executed.

## 2. Test Cases

| ID | Feature | Test Scenario | Expected Result | Status |
|---|---|---|---|---|
| TC-01 | Registration | Register using valid information | Account is created successfully | PASS |
| TC-02 | Registration | Register using invalid email format | Validation error is displayed | NOT RUN |
| TC-03 | Registration | Register using an existing email | Duplicate account is rejected | NOT RUN |
| TC-04 | Login | Login using valid credentials and open Main Page | User remains authenticated and Main Page stays open | FAIL |
| TC-05 | Login | Login using an incorrect password | Login is rejected with an error message | NOT RUN |
| TC-06 | Authentication | Open a protected page without authentication | Unauthorized access is prevented | NOT RUN |
| TC-07 | Topics | Open the practice topic catalog | Available topics are displayed | NOT RUN |
| TC-08 | Audio Recording | Record and submit a valid audio response | Recording is submitted successfully | NOT RUN |
| TC-09 | Audio Recording | Submit empty or unsupported audio | Application handles the invalid submission safely | NOT RUN |
| TC-10 | AI Feedback | Submit a recording and receive grammar and vocabulary feedback | AI feedback is displayed correctly | NOT RUN |
| TC-11 | AI Error Handling | Simulate or encounter an AI service failure | A clear error is displayed; application does not crash | NOT RUN |
| TC-12 | Pronunciation | Submit audio and view pronunciation results | Pronunciation assessment is displayed when available | NOT RUN |
| TC-13 | Pronunciation | Handle missing pronunciation results | Application displays a safe message instead of invalid data | NOT RUN |
| TC-14 | Progress | Open the progress page | Available user progress data is displayed | NOT RUN |
| TC-15 | Data Persistence | Complete a practice session and revisit the session or progress page | Saved data remains available after navigation or refresh | NOT RUN |
| TC-16 | Session | Refresh the page while authenticated | Authentication state behaves according to the implemented session flow | NOT RUN |

## 3. Execution Log

| Date | Tester | Test ID | Actual Result | Status | Evidence |
|---|---|---|---|---|---|
| 2026-12-05 | Assel | TC-01 | A new account was registered successfully on the production application | PASS | User-reported execution in the MVP3 QA session |
| 2026-12-05 | Assel | TC-04 | After Login, Main Page appeared briefly and the application returned to the Login page | FAIL | User-reported execution in the MVP3 QA session; browser Console/Network evidence still to be collected |

For the TC-04 failure, the exact cause is not yet confirmed. Possible areas to investigate include session cookie handling, CORS/credentials, protected-route checks, and frontend redirect logic. Do not treat these as a confirmed root cause until logs are inspected.

## 4. Known Defects

| Issue | Description | Severity | Related Test | Status |
|---|---|---|---|---|
| #13 | AI feedback is not displayed after audio submission | Major | TC-10 | Open |
| To be filed | Login flow returns to Login after Main Page briefly appears | Major — proposed, pending triage | TC-04 | Observed; investigation required |

## 5. Test Summary

| Status | Count |
|---|---:|
| PASS | 1 |
| FAIL | 1 |
| BLOCKED | 0 |
| NOT RUN | 14 |
| **Total** | **16** |

**Execution progress:** 2 / 16 (12.5%)

## 6. Conclusion and Next Actions

Registration has passed in the reported production test. The Login-to-Main-Page flow has failed and is a release-blocking issue for the main student journey until investigated and retested. The root cause has not yet been established.

Next actions:
1. Capture browser Console errors and Network details for the login request and the subsequent protected API request. Never attach passwords, tokens, or cookie values.
2. Investigate the frontend authentication state, backend session response, cookie attributes, and CORS configuration.
3. Fix the confirmed cause and retest TC-04 and TC-16.
4. Investigate existing Major issue #13 and execute TC-08, TC-10, and TC-12.
5. Continue the remaining production test cases and attach dated evidence.

The Beta must not be described as fully QA-approved while TC-04 and other critical-path checks remain unresolved.

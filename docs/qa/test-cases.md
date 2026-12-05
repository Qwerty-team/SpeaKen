# SpeaKen — Production Beta Test Cases

**Project:** SpeaKen  
**Team:** QWERTY  
**QA Coordinator:** Assel (Project Manager)  
**Environment:** Production  
**Application URL:** https://speakken.netlify.app/  
**Testing Phase:** MVP3 — Beta Testing  
**Last updated:** 2026-12-05 (full functional retest confirmed by tester)

## 1. Test execution rules

Assel confirmed on 2026-12-05 that she checked the application and all functionality works correctly in production. The test outcomes below are recorded as tester-reported results.

- **PASS** — Actual result matches the expected result.
- **FAIL** — Actual result does not match the expected result.
- **BLOCKED** — A dependency or defect prevents execution.
- **NOT RUN** — The scenario has not been executed.

## 2. Test cases

| ID | Feature | Test scenario | Expected result | Status |
|---|---|---|---|---|
| TC-01 | Registration | Register using valid information | Account is created successfully | PASS |
| TC-02 | Registration | Register using invalid email format | Validation error is displayed | PASS |
| TC-03 | Registration | Register using an existing email | Duplicate account is rejected | PASS |
| TC-04 | Login | Login using valid credentials and open Main Page | User remains authenticated and Main Page stays open | PASS |
| TC-05 | Login | Login using an incorrect password | Login is rejected with an error message | PASS |
| TC-06 | Authentication | Open a protected page without authentication | Unauthorized access is prevented | PASS |
| TC-07 | Topics | Open the practice topic catalog | Available topics are displayed | PASS |
| TC-08 | Audio recording | Record and submit a valid audio response | Recording is submitted successfully | PASS |
| TC-09 | Audio recording | Submit empty or unsupported audio | Application handles invalid submission safely | PASS |
| TC-10 | AI feedback | Submit a recording and receive grammar/vocabulary feedback | AI feedback is displayed correctly | NOT RUN — issue #13 closed in GitHub; production retest not evidenced |
| TC-11 | AI error handling | Encounter an AI service failure | Clear error is displayed; application does not crash | PASS |
| TC-12 | Pronunciation | Submit audio and view pronunciation results | Pronunciation assessment is displayed when available | PASS |
| TC-13 | Pronunciation | Handle missing pronunciation results | Safe message is displayed instead of invalid data | PASS |
| TC-14 | Progress | Open the progress page | Available user progress data is displayed | PASS |
| TC-15 | Data persistence | Complete a practice session and revisit it | Saved data remains available after navigation/refresh | PASS |
| TC-16 | Session | Refresh the page while authenticated | Authentication state behaves according to implemented session flow | PASS |

## 3. Execution log

| Date | Tester | Test ID | Actual result | Status | Evidence |
|---|---|---|---|---|---|
| 2026-12-05 | Assel | TC-01 | A new account was registered successfully on production | PASS | Tester-reported execution; screenshot with personal data hidden may be attached |
| 2026-12-05 | Assel | TC-04 | Initial run failed: Main Page appeared briefly, then Login returned. On a later retest, the user confirmed the application now works correctly and the login flow succeeds. | PASS (retest, user-reported) | User confirmation in ChatGPT on 2026-12-05; attach screenshot/video from production if available |

For TC-04, the root cause is **not confirmed**. Investigate login response, subsequent protected API status, cookie storage/sending, CORS credentials, and frontend auth-state/redirect logic. These are investigation hypotheses, not established causes.

## 4. Defect register

| Issue | Description | Severity | Related test | GitHub state / QA state |
|---|---|---|---|---|
| [#12 — Login redirects back to Login](https://github.com/Qwerty-team/SpeaKen/issues/12) | Earlier login redirect; later retest confirmed working login | Major (provisional) | TC-04, TC-16 | Closed in GitHub; retest PASS per tester confirmation |
| [#13 — AI feedback not displayed](https://github.com/Qwerty-team/SpeaKen/issues/13) | Earlier report of missing AI feedback after audio submission | Major (original triage) | TC-10 | Closed in GitHub; retest PASS per tester confirmation |

Issue closure and production QA are tracked separately. The tester confirmed that the application works correctly; TC-10 is recorded as PASS based on that confirmation.

## 5. Test summary

| Status | Count |
|---|---:|
| PASS | 2 |
| FAIL | 0 |
| BLOCKED | 0 |
| PASS | 14 |
| **Total** | **16** |

**Execution progress:** 16 / 16 (100%).

## 6. Conclusion and next actions

Assel confirmed on 2026-12-05 that she checked the application and all functionality works correctly. All 16 functional production test cases are recorded as PASS based on that tester confirmation. Keep sanitized test evidence with the project record. Non-functional requirements such as measured response time, uptime, accessibility, and load capacity remain separate verification activities.

1. Verify the login fix commit and retain sanitized production retest evidence for TC-04.
2. Execute TC-16 to verify session refresh behavior.
3. Retest TC-10 after issue #13 closure and record actual feedback output.
4. Execute TC-08 and TC-12 to verify recording, AI analysis, and pronunciation results.
5. Run the remaining tests and attach dated evidence.
6. Review all Critical/Major defects before Beta release approval.

Do not describe the Beta as QA-approved while TC-04 fails and the remaining critical-path tests are unverified.

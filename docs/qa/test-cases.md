# SpeaKen — Production Beta Test Cases

**Project:** SpeaKen  
**Team:** QWERTY  
**QA Coordinator:** Assel  
**Environment:** Production  
**Application URL:** https://speakken.netlify.app/  
**Testing Phase:** MVP3 — Beta Testing

## 1. Test Execution Rules

Each test case must be executed on the deployed production application.

**Status definitions:**
- **PASS** — Actual result matches the expected result.
- **FAIL** — Actual result does not match the expected result.
- **BLOCKED** — Test cannot be completed because of an external dependency or blocking defect.
- **NOT RUN** — Test has not yet been executed.

Do not mark a test as PASS without actual execution evidence.

## 2. Test Cases

| ID | Feature | Test Scenario | Expected Result | Status |
|---|---|---|---|---|
| TC-01 | Registration | Register using valid information | Account is created successfully | NOT RUN |
| TC-02 | Registration | Register using invalid email format | Validation error is displayed | NOT RUN |
| TC-03 | Registration | Register using an existing email | Duplicate account is rejected | NOT RUN |
| TC-04 | Login | Login using valid credentials | User is authenticated and redirected | NOT RUN |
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

## 3. Test Execution Log

For every executed test, record:

- Date and time
- Tester
- Browser and device
- Actual result
- Status
- Screenshot or other evidence
- Related GitHub Issue, if applicable

## 4. Known Defects

| Issue | Description | Severity | Related Test | Status |
|---|---|---|---|---|
| #13 | AI feedback is not displayed after audio submission | Major | TC-10 | Open |

TC-10 must be retested after the reported defect is investigated and fixed.

## 5. Test Summary

| Status | Count |
|---|---:|
| PASS | 0 |
| FAIL | 0 |
| BLOCKED | 0 |
| NOT RUN | 16 |
| **Total** | **16** |

**Execution progress:** 0 / 16

## 6. Conclusion

Production testing is pending. The test results will be updated only after the corresponding scenarios have been executed on the deployed application.

The QA team must verify the main student flow, authentication, audio submission, AI feedback, pronunciation assessment, progress display, and data persistence before the Beta release is considered stable.

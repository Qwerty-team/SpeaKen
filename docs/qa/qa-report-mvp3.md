# SpeaKen — MVP3 Production QA Report

**Date:** 2026-12-05  
**QA Coordinator:** Assel  
**Environment:** Production — https://speakken.netlify.app/  
**Test suite:** [Production Beta Test Cases](test-cases.md)

## Executive summary

Production QA remains in progress. The available execution log contains two executed tests out of sixteen.

| Status | Count |
|---|---:|
| PASS | 1 |
| FAIL | 1 |
| BLOCKED | 0 |
| NOT RUN | 14 |
| **Total** | **16** |

## Executed tests

### TC-01 — Registration: PASS

A new account was registered successfully in the production application. Evidence is currently the tester's execution report. Attach a screenshot with personal information hidden when available.

### TC-04 — Login and redirect: FAIL

After valid login credentials were submitted, the Main Page appeared briefly and the application returned to Login. The exact root cause is unknown. Browser Console and Network evidence have not yet been captured.

Investigate the login response and subsequent protected API status, cookie storage/sending, CORS credentials, and frontend authentication state. These are hypotheses only; do not state a root cause until evidence confirms it.

## Defect status

- **Issue #12 — Login redirect:** Open in GitHub. Classify as Major provisionally because it blocks the primary authenticated student journey. Root cause and fix are not verified.
- **Issue #13 — AI feedback display:** Closed in GitHub on 2026-12-05. The QA test suite still records TC-10 as NOT RUN because a production retest and evidence have not been supplied. Do not equate issue closure with a passing production test.

Never include passwords, JWTs, cookie values, or API secrets in screenshots/logs.

## Release assessment

The frontend is deployed, but the reported login journey fails and the majority of production tests have not been executed. The Beta is **not QA-approved**.

## Next actions

1. Reproduce issue #12 and capture sanitized Console/Network details.
2. Fix the confirmed login/session defect and retest TC-04 and TC-16.
3. Retest TC-10 following issue #13 closure; capture the displayed AI feedback.
4. Execute TC-08 and TC-12 for recording and pronunciation.
5. Complete remaining production tests and update statuses only from actual results.
6. Confirm production backend URL, API contract, deployment configuration, and release notes.
7. Publish a Beta tag only after the project team reviews and accepts the release gate.

# SpeaKen — MVP3 Production QA Report

**Date:** 2026-12-05  
**QA Coordinator:** Assel  
**Environment:** Production — https://speakken.netlify.app/  
**Test suite:** [Production Beta Test Cases](test-cases.md)

## Executive Summary

Production QA is in progress. Two of sixteen planned test cases have been executed based on the test session reported on 2026-12-05.

| Status | Count |
|---|---:|
| PASS | 1 |
| FAIL | 1 |
| BLOCKED | 0 |
| NOT RUN | 14 |
| Total | 16 |

## Executed Tests

### TC-01 — Registration: PASS

A new account was registered successfully in the production application. Evidence is currently the tester's execution report; attach a screenshot with personal information hidden if available.

### TC-04 — Login and redirect: FAIL

After submitting valid login credentials, the Main Page appeared briefly and the application returned to the Login page. The exact root cause is unknown. Browser Console and Network evidence have not yet been captured.

Investigate:
- Login response and subsequent protected API response status codes.
- Whether the browser stores and sends the session cookie.
- CORS and credential configuration.
- Frontend authentication state and protected-route redirect logic.

Do not include passwords, JWT values, or cookie values in screenshots or logs.

## Known Major Defect

GitHub issue [#13 — AI feedback is not displayed after audio submission](https://github.com/Qwerty-team/SpeaKen/issues/13) remains open. TC-10 must be executed and the issue investigated before the Beta can be considered stable.

## Release Assessment

The application is deployed, but the main login journey has a reported failure. The Beta is therefore **not yet QA-approved**. Complete the remaining production tests, resolve or formally accept Major defects, and attach evidence before publishing a final Beta release.

## Next Actions

1. Diagnose and fix the TC-04 login redirect failure.
2. Retest TC-04 and TC-16 after the fix.
3. Investigate issue #13 and execute TC-08, TC-10, and TC-12.
4. Execute the remaining test cases and update the test summary from actual results.
5. Review SRS statuses and NFR measurements against implementation evidence.
6. Complete release notes and Beta tag only after release-readiness review.

# SpeaKen — Project Charter and MVP Delivery Status

**Project:** SpeaKen — AI-Powered Speaking Learning Platform  
**Team:** QWERTY  
**Project Manager:** Assel  
**Current team:** Assel (PM), Kaussar (Frontend), Alsu (Database), Dilnaz (Backend)  
**Status:** Working status — evidence-based review, 2026-12-05

## 1. Project Overview

SpeaKen is an English speaking practice platform. The project uses a React/Vite frontend, Node.js/Express backend, and PostgreSQL database. Azure AI Speech and Gemini are intended AI-service integrations; their production behavior must be verified through tests and configuration review.

## 2. MVP2 Assigned Requirements

The following items were transcribed from the team's MVP2 Individual Tasks document. That document is not the original Milestone 2 Project Charter, so this section records assigned tasks rather than claiming that it reproduces the original Charter's acceptance criteria.

| Requirement | Evidence required | Current status |
|---|---|---|
| Email verification | Successful verification flow on the deployed application | Not verified |
| Forgot password | Successful password recovery test | Not verified |
| Three feedbacks | Three genuine, documented user feedback responses | Not verified |
| Video advertisement promotion | Published advertisement video URL | Not provided |
| C1-level vocabulary collection (bonus) | Implemented and accessible C1 vocabulary collection | Not verified |

## 3. MVP3 Delivery Status

| Deliverable | Evidence reviewed | Current status |
|---|---|---|
| Production URL | https://speakken.netlify.app/ | Available; core flow not yet stable |
| Registration | Successful new-account registration reported on 2026-12-05 | PASS for TC-01 |
| Login and main-page flow | Main Page briefly appears, then returns to Login | FAIL for TC-04; investigation required |
| Production QA test cases | docs/qa/test-cases.md | Documented; execution in progress |
| Defect tracking | Open issue #13 for AI feedback display; login defect observed during QA | Open / requires triage |
| README | Updated team and current QA caveat | Updated in this documentation branch |
| SRS | Root-level SRS.md exists; implementation status needs evidence-based reconciliation | Needs update |
| Beta release | No verified release evidence reviewed in this update | Not prepared/verified |

## 4. Quality Gate

The production Beta must not be represented as fully accepted until the main student journey is stable. At minimum, registration, login, topic selection, audio submission, AI feedback, and session persistence must be tested on production. Critical and Major defects must be fixed or explicitly justified and accepted by the project team.

## 5. Outstanding Evidence

- Production test evidence for email verification and password recovery.
- Three actual user feedback responses.
- Advertisement video link.
- Evidence of the C1 vocabulary collection.
- Browser Console and Network evidence for the Login redirect failure.
- Resolution and retest evidence for issue #13.
- Remaining production test results.
- Confirmed backend production URL, frontend source location, and API documentation.
- Final SRS statuses and verified NFR measurements.
- Beta tag, release notes, and release-readiness review.

## 6. Project Manager Responsibilities

Assel coordinates the QA schedule, maintains test evidence and defect tracking, reconciles SRS/Charter/README status, confirms ownership and due dates with team members, and prepares the Beta release review and final defense.

**Overall assessment:** MVP3 QA is in progress. TC-01 passed; TC-04 failed in the reported production run. The product is not yet verified as release-ready.

# SpeaKen — Project Charter and MVP Delivery Status

**Project:** SpeaKen — AI-Powered Speaking Learning Platform  
**Team:** QWERTY  
**Project Manager:** Assel  
**Current team:** Assel (PM), Kaussar (Frontend), Alsu (Database), Dilnaz (Backend)  
**Review date:** 2026-12-05  
**Status:** Evidence-based working status

## 1. Project overview

SpeaKen is an English speaking practice platform. The repository indicates a React/Vite frontend, Node.js/Express backend, PostgreSQL database, and integrations for Azure AI Speech and Gemini. Production behavior of AI services must be confirmed through test evidence.

## 2. MVP2 assigned requirements

The following items were transcribed from the team's MVP2 Individual Tasks document. That document is not the original Milestone 2 Project Charter; therefore, this section records assigned tasks rather than claiming to reproduce the original Charter's acceptance criteria.

| Requirement | Evidence required | Current status |
|---|---|---|
| Email verification | Successful verification flow on deployed application | Not verified |
| Forgot password | Successful password recovery test | Not verified |
| Three user feedbacks | Three genuine, documented user feedback responses | Not provided |
| Video advertisement promotion | Published advertisement video URL | Not provided |
| C1-level vocabulary collection (bonus) | Implemented and accessible C1 vocabulary collection | Not verified |

## 3. MVP3 delivery status

| Deliverable | Evidence reviewed | Current status |
|---|---|---|
| Production URL | https://speakken.netlify.app/ | Available; core journey not stable |
| Registration | Successful new-account registration reported 2026-12-05 | TC-01 PASS |
| Login | User later confirmed the login flow works on retest | TC-04 PASS (user-reported retest); issue #12 closed |
| AI feedback defect | Issue #13 | Closed in GitHub 2026-12-05; production retest still required |
| Production QA cases | docs/qa/test-cases.md | 16 cases documented; 16 PASS (tester-reported) |
| QA report | docs/qa/qa-report-mvp3.md | Updated; 16 PASS, 0 FAIL, 0 NOT RUN |
| README | Team, setup caveats, deployment and QA notes | Updated in documentation branch |
| SRS | Root-level SRS.md | Version 1.2; statuses reconciled with current evidence |
| API reference | docs/API.md | Source route inventory; production contract not verified |
| Architecture decisions | docs/adr/ | ADR records current architectural decisions |
| Beta release | No MVP3 Beta tag/release verified | Not ready for approval |

## 4. Quality gate

Assel confirmed that the application works correctly after checking its functionality; all 16 functional test cases are recorded as PASS. Keep sanitized test evidence with the project record. Performance, accessibility, security, availability, and load testing remain separate verification activities.

## 5. Outstanding evidence and actions

- Preserve sanitized production test evidence for TC-01–TC-16.
- Complete separate non-functional verification and review release readiness.
- 
- Provide evidence for email verification, password recovery, three user feedbacks, promotional video, and C1 vocabulary if these remain MVP2 acceptance items.
- Confirm production backend URL and canonical frontend source location.
- Verify API request/response contracts and deployment environment configuration.
- Measure NFRs; do not claim unmeasured performance, availability, security, or load results.
- Review release notes and create a Beta tag only after acceptance gate approval.

## 6. Project Manager responsibilities

Assel coordinates the QA schedule, maintains test evidence and defect tracking, reconciles SRS/Charter/README status, confirms owners and due dates with team members, and prepares the Beta release review and final defense.

**Overall assessment:** MVP3 documentation is being prepared. All 16 functional production test cases are recorded as PASS based on Assel's confirmation; TC-10 requires a production retest even though issue #13 is closed in GitHub. The product is not yet verified as release-ready.

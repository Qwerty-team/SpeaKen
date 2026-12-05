# SpeaKen — MVP3 Final Defense Runbook

**Team:** QWERTY  
**Project Manager:** Assel  
**Duration:** 15 minutes  
**Purpose:** Demonstrate the working Beta honestly, explain quality evidence, show repository discipline, and answer questions.

## Run of show

| Time | Segment | Presenter focus | Evidence |
|---|---|---|---|
| 0:00–4:00 | Product demonstration | Student problem, target user, key journey, current working screens | Live production URL; use a prepared backup recording only if permitted |
| 4:00–7:00 | Quality and testing | Test strategy, test cases, executed results, defects, severity, release gate | `docs/qa/test-cases.md`, `docs/qa/qa-report-mvp3.md`, GitHub issues |
| 7:00–10:00 | Repository and engineering | README, SRS, Charter, API reference, architecture, ADRs, branches/PRs | GitHub repository and PR #14 |
| 10:00–15:00 | Q&A | Requirements, design choices, known limitations, risks, next steps | SRS, API reference, ADRs, issue tracker |

## Product demo checklist

- Open the production frontend: https://speakken.netlify.app/
- Use a prepared test account; never show a real password or personal data.
- Demonstrate only flows that have been verified immediately before the defense.
- If login/session still fails, do not pretend the journey works. Show the defect, explain its impact, and present the issue/QA evidence.
- If audio analysis is not reliable, do not present synthetic/demo output as a real Azure/Gemini assessment.
- Keep a short screen recording or screenshots as a backup if the course rules allow it.

## Quality story

Explain the difference between:
- Source code present.
- Feature deployed.
- Acceptance criteria passed in production.

Current recorded evidence (2026-12-05):
- TC-01 registration: PASS (reported by tester).
- TC-04 login: FAIL (Main Page briefly appears, then Login returns).
- Fourteen other test cases: NOT RUN.
- Issue #12: open; login defect, proposed Major.
- Issue #13: closed in GitHub; production TC-10 retest still needs evidence.

Do not claim full QA completion or Beta approval until the test suite and release gate support it.

## Repository evidence to show

- Root `README.md` and `SRS.md`.
- `docs/CHARTER.md`.
- `docs/API.md` and `docs/architecture.md`.
- `docs/adr/` decision records.
- `docs/qa/test-cases.md`, `docs/qa/qa-report-mvp3.md`, and severity policy.
- PR #14: https://github.com/Qwerty-team/SpeaKen/pull/14

## Likely Q&A

**Why is Beta not approved?**  
The recorded production login test failed, most test cases have not been executed, and the end-to-end student journey is not yet evidenced.

**Does issue #13 being closed mean AI feedback is verified?**  
No. GitHub issue state and production acceptance-test state are different. TC-10 must be rerun and documented.

**What is the suspected cause of login failure?**  
It is not known yet. Cookie handling, CORS/credentials, protected API responses, and frontend auth-state routing are investigation areas, not confirmed root causes.

**What is the next release step?**  
Fix issue #12, retest TC-04/TC-16, retest TC-10, complete remaining critical-path tests, review Major/Critical defects, and publish a Beta tag only after approval.

## Final message

SpeaKen has a deployed frontend and documented backend architecture. The team is tracking production defects transparently and using evidence-based acceptance criteria. The next milestone is a stable, tested student journey—not simply publishing a version tag.

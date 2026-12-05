# SpeaKen

SpeaKen is an AI-assisted English speaking practice platform intended to help learners practise speaking and review feedback on their performance.

## Team QWERTY

| Member | Responsibility |
|---|---|
| Assel | Project Manager |
| Kaussar | Frontend |
| Alsu | Database |
| Dilnaz | Backend |

## Technology stack

- Frontend: React and Vite
- Backend: Node.js and Express
- Database: PostgreSQL
- Speech and language services: Azure AI Speech and Gemini (when configured)

## Production

- Frontend: https://speakken.netlify.app/
- Backend API base URL: Not confirmed in this repository review. Do not guess or publish an unverified URL.

## Repository structure and local setup

The repository root contains backend/server files and project documentation. The frontend source location is not confirmed in the root tree reviewed for MVP3; ask the frontend owner for its canonical repository/path before documenting frontend install commands.

### Prerequisites

- Node.js and npm (use the version specified by the backend package metadata)
- PostgreSQL

### Backend setup

1. Clone the repository:
   ```bash
   git clone https://github.com/Qwerty-team/SpeaKen.git
   cd SpeaKen
   ```
2. Open the directory containing the backend `package.json`.
3. Install dependencies with `npm install`.
4. Create a local `.env` based on [`.env.example`](.env.example).
5. Configure PostgreSQL, JWT, Azure Speech, and Gemini values locally. Never commit `.env` or expose secrets.
6. Start the backend using the script defined in that package's `package.json`.

### Frontend

The canonical frontend source location and exact installation commands must be confirmed by the frontend owner. The deployed frontend is available at the Production URL above.

## Project documentation

- [Project Charter and MVP status](docs/CHARTER.md)
- [Software Requirements Specification](SRS.md)
- [Deployment Guide](docs/DEPLOY.md)
- [Architecture overview](docs/architecture.md)
- [Database ERD](docs/ERD.md)
- [API source reference](docs/API.md)
- [Production Beta test cases](docs/qa/test-cases.md)
- [MVP3 QA report](docs/qa/qa-report-mvp3.md)
- [Defect severity policy](docs/qa/defect-severity.md)
- [Architecture Decision Records](docs/adr/)
- [MVP3 defense plan](docs/MVP3-DEFENSE.md)

## Quality and release status

MVP3 production QA is in progress. The latest recorded status has TC-01 PASS, TC-04 PASS (user-reported retest), and 14 cases NOT RUN. Issue #12 was closed after the user confirmed the login flow now works; link the fix commit and sanitized evidence for auditability. Issue #13 (AI feedback display) is closed in GitHub, but the production retest for TC-10 is not yet evidenced.

The Beta is not QA-approved. Do not interpret source-code presence or GitHub issue closure as proof that a production acceptance criterion passes. See the QA report and test-case log for the evidence-based status.

## Beta release

Publish a Beta tag and release notes only after the release gate in [SRS.md](SRS.md) has been reviewed and accepted by the project team.

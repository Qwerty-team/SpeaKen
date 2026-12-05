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
The frontend is in the `client/` folder (React + Vite).

```bash
cd client
npm install
npm run dev    # http://localhost:5173
```
- Backend API: https://speaken.onrender.com (the frontend calls it through the Netlify proxy `/api/*`)

## Screenshots

| Login | Practice setup |
|---|---|
| ![Login](docs/login.png) | ![Practice setup](docs/practice.png) |
| **Study phase** | **Progress** |
| ![Study phase](docs/study-phase.png) | ![Progress](docs/progress.png) |
| **Vocabulary** | **Profile** |
| ![Vocabulary](docs/vocabulary.png) | ![Profile](docs/profile.png) |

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

**MVP3 functional production QA: PASS — 16/16 test cases, 0 failures, 0 not run**, based on Assel's confirmation on 2026-12-05 that she checked the application and all functionality works correctly. Issues #12 (login redirect) and #13 (AI feedback display) are closed in GitHub. Keep sanitized screenshots, recordings, or test-session notes as supporting evidence. Performance, accessibility, security, availability, and load testing remain separate non-functional verification activities.

The functional test suite is recorded as passed based on tester confirmation. Non-functional requirements and deployment readiness should be reviewed separately before release. See the QA report and test-case log for the evidence-based status.

## Beta release

Publish a Beta tag and release notes only after the release gate in [SRS.md](SRS.md) has been reviewed and accepted by the project team.

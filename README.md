# SpeaKen

SpeaKen is an AI-assisted English speaking practice platform intended to help learners practise speaking and review feedback on their performance.

## Team QWERTY

| Member | Responsibility |
|---|---|
| Assel | Project Manager |
| Kaussar | Frontend |
| Alsu | Database |
| Dilnaz | Backend |
| Sara | Backend |

## Technology stack

- Frontend: React and Vite
- Backend: Node.js and Express
- Database: PostgreSQL
- Speech and language services: Azure AI Speech and Gemini (when configured)

## Production

- Frontend: https://speakken.netlify.app/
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

- `server/` — backend (Node.js, Express)
- `client/` — frontend (React, Vite)
- `db/` — PostgreSQL schema and seed data
- `docs/` — project documentation

### Prerequisites

- Node.js 18+ and npm
- PostgreSQL

### Backend setup

```bash
git clone https://github.com/Qwerty-team/SpeaKen.git
cd SpeaKen
cp .env.example server/.env   # fill in PostgreSQL, JWT, Azure Speech and Gemini values
cd server
npm install
npm start                     # http://localhost:3000
```

Never commit `.env` or expose secrets.

### Frontend

```bash
cd client
npm install
npm run dev                   # http://localhost:5173
```

For a production build: `VITE_API_URL= npm run build`. The `client/public/_redirects` file proxies `/api/*` to the backend.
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

# SpeaKen

SpeaKen is an AI-assisted English speaking practice platform. It is intended to help learners practise speaking and review feedback on their performance.

## Team QWERTY

| Member | Responsibility |
|---|---|
| Assel | Project Manager |
| Kaussar | Frontend |
| Alsu | Database |
| Dilnaz | Backend |

## Technology Stack

- Frontend: React and Vite
- Backend: Node.js and Express
- Database: PostgreSQL
- Speech and language services: Azure AI Speech and Gemini (where configured)

## Production

- Frontend: https://speakken.netlify.app/

The production backend URL and API documentation should be added here after the team confirms the current deployed endpoint. Do not publish secrets or private environment values.

## Repository Structure

The repository currently contains backend/server files and project documentation at the root and under `docs/`. The frontend source is not present in the repository root listing reviewed for the MVP3 documentation update; confirm its actual repository or deployment source before documenting frontend installation commands.

## Local Setup

### Prerequisites

- Node.js (use the version specified by the project, if an `.nvmrc` or `package.json` engines field is provided)
- npm
- PostgreSQL

### Backend

1. Clone the repository:
   ```bash
   git clone https://github.com/Qwerty-team/SpeaKen.git
   cd SpeaKen
   ```
2. Install dependencies in the directory containing the backend `package.json`:
   ```bash
   npm install
   ```
3. Create a local `.env` file based on `.env.example`.
4. Set the required PostgreSQL connection values and service credentials locally. Never commit `.env`.
5. Start the backend using the script defined in that package's `package.json` (for example, `npm start` if that script exists).

### Frontend

The frontend source location and its exact setup commands must be confirmed by the team. The deployed frontend is available at the Production URL above.

## Documentation

- [Project Charter Status](docs/CHARTER.md)
- [Deployment Guide](docs/DEPLOY.md)
- [Architecture](docs/architecture.md)
- [Database ERD](docs/ERD.md)
- [Production Beta Test Cases](docs/qa/test-cases.md)

## Quality and Known Limitations

Production QA is in progress. As of 2026-12-05, registration passed in the reported test, while the Login-to-Main-Page flow failed and requires investigation. GitHub issue #13 tracks the reported AI-feedback display defect. See the QA test cases for the current execution log and status.

Do not interpret a feature as complete merely because it is listed in the SRS. Completion requires implementation and test evidence.

## Beta Release

A Beta release tag and release notes should be published only after the release candidate, open Major/Critical issues, and QA evidence have been reviewed. The current QA status is not a final approval for release.

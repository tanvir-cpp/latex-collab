# LaTeX Collab

Write LaTeX together, preview the PDF in the browser, chat with your team, and send the project to a supervisor for review.

## Parts of the project

| Member | Responsible for |
| --- | --- |
| [rahman-arafat](https://github.com/rahman-arafat) | Login, projects, sharing, files, comments and reviews |
| [tanvir-cpp](https://github.com/tanvir-cpp) | Live editing, autosave and versions |
| [TanbirRafatNabil](https://github.com/TanbirRafatNabil) | LaTeX compiler, PDF preview, AI assistant and chat |

## Folders

- `backend` is the NestJS API with TypeORM and Postgres. Each feature is in `src/module/<name>`.
- `frontend` is the Next.js website.

## Setup

You need Node.js 24 or newer, pnpm 12 and a Postgres database such as [Neon](https://neon.tech).

### Backend

```bash
cd backend
pnpm install
cp .env.example .env
pnpm migration:run
pnpm seed
pnpm dev
```

Fill in `.env` before running the migration. On Neon, use the pooled connection string for `DATABASE_URL` and the direct one for `DATABASE_DIRECT_URL`. `JWT_SECRET` can be any random text of 32 characters or more.

The API runs on http://localhost:4000 and its documentation is at http://localhost:4000/api/docs.

### Frontend

```bash
cd frontend
pnpm install
cp .env.example .env.local
pnpm latex:download
pnpm dev
```

`pnpm latex:download` fetches the LaTeX compiler files (about 700 MB on disk). The browser only loads the parts a document needs. Open http://localhost:3000.

### Demo accounts

`pnpm seed` creates `student@example.com`, `teammate@example.com` and `supervisor@example.com`. The password for all three is `password123`.

## Commands

Run these in `backend` or `frontend`.

| Command | What it does |
| --- | --- |
| `pnpm check` | Formatting, lint, types, tests and build |
| `pnpm format` | Fixes formatting |
| `pnpm test:e2e` | Backend only: API tests against the database in `.env` |

After changing an API response or request, run `pnpm openapi` in `backend` and then `pnpm types` in `frontend`.

## Branches

Name branches `featurename-ownername`, for example `chat-TanbirRafatNabil`, and merge them into `main` with a pull request.

## Licence note

The browser compiler, [texlyre-busytex](https://github.com/TeXlyre/texlyre-busytex), is licensed under AGPL-3.0. If you deploy this app publicly, make its source code available too.

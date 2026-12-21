# LaTeX Collab

Write LaTeX together, preview the PDF in the browser, chat with your team, and send the project to a supervisor for review.

## Parts of the project

| Member | Responsible for |
| --- | --- |
| [rahman-arafat](https://github.com/rahman-arafat) | Login, projects, sharing, files, comments and reviews |
| [tanvir-cpp](https://github.com/tanvir-cpp) | Live editing, autosave and versions |
| [TanbirRafatNabil](https://github.com/TanbirRafatNabil) | LaTeX compiler, PDF preview, AI assistant and chat |

## What it does

- **Projects and sharing:** create projects, invite people by email as editor, reviewer or viewer, and change or remove their access at any time.
- **Live editing:** several people type in the same file at once and see each other's cursors. Edits made offline are kept and synced when the connection returns.
- **Compiling in the browser:** the PDF is built on your own computer with WebAssembly. Errors are listed with their file and line and marked in the editor.
- **Versions:** save named versions, preview them and restore. Restoring edits the live files and saves the current state first.
- **Review:** submit a version to a reviewer, who can compile exactly that version, then approve it or ask for changes with a note. Editing an approved project makes it a draft again.
- **Comments:** comment on selected text. Comments follow their words while others type.
- **Team chat:** live chat for each project with unread counts, a typing indicator, `@mentions` and math written as `$...$`.
- **AI assistant:** fixes compile errors, improves selected text, turns descriptions into LaTeX, and answers `@ai` questions in the chat.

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

#### AI assistant keys

The assistant needs at least one provider in `backend/.env`. Gemini is tried first and OpenRouter answers if Gemini fails or is not set up:

```
GEMINI_API_KEY=
GEMINI_MODEL=
OPENROUTER_API_KEY=
OPENROUTER_MODEL=
```

Use model ids that your account can use. Without keys the rest of the app works, and the assistant says it is not set up.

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
| `pnpm test:e2e` | Backend only: API tests against the database in `.env`. They create their own users and projects |

After changing an API response or request, run `pnpm openapi` in `backend` and then `pnpm types` in `frontend`.

## Tips

- Press Ctrl+S in the editor to compile.
- The first compile downloads about 125 MB of LaTeX files. The browser keeps them for next time.
- A document that runs for more than a minute without finishing is stopped.
- Only the packages in the compiler's bundled sets are available. A missing package is reported as an error.

## Branches

Name branches `featurename-ownername`, for example `chat-TanbirRafatNabil`, and merge them into `main` with a pull request.

## Licence note

The browser compiler, [texlyre-busytex](https://github.com/TeXlyre/texlyre-busytex), is licensed under AGPL-3.0. If you deploy this app publicly, make its source code available too.

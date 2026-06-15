# SGIP

Monorepo structure:

- `backend/` contains the Node.js + Express API.
- `frontend/` contains the React + Vite client.
- `backend/src/` is where backend application code lives.
- `frontend/src/` is where frontend application code lives.
- `node_modules/` folders are local-only dependencies and should not be committed.

## Install

```bash
npm install
```

## Run

```bash
npm run dev:backend
npm run dev:frontend
```

## Git Hygiene

- Commit source files from `backend/src` and `frontend/src`.
- Commit `package.json` and lockfiles.
- Do not commit `node_modules`, build output, or `.env` files.

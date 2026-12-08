# Pet Parent Assistant

A React app for organizing pet profiles, care schedules, and household pet supplies.

## Tech
- React + Vite
- Neon Auth for sign-up and login
- Neon Data API for user-owned pet, care-task, and supply records

## Development
```bash
npm install
npm run dev
```

## Environment variables
Set these in Vercel for the relevant deployment environments:
- `VITE_NEON_AUTH_URL`
- `VITE_NEON_DATA_API_URL`

The database schema is in `database/schema.sql`.

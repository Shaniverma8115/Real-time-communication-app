# RealTime-App

Full-stack real-time Video Conferencing + Collaboration platform (Google Meet / Zoom style), built in phases.

## Stack
- **Frontend**: React + Vite + Tailwind CSS v4 + React Router + Axios + Socket.io Client + WebRTC
- **Backend**: Node.js + Express + Socket.io + MongoDB (Atlas) + Mongoose + JWT + bcrypt + Multer
- **Deployment**: Frontend → Vercel · Backend → Render · Database → MongoDB Atlas

## Project Structure
```
RealTime-App/
├── client/     # React frontend (Vite)
├── server/     # Express + Socket.io backend
└── docs/       # README, API docs, diagrams, deployment guide (added at project end)
```

## Build Phases
1. Project Setup ✅ (this phase)
2. Authentication
3. Dashboard
4. Meeting Rooms
5. Socket.io Signaling
6. WebRTC Video Calling
7. Multi-user Support
8. Screen Sharing
9. Whiteboard
10. Live Chat
11. File Sharing
12. Notifications
13. Security Hardening
14. Deployment

## Local Development (Quick Start)

**First time only:**
1. Double-click `setup-env.bat` → creates `server/.env` and `client/.env` from templates
2. Open `server/.env` and fill in your real `MONGO_URI` (MongoDB Atlas) and `JWT_SECRET`
3. Double-click `install.bat` → installs all backend + frontend dependencies

**Every time you want to run the app:**
- Double-click `start.bat` → opens two terminal windows and starts both servers automatically
- Frontend: http://localhost:5173
- Backend health check: http://localhost:5000/api/health

**After I send you a new phase's code:**
1. Copy in the new/changed files I give you
2. If a new npm package was mentioned, run `install.bat` again (it's safe to re-run anytime)
3. Run `start.bat` again

Your `.env` files are never touched by any of these scripts, so your database credentials are always safe.

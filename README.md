# Real-Time Multiplayer Quiz App

This workspace contains a React frontend and a Node.js backend using Socket.IO for real-time room synchronization and PostgreSQL for persistence.

## Setup

1. Create a PostgreSQL database named `quizdb` or update `backend/.env.example` with your connection string.
2. Copy `backend/.env.example` to `backend/.env` and configure the values.

## Install dependencies

From `backend/`:

```bash
cd backend
npm install
```

From `frontend/`:

```bash
cd frontend
npm install
```

## Run the app

Start the backend:

```bash
cd backend
npm run dev
```

Start the frontend:

```bash
cd frontend
npm run dev
```

Open the React app at `http://localhost:5173` and the backend at `http://localhost:4000`.

## Features

- Host can create a room and share the room ID
- Other users join with the room ID
- Live participant list updates
- Host starts the quiz and all players receive synchronized questions
- Each question includes a fixed countdown timer
- Results and scoreboard are shared in real time

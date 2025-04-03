# 🏁 Racetrack - Real-Time Racing Management System

Racetrack is a **real-time** racing management system built using **Node.js**, integrating **REST API (Express.js)** and **WebSockets (Socket.io)** for seamless communication between multiple interfaces. The system allows race officials, receptionists, and race drivers to manage race sessions dynamically with real-time updates.

## 🚀 Features

- **Real-time Race Control**: Adjust race modes (`Safe`, `Hazard`, `Danger`, `Finish`) instantly.
- **WebSocket Communication**: Ensures real-time updates between connected interfaces.
- **REST API Integration**: Supports race data retrieval and management.
- **Leaderboards & Lap Tracking**: Track race progress with lap times and rankings.
- **User Authentication**: Secure access for different roles using API keys.
- **Persisted System State**: Race sessions and timers persist after server restarts.
- **Multi-Device Access**: Interfaces are accessible across different networks.

---

## 📖 User Guide

### 🖥️ **User Interfaces Overview**
The project consists of several interfaces designed for different user roles:

| **Interface**      | **Persona**         | **Route**           |
| ------------------ | ------------------ | -------------------- |
| **Front Desk**     | Receptionist       | `/front-desk`       |
| **Race Control**   | Safety Official    | `/race-control`     |
| **Lap-line Tracker** | Lap-line Observer | `/lap-line-tracker` |
| **Leader Board**   | Guest              | `/leader-board`     |
| **Next Race**      | Race Driver        | `/next-race`        |
| **Race Countdown** | Race Driver        | `/race-countdown`   |
| **Race Flag**      | Race Driver        | `/race-flags`       |

### 🏎️ **Core Functionalities**
- **The Next Race Display**
  - Shows the drivers' names and assigned cars.
  - Switches to the next race session once the current race is marked "Safe".
  - Displays a **"No upcoming races"** message when there are no more races.

- **Front Desk (Receptionist)**
  - Can see a list of upcoming races.
  - Can **add/edit/remove** drivers from a race.
  - Can **add new race sessions**.
  - Can **delete an upcoming race**.
  - Cannot add duplicate driver names.

- **Race Control (Safety Official)**
  - Starts the race using a **single active button**.
  - Changes race modes (`Safe`, `Hazard`, `Danger`, `Finish`).
  - Controls the **Flag Display** color:
    - **Green** → Safe
    - **Yellow** → Hazard
    - **Red** → Danger
    - **Checkered** → Finish
  - Once a race is "Finished":
    - Race controls disappear.
    - A button appears to end the race session.
  - When the session ends:
    - The **Next Race screen updates**.
    - The flag changes to **Danger**.
    - A message appears: **"Proceed to the paddock"**.

- **Lap-line Tracker (Lap Observer)**
  - Displays tappable buttons for each car.
  - Updates the leaderboard when a car completes a lap.
  - Lap buttons **disable** between races.
  - Displays:
    - **Fastest lap time** for each car.
    - **Current lap count** per car.
    - **Remaining race time**.
    - **Race flag color**.

- **Leaderboard**
  - Orders racers by **fastest lap time**.
  - Displays **driver name, car number, and lap progress**.- Displays real-time rankings based on lap times.

- **System Behavior**
  - **Race sessions disappear** from the Front Desk once it's safe to start.
  - The **race drivers cannot be edited** after a race is marked safe.
  - The **server persists the system state** even after a restart.

---
📂 Project Structure

racetrack/
├── backend/
│   ├── src/
│   │   ├── models/          # Core logic for races, laps, and leaderboard
│   │   ├── sockets/         # WebSocket event handlers
│   │   ├── utils/           # Utility functions (e.g., timers)
│   │   ├── middleware/      # Middleware for access control (e.g., accessControl.js)
│   │   └── index.js         # Backend entry point
│   ├── data/                # Persistent data storage (e.g., raceSessions.json)
│   ├── [package.json](http://_vscodecontentref_/1)     # Backend dependencies and scripts
│   └── .env                 # Backend environment variables
├── frontend/
│   ├── src/
│   │   ├── pages/           # React components for UI (RaceControl, LapLineTracker, Leaderboard)
│   │   ├── components/      # Shared components (e.g., AccessKeyPrompt, ProtectedRoute)
│   │   ├── hooks/           # Custom React hooks (useRaceUpdates, useTimer)
│   │   ├── config/          # WebSocket configuration (socket.js)
│   │   ├── styles/          # CSS and styling files
│   │   ├── App.jsx          # Main React application entry point
│   │   └── index.js         # Frontend entry point
│   ├── public/              # Static files (e.g., index.html)
│   ├── build/               # Compiled frontend files
│   ├── [package.json](http://_vscodecontentref_/2)  # Frontend dependencies and scripts
│   └── .env                 # Frontend environment variables
├── .gitignore               # Ignored files and directories
├── [package.json](http://_vscodecontentref_/3)             # Root dependencies and scripts
└── [README.md](http://_vscodecontentref_/4)                # Project documentation

## 🛠️ Installation & Setup

### Prerequisites
- **Node.js (v22.8.0 or higher)**
- **npm**

### 1️⃣ Clone the Repository
```sh
git clone https://github.com/your-username/racetrack.git
cd racetrack
2️⃣ Install Dependencies
```
sh
npm install --prefix backend
npm install --prefix frontend

```
3️⃣ Set Up Environment Variables
Create a .env file inside the backend folder and define:
```
ini

DEV_MODE=true
FRONT_DESK_KEY=xyz789
RACE_CONTROL_KEY=abc123
LAP_LINE_TRACKER_KEY=aaaaaa
PORT=8080
CLIENT_URL=http://localhost:8080
```

4️⃣ Start the Backend Server

```
sh
npm update
npm run dev --prefix backend

```
The server will start on http://localhost:8080

5️⃣ Start the Frontend
```
sh
npm run build --prefix frontend

```
The frontend will be available at http://localhost:8080

📝Notes
Data Persistence:

Race sessions and leaderboard data are stored in backend/data/raceSessions.json.
Development Mode:

The application runs in development mode by default. To switch to production, update the .env files in both frontend and backend.

<!-- 
🔗 API Endpoints
REST API (Express.js)
Method	Endpoint	Description
GET	/api/race/status	Get current race status
POST	/api/race/start	Start the race
POST	/api/race/stop	Stop the race
POST	/api/race/mode	Change race mode
GET	/api/laps	Retrieve lap data
Example usage:
sh
 curl -X POST http://localhost:5000/api/race/mode -H "Content-Type: application/json" -d '{"mode": "Danger"}'
 -->

🌟 Key WebSocket Events (Socket.io)
Server-to-Client Events
currentRaceUpdated: Sends updated race details to all clients.
timer-update: Sends timer updates (race and lap timers).
raceCompleted: Notifies clients when a race is completed.
leaderboardUpdated: Sends updated leaderboard data.
Client-to-Server Events
startRace: Starts a new race session.
lapCompleted: Records a completed lap for a car and driver.
changeRaceMode: Changes the race mode (e.g., Safe, Hazard, Finish).

```
🐞 Troubleshooting

🎯 System Behavior Rules
All interfaces communicate in real time using WebSockets (Socket.io).
Polling is strictly avoided.
Interfaces must be reachable on other networks (e.g., mobile devices).
The server does not start unless required environment variables are set.
Access keys are required for authentication.
Incorrect access key entries cause a 500ms delay.
The system persists race states after restarts.
The receptionist assigns drivers to specific cars.
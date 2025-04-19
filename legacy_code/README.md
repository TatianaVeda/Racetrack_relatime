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
  - Displays **driver name, car number, and lap progress**.

- **System Behavior**
  - **Race sessions disappear** from the Front Desk once it's safe to start.
  - The **race drivers cannot be edited** after a race is marked safe.
  - The **server persists the system state** even after a restart.

---

## 🛠️ Installation & Setup

### Prerequisites
- **Node.js (v22.8.0 or higher)**
- **npm**
- **Docker** (optional, for deployment)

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
PORT=5000
CLIENT_URL=http://localhost:3000
```

4️⃣ Start the Backend Server

```
sh
npm start --prefix backend
```
The server will start on http://localhost:5000

5️⃣ Start the Frontend
```
sh
npm start --prefix frontend
```
The frontend will be available at http://localhost:3000

🔗 API Endpoints
REST API (Express.js)
Method	Endpoint	Description
GET	/api/race/status	Get current race status
POST	/api/race/start	Start the race
POST	/api/race/stop	Stop the race
POST	/api/race/mode	Change race mode
GET	/api/laps	Retrieve lap data
Example usage:
```
sh
curl -X POST http://localhost:5000/api/race/mode -H "Content-Type: application/json" -d '{"mode": "Danger"}'
```
WebSocket Events (Socket.io)
Event Name	Trigger	Description
connect	On client connection	Registers a new WebSocket connection
changeRaceMode	On mode change	Updates the race mode
raceModeUpdate	Broadcast	Notifies all clients of mode changes
startRace	On race start	Signals the race start
raceStarted	Broadcast	Notifies clients that race started
Example usage:
```
javascript
socket.emit("changeRaceMode", "Hazard");
```
🐞 Troubleshooting
❌ Connection Errors (ERR_CONNECTION_REFUSED)
Ensure the backend is running on the correct port (5000).
Check WebSocket connection in RaceControl.jsx:
```
javascript
const socket = io("http://localhost:5000");
```
Restart the server:

```
sh
npm start --prefix backend
```
❌ Module Not Found (lapLineTracker.js)
Ensure the file backend/models/lapLineTracker.js exists.
If missing, create it and export an empty object:
```javascript
module.exports = {};
````
Verify the import path in backend/src/routes/lapLineTracker.js:
```
const lapLineTracker = require('../../models/lapLineTracker');
```

🎯 System Behavior Rules
All interfaces communicate in real time using WebSockets (Socket.io).
Polling is strictly avoided.
Interfaces must be reachable on other networks (e.g., mobile devices).
The server does not start unless required environment variables are set.
Access keys are required for authentication.
Incorrect access key entries cause a 500ms delay.
The system persists race states after restarts.
The receptionist assigns drivers to specific cars.
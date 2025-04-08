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

#### **Front Desk (Receptionist)**
- Create and manage upcoming race sessions
- Add/edit race details (session name)
- Assign drivers to specific cars (up to 8 cars per race)
- Delete upcoming races as needed
- Cannot edit races once they've started
- Cannot add duplicate driver names

#### **Race Control (Safety Official)**
- Start the race with a single button press
- Control race flags/modes:
  - **Green (Safe)**: Normal racing conditions
  - **Yellow (Hazard)**: Caution, potential hazard
  - **Red (Danger)**: Dangerous conditions
  - **Checkered (Finish)**: Race is finished
- End the race session when completed
- Transition to the next race when ready

#### **Lap-line Tracker (Lap Observer)**
- Large, easy-to-tap buttons for each car
- Record laps for cars as they cross the line
- See real-time lap counts
- Buttons are disabled between races

#### **Leader Board**
- Shows drivers ranked by fastest lap times
- Displays car numbers and driver names
- Shows current lap count for each driver
- Shows fastest lap time for each driver
- Updates in real-time as laps are recorded
- Shows the current race flag/mode
- Displays remaining race time

#### **Next Race Display**
- Shows upcoming race details
- Displays driver names and assigned cars
- Switches to next race when current race starts
- Shows "proceed to paddock" message when race ends
- Shows "No upcoming races" message when all races are complete

#### **Race Flags Display**
- Full-screen color display showing current race status
- Green for Safe, Yellow for Hazard, Red for Danger
- Shows checkered flag when race is finishing

---

## 🛠️ How to Launch the Project

### Prerequisites
- **Node.js (v14 or higher)**
- **npm**

### 1️⃣ Clone the Repository

```sh
git clone https://github.com/your-username/racetrack.git
cd racetrack
```

### 2️⃣ Install Dependencies

```sh
# Install backend dependencies
npm install --prefix backend

# Install frontend dependencies
npm install --prefix frontend
```

### 3️⃣ Set Up Environment Variables

Create `.env` files in both the frontend and backend directories with the following content:

**frontend/.env**
```
# URL API-server
REACT_APP_URL=http://localhost:8080
REACT_APP_WS_URL=ws://localhost:8080 

# Access keys for interfaces
REACT_APP_FRONT_DESK_KEY=xyz789
REACT_APP_RACE_CONTROL_KEY=abc123
REACT_APP_LAP_LINE_TRACKER_KEY=aaaaaa
REACT_APP_DEV_MODE=true
```

**backend/.env**
```
# Server configuration
PORT=8080
APP_URL=http://localhost:8080

# Access keys for interfaces
FRONT_DESK_KEY=xyz789
RACE_CONTROL_KEY=abc123
LAP_LINE_TRACKER_KEY=aaaaaa

# Development mode (1 minute races instead of 10)
DEV_MODE=true
```

### 4️⃣ Start the Backend Server

```sh
# Start in development mode
npm run dev --prefix backend

# OR start in production mode
npm start --prefix backend
```

The server will start on http://localhost:8080

### 5️⃣ Start the Frontend (For Development)

```sh
npm start --prefix frontend
```

For production, build the frontend and it will be served by the backend:

```sh
npm run build --prefix frontend
```

### 6️⃣ Access the Interfaces

- **Front Desk**: http://localhost:8080/front-desk (Access key: xyz789)
- **Race Control**: http://localhost:8080/race-control (Access key: abc123)
- **Lap-line Tracker**: http://localhost:8080/lap-line-tracker (Access key: aaaaaa)
- **Leader Board**: http://localhost:8080/leader-board
- **Next Race**: http://localhost:8080/next-race
- **Race Countdown**: http://localhost:8080/race-countdown
- **Race Flags**: http://localhost:8080/race-flags

## 📱 Accessing From Different Devices

To access the interfaces from different devices on the same network:
1. Find your computer's local IP address (e.g., 192.168.1.x)
2. Replace `localhost` with your IP address in the URL
3. Make sure your firewall allows connections on port 8080

For example: `http://192.168.1.x:8080/race-control`

---

## 🐞 Troubleshooting

If you're experiencing connection issues:
- Ensure all environment variables are correctly set
- Check that port 8080 is not in use by another application
- Verify network connectivity between devices if accessing from multiple machines

## 🔄 Development Mode

In development mode:
- Race timers run for 1 minute instead of 10 minutes
- Debug logs are more verbose

---

## 📂 Project Structure

```
racetrack/
├── backend/
│   ├── src/
│   │   ├── models/          # Core logic for races, laps, and leaderboard
│   │   ├── sockets/         # WebSocket event handlers
│   │   ├── utils/           # Utility functions (e.g., timers)
│   │   ├── middleware/      # Middleware for access control
│   │   └── index.js         # Backend entry point
│   ├── data/                # Persistent data storage
│   └── .env                 # Backend environment variables
├── frontend/
│   ├── src/
│   │   ├── pages/           # React components for UI
│   │   ├── components/      # Shared components
│   │   ├── hooks/           # Custom React hooks
│   │   ├── config/          # WebSocket configuration
│   │   └── styles/          # CSS and styling files
│   └── .env                 # Frontend environment variables
└── README.md                # Project documentation
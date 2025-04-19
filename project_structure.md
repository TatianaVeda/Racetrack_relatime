🏁 Race Tracking System — Project Structure Overview

This application is a race tracking system with several interconnected components, including backend models, real-time communication via WebSockets, and a frontend that supports various user roles.

📦 Backend Models
### backend/src/models/leaderboard.js — Leaderboard Model
Responsibility	Description
Data Management	Manages race results and leaderboard data
Methods	Initialize, load, save, update, and clear the leaderboard
Data Integrity	Ensures consistency during file operations
Purpose	Tracks race participant performance
backend/src/models/lapLineTracker.js — LapLineTracker Model
Responsibility	Description
Lap Tracking	Tracks race progress and lap completion
Stats Calculation	Calculates lap times, fastest laps, etc.
Data Management	Records laps and updates the leaderboard
State Management	Maintains race state and lap info
Data Integrity	Ensures consistent file handling
backend/src/models/raceControl.js — RaceControl Model
Responsibility	Description
Race Mode Management	Manages race states: Safe, Hazard, Danger, Finish
Lifecycle Control	Starts/stops races and controls transitions
Timer Management	Handles remaining race time
backend/src/models/raceSessions.js — RaceSessions Model
Responsibility	Description
Session Management	Manages upcoming races and drivers
Driver Assignment	Handles car numbers and session membership
Lifecycle Control	Creates, modifies, and removes sessions
backend/src/utils/timer.js — Timer Utility
Responsibility	Description
Countdown Logic	Provides start, pause, resume, and reset functionality
Event Callbacks	Executes callbacks for time updates and race end
Timer Control	Manages countdown state and synchronization

🔄 Real-Time Communication

The system uses Socket.IO for real-time communication between the backend and frontend components, enabling instant updates on:

    Race status

    Lap times

    Leaderboard changes

    Session management actions

🧑‍💻 Role-Based Frontend Interfaces
Role	Capabilities
Receptionist	Manage sessions, assign drivers, edit car numbers
Safety	Start/stop races, control safety modes
Observer	Monitor race progress and driver data
Public/Guest	View-only access to the leaderboard and race status screens
💾 Persistent Storage

Data is stored in the backend using JSON files for simplicity and portability:

    leaderboard.json → stores race results

    sessions.json → stores active and upcoming race sessions
    
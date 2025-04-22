🏁 Race Tracking System — Project Structure Overview

This application is a race tracking system with several interconnected components, including backend models, real-time communication via WebSockets, and a frontend that supports various user roles.

📦 Backend Models

Our system uses several backend components that work together to manage race data:

### Leaderboard
* **File**: backend/src/models/leaderboard.js
* **Purpose**: Tracks and displays race results and participant performance
* **Features**:
  - Stores race results for all participants
  - Updates race positions in real-time
  - Maintains record of fastest laps and race times
  - Saves leaderboard data between sessions
  - Provides methods to sort and filter race results

### Lap Tracker
* **File**: backend/src/models/lapLineTracker.js
* **Purpose**: Records each vehicle crossing the lap line and manages timing
* **Features**:
  - Detects when cars complete a lap
  - Calculates lap times and race progress
  - Identifies fastest laps and records
  - Updates race positions based on completed laps
  - Synchronizes with leaderboard to display current standings

### Race Control
* **File**: backend/src/models/raceControl.js
* **Purpose**: Manages the overall state and safety conditions of the race
* **Features**:
  - Controls race start and finish procedures
  - Manages race status flags (Safe, Hazard, Danger, Finish)
  - Monitors race duration and time remaining
  - Coordinates safety responses to track conditions
  - Communicates status changes to all displays

### Race Sessions
* **File**: backend/src/models/raceSessions.js
* **Purpose**: Organizes multiple races and manages participant registration
* **Features**:
  - Creates and schedules upcoming race sessions
  - Manages driver registration and car assignments
  - Handles the queue of races throughout an event
  - Tracks which drivers are in which sessions
  - Provides data for the "Next Race" displays

### Timer Utility
* **File**: backend/src/utils/timer.js
* **Purpose**: Provides precise timing functionality for races
* **Features**:
  - Handles countdown timing for race duration
  - Provides pause/resume capability for interrupted races
  - Sends time updates to all connected displays
  - Triggers events when race time expires
  - Ensures synchronization across all interfaces

🔄 Real-Time Communication

The system uses Socket.IO for real-time communication between the backend and frontend components, enabling instant updates on:

* Race status
* Lap times
* Leaderboard changes
* Session management actions

## Communication Flow in the Project
### Socket Event Communication Flow

| Event                          | Emitted By        | Listened By       | Purpose                             |
|--------------------------------|-------------------|-------------------|-------------------------------------|
| init                           | Server            | All Components    | Sends initial application state     |
| request:init                   | Client Components | Server            | Requests fresh initial state        |
| race:start                     | RaceControl       | Server            | Starts a race                       |
| race:started                   | Server            | All Components    | Notifies race has started           |
| race:mode-change               | RaceControl       | Server            | Changes race safety mode            |
| race:mode-change (broadcast)   | Server            | All Components    | Updates all clients with new mode   |
| race:end-session               | RaceControl       | Server            | Ends current race                   |
| race:session-ended             | Server            | All Components    | Notifies race has ended             |
| lap:record                     | LapLineTracker    | Server            | Records a lap time                  |
| lap:recorded                   | Server            | LapLineTracker    | Confirms lap was recorded           |
| leaderboard:update             | Server            | LeaderBoard       | Updates lap times                   |
| sessions:add                   | FrontDesk         | Server            | Adds a new race session             |
| sessions:remove                | FrontDesk         | Server            | Removes a race session              |
| sessions:add-driver            | FrontDesk         | Server            | Adds a driver to a session          |
| sessions:remove-driver         | FrontDesk         | Server            | Removes a driver from a session     |
| sessions:edit-driver           | FrontDesk         | Server            | Edits driver details                |
| sessions:update                | Server            | Components        | Updates session data                |
| timer:update                   | Server            | Components        | Updates race timer                  |
| notification                   | Server            | Components        | Displays notifications              |
| error                          | Server            | Components        | Handles errors                      |

🧑‍💻 Role-Based Frontend Interfaces

Our system provides different screens for different user roles, each with specific access levels:

### Receptionist (Front Desk)
* **Access**: Password-protected interface
* **Purpose**: Manage race sessions and participants
* **Features**:
  - Register new drivers and assign car numbers
  - Create and manage upcoming race sessions
  - Edit participant information
  - View the complete race schedule

### Safety Officer (Race Control)
* **Access**: Password-protected interface
* **Purpose**: Ensure safe race operations
* **Features**:
  - Start and stop races
  - Change race status (Safe, Hazard, Danger, Finish)
  - Monitor race time remaining
  - Respond to track conditions and emergencies

### Observer (Lap Tracker)
* **Access**: Password-protected interface
* **Purpose**: Track race progress and timing
* **Features**:
  - Record lap completions
  - Track lap times for each racer
  - Monitor fastest laps and race positions
  - Update leaderboard with real-time results

### Public/Guest Displays
* **Access**: Open to all users, no password required
* **Purpose**: View race information
* **Screens**:
  - Leaderboard: Current race positions and times
  - Next Race: Upcoming race details and participants
  - Race Countdown: Timer for race start/end
  - Race Flags: Current race status indicators

💾 Persistent Storage

Data is stored in the backend using JSON files for simplicity and portability:

* **leaderboard.json**: Stores race results and participant standings
* **raceSessions.json**: Stores active and upcoming race sessions
* **raceControl.json**: Saves race status and control settings
* **timerState.json**: Preserves race timer state information
    
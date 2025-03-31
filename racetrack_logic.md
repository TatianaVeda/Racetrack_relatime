# Socket Communication Endpoints and Events

## "/race/front-desk"
- **Backend (socketServer.js)**
  - **Emits**: 
    - `raceAdded`: Sent when a new race is created
    - `raceDeleted`: Sent when a race is deleted
    - `raceUpdated`: Sent when a race is updated (edited or cars assigned)
    - `initialRaceData`: Sent on connection with all race data
  - **Listeners**: 
    - `addRace`: Handles creating a new race
    - `deleteRace`: Handles deleting a race
    - `editRace`: Handles editing race details
    - `assignCars`: Handles assigning cars to drivers
    - `requestRaces`: Handles requests for race data

- **Frontend (FrontDesk.jsx)**
  - **Emits**: 
    - `addRace`: To create a new race
    - `deleteRace`: To delete a race
    - `editRace`: To update race details
    - `assignCars`: To assign cars to drivers
    - `requestRaces`: To request current race data
  - **Listeners**: 
    - `raceAdded`: Updates UI when a race is added
    - `raceDeleted`: Updates UI when a race is deleted
    - `raceUpdated`: Updates UI when a race is updated
    - `initialRaceData`: Updates UI with initial race data

## "/race/race-control"
- **Backend (socketServer.js)**
  - **Emits**: 
    - `raceModeUpdate`: Sent when flag mode changes
    - `currentRaceUpdated`: Sent when current race changes
    - `nextRaceActivated`: Sent when next race is set
    - `timer-update`: Sends timer updates
    - `timer-stopped`: Sent when timer is stopped
    - `raceCompleted`: Sent when a race is finished
    - `raceSessionEnded`: Sent when race session ends (cars return to pit)
    - `raceStarted`: Sent when a race is started
  - **Listeners**: 
    - `changeRaceMode`: Handles changing the flag mode
    - `raceFinished`: Handles marking a race as finished
    - `endRaceSession`: Handles ending a race session
    - `transitionToNextRace`: Handles moving to the next race
    - `startRace`: Handles starting a race
    - `activateRace`: Handles activating a specific race
    - `start-timer`, `stop-timer`: Handle timer controls
    - `start-lap-timer`, `stop-lap-timer`: Handle lap timer controls

- **Frontend (RaceControl.jsx)**
  - **Emits**: 
    - `changeRaceMode`: To change the flag mode
    - `raceFinished`: To mark a race as finished
    - `endRaceSession`: To end the race session
    - `transitionToNextRace`: To move to the next race
    - `startRace`: To start a race
    - `start-timer`, `stop-timer`: To control race timer
    - `start-lap-timer`, `stop-lap-timer`: To control lap timer
  - **Listeners**: 
    - `raceModeUpdate`: Updates UI when flag mode changes
    - `currentRaceUpdated`: Updates UI when current race changes
    - `nextRaceActivated`: Updates UI when next race is set
    - `timer-update`: Updates UI with timer changes
    - `timer-stopped`: Updates UI when timer stops
    - `raceCompleted`: Updates UI when race is finished
    - `raceSessionEnded`: Updates UI when race session ends
    - `raceStarted`: Updates UI when race starts
    - `initialRaceData`: Updates UI with initial race data

## "/race/lap-line-tracker"
- **Backend (socketServer.js)**
  - **Emits**: 
    - `leaderboardUpdate`: Sent when a new lap is recorded
    - `lap-timer-started`: Sent when lap timer starts
    - `lap-timer-stopped`: Sent when lap timer stops
    - `raceCompleted`: Sent when race is finished
  - **Listeners**: 
    - `lapCompleted`: Handles recording of completed laps

- **Frontend (LapLineTracker.jsx)**
  - **Emits**: 
    - `lapCompleted`: To record a completed lap
  - **Listeners**: 
    - `leaderboardUpdate`: Updates UI with new lap data
    - `lap-timer-started`: Updates UI when lap timer starts
    - `lap-timer-stopped`: Updates UI when lap timer stops
    - `raceCompleted`: Updates UI when race is finished
    - `initialRaceData`: Updates UI with initial race data

## "/leaderboard"
- **Backend (socketServer.js)**
  - **Emits**: 
    - `leaderboardUpdate`: Sent when lap data changes
    - `timer-update`: Sends timer updates
    - `raceModeUpdate`: Sent when flag mode changes
    - `initialRaceData`: Sent on connection with all race data
  - **Listeners**: 
    - `requestRaces`: Handles requests for race data

- **Frontend (LeaderBoard.jsx)**
  - **Emits**: 
    - `requestRaces`: To request current race data
  - **Listeners**: 
    - `leaderboardUpdate`: Updates UI with new lap data
    - `timer-update`: Updates UI with timer changes
    - `raceModeUpdate`: Updates UI when flag mode changes
    - `initialRaceData`: Updates UI with initial race data

## "/next-race"
- **Backend (socketServer.js)**
  - **Emits**: 
    - `nextRaceActivated`: Sent when next race is set
    - `raceModeUpdate`: Sent when flag mode changes
    - `initialRaceData`: Sent on connection with all race data
  - **Listeners**: 
    - `requestRaces`: Handles requests for race data

- **Frontend (NextRace.jsx)**
  - **Emits**: 
    - `requestRaces`: To request current race data
  - **Listeners**: 
    - `nextRaceActivated`: Updates UI when next race is set
    - `raceModeUpdate`: Updates UI when flag mode changes
    - `initialRaceData`: Updates UI with initial race data

## "/race-countdown"
- **Backend (socketServer.js)**
  - **Emits**: 
    - `timer-update`: Sends timer updates
    - `lap-finished`: Sent when a lap is completed
    - `timer-stopped`: Sent when timer is stopped
    - `raceCompleted`: Sent when race is finished
  - **Listeners**: None

- **Frontend (RaceCountdown.jsx)**
  - **Emits**: None
  - **Listeners**: 
    - `timer-update`: Updates UI with timer changes
    - `lap-finished`: Updates UI when lap is completed
    - `timer-stopped`: Updates UI when timer stops
    - `raceCompleted`: Updates UI when race is finished

## "/race-flag"
- **Backend (socketServer.js)**
  - **Emits**: 
    - `raceModeUpdate`: Sent when flag mode changes
  - **Listeners**: None

- **Frontend (RaceFlag.jsx)**
  - **Emits**: None
  - **Listeners**: 
    - `raceModeUpdate`: Updates UI when flag mode changes

# Race Mode States
Safe : Green flag - Race can proceed safely
Hazard : Yellow flag - Proceed with caution
Danger : Red flag - Race is stopped or not started
Finish : Checkered flag - Race is completed, return to pit lane

# Race Session States
Race Not Started : No active race
Race In Progress : Race is ongoing with one of the race modes (Safe/Hazard/Danger)
Race Finished : Race is completed (Finish mode), but cars may still be on track
Race Session Ended : All cars have returned to pit lane, next race can be prepared

# Event Flow
1. Front Desk creates races and assigns drivers to cars
2. Race Control starts the race (Safe mode)
3. Race Control can change modes during race (Safe/Hazard/Danger)
4. Race ends when timer expires or Race Control sets mode to Finish
5. Race Control ends session when all cars return to pit
6. Next race is activated and cycle repeats

# Racetrack Management System Architecture

## System Overview

The Racetrack Management System is a real-time race management solution built with a Node.js Express backend and React frontend. The system provides interfaces for different roles at a racing event, including front desk staff, race control officials, lap line trackers, and spectators viewing leaderboards and race status.

The core of the system is built around WebSockets (Socket.IO) enabling real-time communication between the server and multiple clients. This architecture allows for immediate updates and synchronization across all devices connected to the system.

## Data Management

### State Persistence

All race state information is consolidated in a single JSON file (`raceSessions.json`), which includes:
- Race sessions data (pending, active, and completed races)
- Session state (flag mode, race finished status, session ended status)

This centralized approach ensures data consistency and simplifies state recovery in case of server restarts.

### Key State Variables

1. **Race Sessions**: Array of race objects containing:
   - Race ID, name, status (pending, active, finishing, completed)
   - Car assignments (car numbers and drivers)
   - Race metadata (creation time, start/end times)

2. **Session State**:
   - `flagMode`: Current race flag (Safe, Hazard, Danger, Finish)
   - `isRaceFinished`: Whether the race has been finished but cars are still on track
   - `isRaceSessionEnded`: Whether all cars have returned to pit after a finished race

3. **Current Race**: Reference to the active race with additional runtime properties
   - Timer information
   - Flag mode
   - Running status

## Communication Flow

### Socket.IO Events

The system uses a comprehensive set of Socket.IO events for real-time communication:

#### Server-to-Client Events:
- `initialRaceData`: Sends complete race state when client connects
- `raceModeUpdate`: Broadcasts flag mode changes
- `currentRaceUpdated`: Notifies when the active race changes
- `raceAdded`, `raceUpdated`, `raceDeleted`: Race management notifications
- `nextRaceActivated`: Notifies when a new race is queued
- `raceCompleted`: Signals race completion
- `raceSessionEnded`: Signals all cars returned to pit
- `timer-update`: Sends race and lap timer updates
- `timer-stopped`: Signals timer has been stopped
- `leaderboardUpdate`: Updates lap and driver information

#### Client-to-Server Events:
- `requestRaces`: Requests current race data
- `addRace`, `editRace`, `deleteRace`, `assignCars`: Front desk operations
- `changeRaceMode`: Changes the race flag mode
- `startRace`: Activates a race
- `raceFinished`: Marks a race as finished (flag mode → Finish)
- `endRaceSession`: Completes a race session (cars returned to pit)
- `transitionToNextRace`: Activates the next pending race
- `start-timer`, `stop-timer`: Timer controls
- `lapCompleted`: Records a completed lap

## Component Architecture

### Backend Components

1. **Models**:
   - `raceSessions.js`: Core data management for race sessions, handling loading/saving data and race state transitions

2. **Socket Server**:
   - `socketServer.js`: Manages all real-time communications, handling client connections and event routing

3. **Utils**:
   - `timer.js`: Manages race and lap timers

4. **Routes**:
   - `lapLineTracker.js`: Handles lap recording functionality

### Frontend Components

1. **Pages**:
   - `FrontDesk.jsx`: Interface for creating races and assigning drivers
   - `RaceControl.jsx`: Interface for controlling race flags and race state
   - `LapLineTracker.jsx`: Interface for recording lap completions
   - `LeaderBoard.jsx`: Display of race results and standings
   - `NextRace.jsx`: Display showing upcoming race information
   - `RaceCountdown.jsx`: Timer display component
   - `RaceFlag.jsx`: Display showing current race flag status

2. **Hooks**:
   - `useRaceUpdates.js`: Manages race data state and event handling
   - `useTimer.js`: Manages timer state and synchronization

## State Flow and Race Lifecycle

### Race Creation and Setup
1. Front desk creates a new race session with a name
2. Front desk assigns car numbers to drivers
3. Race is stored with "pending" status

### Race Start and Control
1. Race Control selects a race and activates it
2. Race status changes to "active" and flag mode to "Safe"
3. Race timer starts (default 10 minutes)
4. Race Control can change flags as needed:
   - `Safe` (green): Race proceeds normally
   - `Hazard` (yellow): Caution, slow down
   - `Danger` (red): Race stopped or not started

### Lap Tracking
1. Lap Line Tracker records completed laps
2. Lap data is broadcast to leaderboard displays
3. Individual lap timers track lap times

### Race Completion
1. When race ends (timer expires or Race Control sets flag to "Finish"):
   - Race status changes to "finishing"
   - Flag mode changes to "Finish" (checkered flag)
   - Race is marked as finished
   - Timers are stopped

2. After all cars return to pit:
   - Race Control ends the race session
   - Race is removed from active sessions
   - Flag mode reverts to "Danger"
   - System prepares for next race

### Race Transition
1. Race Control activates the next pending race
2. The cycle repeats

## Consistency Management

The system includes several safeguards to maintain state consistency:

1. **State Synchronization**: 
   - Loading fresh data from the file before each operation
   - Multiple validation checks before state changes
   - Consistent error handling

2. **Race Status and Flag Mode Coordination**:
   - Automatic correction of inconsistencies (e.g., ensuring "Finish" flag corresponds to "finishing" race status)
   - Default values when state is missing

3. **Client Synchronization**:
   - Initial state sent to all clients on connection
   - Periodic state refreshes
   - Explicit event sequence ordering for critical state changes

## Security Model

Access to different interfaces is controlled by access keys:
- `FRONT_DESK_KEY`: For race creation and driver management
- `RACE_CONTROL_KEY`: For race control operations
- `LAP_LINE_TRACKER_KEY`: For lap recording

## Development and Production Modes

The system supports both development and production modes:
- Development mode uses shorter timers and enables additional debugging
- Environment variables control server behavior (ports, access keys, mode) 
# Racetrack Information System

A real-time information system for Beachside Racetrack to manage races and inform spectators.

## Features

- Configure upcoming races and manage race drivers
- Control race modes in real-time
- Record lap times for each car
- Display leaderboard and race information on public displays
- Authentication for employee interfaces
- Real-time updates using Socket.IO
- Multiple interfaces for different roles (Front Desk, Race Control, Lap-line Tracker, etc.)
- Secure access control
- Responsive design for mobile devices
- Mobile access via ngrok tunneling

## System Architecture

The system consists of two main parts:

1. **Backend**: Node.js server using Express and Socket.IO for real-time communication
2. **Frontend**: React application built with Vite, with multiple interfaces for different user roles

## Getting Started

### Prerequisites

- Node.js (v14 or newer)
- npm (v6 or newer)
- ngrok (for mobile access)

### Installation

1. Clone the repository
2. Install backend dependencies:
   ```
   cd racetrack/backend
   npm install
   ```
3. Install frontend dependencies:
   ```
   cd ../frontend
   npm install
   ```

### Configuration

Before starting the server, you need to set up the environment variables for the access keys:

1. Create a `.env` file in the `backend` directory with the following variables:
   ```
   PORT=3001
   RECEPTIONIST_KEY=your_receptionist_key
   OBSERVER_KEY=your_observer_key
   SAFETY_KEY=your_safety_key
   ```

You can change these keys to your preferred values for security.

2. Install ngrok for mobile access:
   ```bash
   curl -s https://ngrok-agent.s3.amazonaws.com/ngrok.asc | sudo tee /etc/apt/trusted.gpg.d/ngrok.asc >/dev/null && echo "deb https://ngrok-agent.s3.amazonaws.com buster main" | sudo tee /etc/apt/sources.list.d/ngrok.list && sudo apt update && sudo apt install ngrok
   ```

3. Configure ngrok with your authtoken:
   ```bash
   rm -rf node_modules package-lock.json
   ```

3. For Vite-based frontend, add this override to package.json:
   ```json
   "overrides": {
     "esbuild": "0.25.2"
   }
   ```

4. Reinstall dependencies:
   ```bash
   npm install
   ```

5. Verify that vulnerabilities are resolved:
   ```bash
   npm audit
   ```

### Starting the Server

The server can be started in two modes:

1. **Development Mode** (for testing and development):
   ```bash
   # Start backend in development mode (60-second races)
   cd racetrack/backend
   npm run dev

   # In a separate terminal, start frontend development server
   cd racetrack/frontend
   npm start
   ```
   In development mode:
   - The race countdown timer runs for 1 minute (instead of 10 minutes in production)
   - Frontend runs on Vite's development server (typically http://localhost:5173)
   - Backend runs on http://localhost:3001
   - Hot Module Replacement (HMR) is enabled for faster development
   - Useful for quick testing and development iterations

2. **Production Mode** (for actual use):
   ```bash
   # First build the frontend (outputs to frontend/dist)
   cd racetrack/frontend
   npm run build

   # Then start the backend server
   cd ../backend
   npm start
   ```
   In production mode:
   - The race countdown timer runs for the full 10 minutes
   - Frontend is served from the backend server at http://localhost:3001
   - All interfaces are accessible through the backend server
   - The frontend build output is in the `frontend/dist` directory
   - Optimized for actual race sessions

### Mobile Access with ngrok

To access the system from mobile devices or external networks:

1. Install ngrok if you haven't already:
   ```bash
   npm install -g ngrok
   ```

2. Start the system in production mode (see above)

3. In a separate terminal, start ngrok:
   ```bash
   ngrok http 3001
   ```

4. ngrok will provide a public URL (e.g., `https://abc123.ngrok.io`)
   - Share this URL with mobile devices
   - All interfaces will be accessible through this URL
   - Example: `https://abc123.ngrok.io/front-desk`

5. For secure access, you can:
   - Set up basic authentication in ngrok
   - Use ngrok's reserved domains feature
   - Configure custom subdomains

Note: The ngrok URL will change each time you restart ngrok unless you have a paid account.

### Accessing the Application

Once the server is running, access the application through the following URLs:

- Development Mode:
  - Backend: http://localhost:3001/
  - Frontend (Vite dev server): http://localhost:5173/

- Production Mode:
  - All interfaces: http://localhost:3001/
  - Front Desk: http://localhost:3001/front-desk
  - Race Control: http://localhost:3001/race-control
  - Lap-line Tracker: http://localhost:3001/lap-line-tracker
  - Leader Board: http://localhost:3001/leader-board
  - Next Race: http://localhost:3001/next-race
  - Race Countdown: http://localhost:3001/race-countdown
  - Race Flags: http://localhost:3001/race-flags

- Mobile Access (via ngrok):
  - All interfaces: https://your-ngrok-url.ngrok.io/
  - Example: https://your-ngrok-url.ngrok.io/front-desk

## Troubleshooting

### Common Issues

1. **Socket Initialization Errors**: If you see "Socket not initialized" errors in the console, try refreshing the page. The application has been designed to automatically reconnect.

2. **Authentication Issues**: Make sure you're using the correct access keys as defined in your `.env` file. Default keys are:
   - Front Desk (Receptionist): `123`
   - Race Control (Safety): `789`
   - Lap-line Tracker (Observer): `456`

3. **Data Persistence**: If data seems to be lost after server restart, check that the `/backend/data` directory exists and is writable.

4. **Missing Icons**: The application has been configured to work without icon files, so you can ignore any icon-related console warnings.

## User Guide

### Accessing Interfaces

The system provides different interfaces for different roles:

- **Employee Interfaces** (require access keys):
  - Front Desk: `/front-desk` (Access Key: `123`)
  - Race Control: `/race-control` (Access Key: `456`)
  - Lap-line Tracker: `/lap-line-tracker` (Access Key: `789`)

- **Public Displays** (no access key required):
  - Leader Board: `/leader-board`
  - Next Race: `/next-race`
  - Race Countdown: `/race-countdown`
  - Race Flags: `/race-flags`

### Front Desk Interface

The Front Desk interface is used by receptionists to configure race sessions and manage drivers.

To use the Front Desk interface:

1. Navigate to `/front-desk` and enter the access key (`123`).
2. Add a new race session by entering a name and clicking "Add Session".
3. Select a session from the list to manage its drivers.
4. Add drivers to the selected session by entering their names and clicking "Add Driver".
5. Remove drivers or sessions as needed using the 'X' buttons.

### Race Control Interface

The Race Control interface is used by safety officials to control the race.

To use the Race Control interface:

1. Navigate to `/race-control` and enter the access key (`456`).
2. View the upcoming race session and its assigned drivers.
3. Click "Start Race" to begin the race (only available when there's an upcoming session).
4. Use the mode buttons to change the race flag:
   - Safe (Green)
   - Hazard (Yellow)
   - Danger (Red)
   - Finish (Checkered)
5. Once the race is in "Finish" mode, click "End Session" to conclude the race.

### Lap-line Tracker Interface

The Lap-line Tracker interface is used by observers to record lap times.

To use the Lap-line Tracker interface:

1. Navigate to `/lap-line-tracker` and enter the access key (`789`).
2. When a race is in progress, you'll see buttons for each car.
3. Press the button for a car when it crosses the lap line.
4. The system will automatically calculate lap times and update the leaderboard.

### Public Displays

The public displays are designed to be shown on large screens around the racetrack:

- **Leader Board**: Shows current race standings and lap times
- **Next Race**: Shows the upcoming race session and driver assignments
- **Race Countdown**: Displays the time remaining in the current race
- **Race Flags**: Shows the current race mode as a flag

All public displays include a "Fullscreen" button for optimal viewing on large screens.

## Technical Details

- The system uses Socket.IO for real-time communication between the server and clients.
- Race data is persisted in JSON files in the `backend/data` directory.
- The frontend is built with React and uses React Router for navigation.
- Authentication is implemented using access keys stored in environment variables.

## Communication flow in the project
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


## License

This project is licensed under the MIT License. 
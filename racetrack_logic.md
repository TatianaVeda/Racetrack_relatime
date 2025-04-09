<!-- "/race/front-desk"

    Backend (socketServer.js)
        Emits:
            raceAdded: Sent when a new race is created
            raceDeleted: Sent when a race is deleted
            raceUpdated: Sent when a race is updated (edited or cars assigned)
            initialRaceData: Sent on connection with all race data
        Listeners:
            addRace: Handles creating a new race
            deleteRace: Handles deleting a race
            editRace: Handles editing race details
            assignCars: Handles assigning cars to drivers
            requestRaces: Handles requests for race data

    Frontend (FrontDesk.jsx)
        Emits:
            addRace: To create a new race
            deleteRace: To delete a race
            editRace: To update race details
            assignCars: To assign cars to drivers
            requestRaces: To request current race data
        Listeners:
            raceAdded: Updates UI when a race is added
            raceDeleted: Updates UI when a race is deleted
            raceUpdated: Updates UI when a race is updated
            initialRaceData: Updates UI with initial race data

"/race/race-control"

    Backend (socketServer.js)
        Emits:
            raceModeUpdate: Sent when flag mode changes
            currentRaceUpdated: Sent when current race changes
            nextRaceActivated: Sent when next race is set
            timer-update: Sends timer updates
            timer-stopped: Sent when timer is stopped
            raceCompleted: Sent when a race is finished
            raceSessionEnded: Sent when race session ends (cars return to pit)
            raceStarted: Sent when a race is started -->
            leaderboardUpdated: 

<!-- Listeners:
            changeRaceMode: Handles changing the flag mode
            raceFinished: Handles marking a race as finished
            endRaceSession: Handles ending a race session
            transitionToNextRace: Handles moving to the next race
            startRace: Handles starting a race
            activateRace: Handles activating a specific race
            start-timer, stop-timer: Handle timer controls
            start-lap-timer, stop-lap-timer: Handle lap timer controls

    Frontend (RaceControl.jsx)
        Emits:
            changeRaceMode: To change the flag mode
            raceFinished: To mark a race as finished
            endRaceSession: To end the race session
            transitionToNextRace: To move to the next race
            startRace: To start a race
            start-timer, stop-timer: To control race timer
            start-lap-timer, stop-lap-timer: To control lap timer
        Listeners:
            raceModeUpdate: Updates UI when flag mode changes
            currentRaceUpdated: Updates UI when current race changes
            nextRaceActivated: Updates UI when next race is set
            timer-update: Updates UI with timer changes
            timer-stopped: Updates UI when timer stops
            raceCompleted: Updates UI when race is finished
            raceSessionEnded: Updates UI when race session ends
            raceStarted: Updates UI when race starts
            initialRaceData: Updates UI with initial race data

"/race/lap-line-tracker"

    Backend (socketServer.js)
        Emits:
            leaderboardUpdate: Sent when a new lap is recorded
            lap-timer-started: Sent when lap timer starts
            lap-timer-stopped: Sent when lap timer stops
            raceCompleted: Sent when race is finished
        Listeners:
            lapCompleted: Handles recording of completed laps

    Frontend (LapLineTracker.jsx)
        Emits:
            lapCompleted: To record a completed lap
        Listeners:
            leaderboardUpdate: Updates UI with new lap data
            lap-timer-started: Updates UI when lap timer starts
            lap-timer-stopped: Updates UI when lap timer stops
            raceCompleted: Updates UI when race is finished
            initialRaceData: Updates UI with initial race data -->

"/leaderboard"

<!-- <!-- Backend (socketServer.js)
        Emits: -->
            requestLeaderboard
<!-- leaderboardUpdate: Sent when lap data changes
            timer-update: Sends timer updates
            raceModeUpdate: Sent when flag mode changes
            initialRaceData: Sent on connection with all race data
        Listeners:
            requestRaces: Handles requests for race data --> -->

    Frontend (LeaderBoard.jsx)
        Emits:
            requestLeaderboard: To request initial leaderboard data
        Listeners:
            leaderboardUpdated: Updates UI with new lap data
<!-- timer-update: Updates UI with timer changes
            raceModeUpdate: Updates UI when flag mode changes
            initialRaceData: Updates UI with initial race data -->
<!-- 
"/next-race"

    Backend (socketServer.js)
        Emits:
            nextRaceActivated: Sent when next race is set
            raceModeUpdate: Sent when flag mode changes
            initialRaceData: Sent on connection with all race data
        Listeners:
            requestRaces: Handles requests for race data

    Frontend (NextRace.jsx)
        Emits:
            requestRaces: To request current race data
        Listeners:
            nextRaceActivated: Updates UI when next race is set
            raceModeUpdate: Updates UI when flag mode changes
            initialRaceData: Updates UI with initial race data

"/race-countdown"

    Backend (socketServer.js)
        Emits:
            timer-update: Sends timer updates
            lap-finished: Sent when a lap is completed
            timer-stopped: Sent when timer is stopped
            raceCompleted: Sent when race is finished
        Listeners: None

    Frontend (RaceCountdown.jsx)
        Emits: None
        Listeners:
            timer-update: Updates UI with timer changes
            lap-finished: Updates UI when lap is completed
            timer-stopped: Updates UI when timer stops
            raceCompleted: Updates UI when race is finished

"/race-flag"

    Backend (socketServer.js)
        Emits:
            raceModeUpdate: Sent when flag mode changes
        Listeners: None

    Frontend (RaceFlag.jsx)
        Emits: None
        Listeners:
            raceModeUpdate: Updates UI when flag mode changes -->

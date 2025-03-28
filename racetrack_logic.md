
"/race/front-desk" :
    backend - socketServer.js
        emits : raceAdded, raceDeleted, raceUpdated(x2),   
        listeners : addRace, deleteRace, editRace, assignCars
    frontend - FrontDesk.jsx
        emits : editRace, addRace, deleteRace, assignCars
        listeners : -

"/race/race-control" :
    backend 
        emits :
        listeners :
    frontend
        emits :
        listeners : raceModeUpdate, currentRaceUpdated, nextRaceActivated, leaderboardUpdated, raceCompleted

"/race/lap-line-tracker" :
    backend 
        emits :
        listeners :
    frontend
        emits :
        listeners : 

"/leader-board" :
    backend 
        emits :
        listeners :
    frontend
        emits :
        listeners : 

"/next-race" :
    backend 
        emits :
        listeners :
    frontend
        emits :
        listeners : 

"/race-countdown" :
    backend 
        emits :
        listeners :
    frontend
        emits :
        listeners : 

"/race-flag" :
    backend 
        emits :
        listeners :
    frontend
        emits :
        listeners : 
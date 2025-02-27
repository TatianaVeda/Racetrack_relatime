//backend/src/routes/frontDesk.js

/* Front Desk Interface
handle viewing upcoming race sessions,
adding, removing or editing races and drivers */

import  express  from 'express';
import accessControl from '../middleware/accessControl.js';
import {
    addRaceSession,
    getAllRaceSessions, 
    deleteRaceSession,
    editRaceSession,
    assignCarsToDrivers,
    loadRaceSessions,
    saveRaceSessions,
    getNextRace, 
    attachSocketIO,
    setCurrentRace,
    raceSessions,
  } from '../models/raceSessions.js';

const router = express.Router();
const FRONT_DESK_KEY = process.env.FRONT_DESK_KEY || 'defaultKey';
router.use(accessControl(FRONT_DESK_KEY));

router.get('/', (req, res) => { // main view to all race sessions
    const sessions = getAllRaceSessions();
    res.json({ 
        message: 'Front Desk - Upcoming Races', 
        races: sessions, 
    });
});

router.post('/add', (req, res) => { // add new race session
    const { sessionName } = req.body; // get data from request body
    /* if (!sessionName ) { // check if data is valid
      return res.status(400).json({ error: 'Invalid session data' }); // response
  } */
    const newRace = addRaceSession(sessionName); // add new session
    io.emit('raceAdded', newRace); // notifying the client
    res.json({ message: `Race session ${newRace.id} added successfully`, newRace }); // response
});

router.delete('/:id', (req, res) => { // delete race session
    const { id } = req.params; // get id from request params
    const deleted = deleteRaceSession(Number(id));
    if (!deleted) {
        return res.status(404).json({ error: 'Race session not found' });
    }
        res.json({ message: `Race session ${id} deleted successfully` }); // response
});

router.put('/:id', (req, res) => { // edit race session
    const { id } = req.params;
    const updates = req.body; // get updates from request body
    const updatedSession = editRaceSession(Number(id), updates);
    if (updatedSession.error) { 
      return res.status(400).json({ error: updatedSession.error });
    }
    res.json({ message: `Race session ${id} updated successfully`, updatedSession });
  });

  //const { assignCarsToDrivers } = require('../models/raceSessions'); // import assign cars

  router.post('/assign-cars', (req, res) => {
    const { raceId, assignments } = req.body;
  
    //console.log('Received raceId:', raceId, 'Type:', typeof raceId);
    //console.log('Received assignments:', JSON.stringify(assignments, null, 2));
    console.log('Received body:', req.body);
    console.log('raceId=', req.body.raceId, 'assignments=', req.body.assignments);

    if (!raceId || !assignments || !Array.isArray(assignments)) {
      return res.status(400).json({ error: 'Race ID and valid assignments are required.' });
    }
    //const updatedRace = handleAssignCars(raceId, assignments);
    const updatedRace = assignCarsToDrivers(raceId, assignments);
  if (updatedRace.error) {
    return res.status(400).json(updatedRace);
  }
  res.json({ race: updatedRace,
    message: 'Car assignments updated successfully.',   
  });
});
/* 
    raceSessions.splice(0, raceSessions.length, ...loadRaceSessions()); // reloading raceSessions
    console.log('In-memory raceSessions after reload:', JSON.stringify(raceSessions, null, 2)); 
  
    const numericRaceId = Number(raceId); // attempt to find the race session
    const race = raceSessions.find((session) => Number(session.id) === Number(raceId));
    
    if (!race) {
      console.error('Race session not found. Available IDs:', raceSessions.map((s) => s.id));
      return res.status(404).json({ error: `Race session with ID ${numericRaceId} not found.` });
    }
    
    assignments.forEach(({ driver, car }) => {  // perform car assignments
      const driverEntry = race.drivers.find((d) => d.name === driver);
      if (!driverEntry) {
        console.warn(`Driver ${driver} not found in race session ${numericRaceId}`);
        return;
      }
      driverEntry.car = car;
      console.log(`Assigned car ${car} to driver ${driver}`);
    });
  
    saveRaceSessions();
    console.log('Updated race session:', JSON.stringify(race, null, 2));
    res.json({ message: 'Car assignments updated successfully.', race });
 */
  
export default router; // export the router for use in the main app
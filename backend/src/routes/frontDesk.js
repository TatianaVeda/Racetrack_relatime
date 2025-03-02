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
    addCarToRace,
  } from '../models/raceSessions.js';

 /*  let ioInstance = null; // socket.IO instance
  export function attachSocketIO(io) {// attach Socket.IO instance
    ioInstance = io;
  }
    */

const router = express.Router();
const FRONT_DESK_KEY = process.env.FRONT_DESK_KEY || 'defaultKey';//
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
    const newSession = addRaceSession(sessionName  ||''); // add new session
    io.emit('raceAdded', newSession); // notifying the client
    res.json({ message: `Race session ${newSession.id} added successfully`, newRace: newSession }); // response
});

router.delete('/:id', (req, res) => { // delete race session
    // get id from request params
    const deleted = deleteRaceSession(Number(req.params.id));
    if (!deleted) {
        return res.status(404).json({ error: 'Race session not found' });
    }
        res.json({ message: `Race session ${req.params.id} deleted successfully` }); // response
});

router.put('/:id', (req, res) => { // edit race session
    // get updates from request body
    const updated = editRaceSession(Number(req.params.id), req.body);
    if (updated.error) { 
      return res.status(400).json({ error: updated.error });
    }
    io.emit('raceUpdated', updated);
    res.json({ message: `Race session ${req.params.id} updated successfully`, updatedSession: updated });
  });

  //POST /front-desk/assign-cars (bulk-assign) // import assign cars
  router.post('/assign-cars', (req, res) => {
    const { raceId, assignments } = req.body;
    const updated = assignCarsToDrivers(raceId, assignments);
      if (updated.error) {
         return res.status(400).json(updated);
       } 
       io.emit('raceUpdated', updated);
       res.json({ race: updated, message: 'Car assigned',   
       });
       if (!raceId || !assignments || !Array.isArray(assignments)) {
      return res.status(400).json({ error: 'Race ID and valid assignments are required.' });
    }
    console.log('Received body:', req.body);
    console.log('raceId=', req.body.raceId, 'assignments=', req.body.assignments);

    
   
    //const updatedRace = handleAssignCars(raceId, assignments);
   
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
        saveRaceSessions();
    console.log('Updated race session:', JSON.stringify(race, null, 2));
    res.json({ message: 'Car assignments updated successfully.', race });
 */
  
export default router; // export the router for use in the main app
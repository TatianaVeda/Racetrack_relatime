//backend/src/routes/frontDesk.js

/* Front Desk Interface
handle viewing upcoming race sessions,
adding, removing or editing races and drivers */

const express = require('express');
const accessControl = require('../middleware/accessControl');
const {
    addRaceSession,
    getAllRaceSessions, 
    deleteRaceSession,
    editRaceSession,
  } = require('../models/raceSessions');

const router = express.Router();

const FRONT_DESK_KEY = process.env.FRONT_DESK_KEY || 'defaultKey';
console.log("Backend API URL:", process.env.API_URL);

router.use(accessControl(FRONT_DESK_KEY));

router.get('/', (req, res) => { // main view to all race sessions
    const sessions = getAllRaceSessions();
    res.json({ 
        message: 'Front Desk - Upcoming Races', 
        races: sessions, 
    });
});

router.post('/add', async (req, res) => { // add new race session
    const { sessionName, drivers } = req.body; // get data from request body
    if (!sessionName || !Array.isArray(drivers)) { // check if data is valid
        return res.status(400).json({ error: 'Invalid session data' }); // response
    }

    const newSession = await addRaceSession(sessionName, drivers); // add new session
    io.emit('raceAdded', newSession); // notifying the client
    res.json({ message: `Race session ${newSession.id} added successfully`, newSession }); // response
});

router.delete('/:id', (req, res) => { // delete race session
    const { id } = req.params; // get id from request params
    const deletedSession = deleteRaceSession(Number(id));
    if (!deletedSession) {
        return res.status(404).json({ error: 'Race session not found' });
    }
        res.json({ message: `Race session ${id} deleted successfully` }); // response
});

router.put('/:id', (req, res) => { // edit race session
    const { id } = req.params;
    const updates = req.body; // get updates from request body
    const updatedSession = editRaceSession(Number(id), updates);
    if (!updatedSession) { 
      return res.status(404).json({ error: 'Race session not found' });
    }
    res.json({ message: `Race session ${id} updated successfully`, updatedSession });
  });

  const { assignCarsToDrivers } = require('../models/raceSessions'); // import assign cars

  router.put('/assign-cars', (req, res) => {
    const { raceId, assignments } = req.body;
  
    console.log('DEBUG: Received request for assign-cars');
    console.log('DEBUG: Current raceSessions:', JSON.stringify(raceSessions, null, 2)); // Log the entire raceSessions array
    console.log('DEBUG: Received raceId:', raceId);
    console.log('DEBUG: Received assignments:', JSON.stringify(assignments, null, 2));
  
    if (!raceId || !assignments) {
      return res.status(400).json({ error: 'Race ID and assignments are required.' });
    }
  
    const result = assignCarsToDrivers(raceId, assignments);
    if (result.error) {
      console.error('DEBUG: Error in assignCarsToDrivers:', result.error);
      return res.status(404).json({ error: result.error });
    }
  
    console.log('DEBUG: Updated race:', JSON.stringify(result, null, 2));
    res.json({ message: 'Car assignments updated successfully.', race: result });
  });
 
  
module.exports = router; // export the router for use in the main app
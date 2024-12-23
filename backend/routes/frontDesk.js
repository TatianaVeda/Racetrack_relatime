//frontDesk.js

/* This route will handle requests related to the Front Desk Interface, such as:
Viewing upcoming race sessions.
Adding, removing, or editing races and drivers. */

const express = require('express');
const router = express.Router();

let raceSession = []; // temporary data saving

router.get('/', (req, res) => { // main view to all race sessions
    res.json({ // response
        message: 'Front Desk - Upcoming Races', 
        races: raceSession, 
    });
});

router.post('/add', (req, res) => { // add new race session
    const { sessionName, drivers } = req.body; // get data from request body
    if (!sessionName || !Array.isArray(drivers)) { // check if data is valid
        return res.status(400).json({ message: 'Invalid session data' }); // response
    }

    const newSession = { // create new race session
        id: raceSession.length + 1, // generate id
        sessionName, 
        drivers,
    };
    raceSession.push(newSession); // add new race session to array
    res.json({ message: `Race session ${id} added successfully`, newSession }); // response
    });

router.delete('/:id', (req, res) => { // delete race session
    const { id } = req.params; // get id from request params
    const index = raceSession.findIndex((session) => session.id == id); // find index of race session
    if (index === -1) { // if race session not found
        return res.status(404).json({ error: 'Race session not found' }); // response
    }
    raceSession.splice(index, 1); // remove race session from array
    res.json({ message: 'Race session ${id} deleted successfully' }); // response
});

module.exports = router;
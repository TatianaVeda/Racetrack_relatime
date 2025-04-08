// backend/src/routes/lapLineTracker.js

import express from 'express';
import {accessControl} from '../middleware/accessControl.js';
//import { addLap, getLapsForRace, resetLapsForRace } from '../models/lapLineTracker.js';

const router = express.Router();
const REACT_APP_LAP_LINE_TRACKER_KEY = process.env.REACT_APP_LAP_LINE_TRACKER_KEY || 'defaultKey';
router.use(accessControl(REACT_APP_LAP_LINE_TRACKER_KEY));

router.get('/', (req, res) => {
    console.log('Access Key Validated Successfully');
    res.status(200).json({ message: 'Access granted to Lap Line Tracker.' });
});  

router.post('/add', (req, res) => { // add a lap for a driver
    const raceId = Number(req.body.raceId); //conversion to number
    const { driver, car, lapTime } = req.body;

    if (!raceId || !driver || !car || lapTime == null) {
        return res.status(400).json({ error: 'raceId, driver, car, and lapTime are required.' });
    }

    const lapEntry = addLap(raceId, driver, car, lapTime);
    if (lapEntry.error) {
        return res.status(400).json({ error: lapEntry.error });
    }

    res.status(201).json(lapEntry);
});

router.get('/:raceId', (req, res) => { // get  laps for a specific race
    console.log('Lap Tracker Route Reached');
    const { raceId } = req.params;

    if (!raceId) {
        return res.status(400).json({ error: 'raceId is required.' });
    }

    const lapsForRace = getLapsForRace(Number(raceId));
    res.status(200).json(lapsForRace);
});

router.post('/reset/:raceId', (req, res) => { // reset laps for a specific race
    const { raceId } = req.params;

    if (!raceId) {
        return res.status(400).json({ error: 'raceId is required.' });
    }

    const result = resetLapsForRace(Number(raceId));
    res.status(200).json(result);
});

export default router;
export { router as lapLineTrackerRoutes};

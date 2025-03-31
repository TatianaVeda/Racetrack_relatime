import socket from '../config/socket.js';
/**
 * Updates race sessions data across the application
 * Call this function after any operation that modifies race data
 * to ensure all views are in sync with the server
 */
export const updateRaceSessions = () => {
    console.log("Requesting race data update from server");
    socket.emit("requestRaces");
};
/**
 * Adds a new race session
 * @param {Object} raceData - Race data to add
 */
export const addRaceSession = (raceData) => {
    socket.emit("addRace", raceData);
    updateRaceSessions();
};
/**
 * Deletes a race session
 * @param {number} id - Race ID to delete
 */
export const deleteRaceSession = (id) => {
    socket.emit("deleteRace", { id });
    updateRaceSessions();
};
/**
 * Edits a race session
 * @param {number} id - Race ID to edit
 * @param {Object} updatedData - New race data
 */
export const editRaceSession = (id, updatedData) => {
    socket.emit("editRace", { id, updatedData });
    updateRaceSessions();
};
/**
 * Assigns cars to a race
 * @param {number} raceId - Race ID
 * @param {Array} assignments - Car/driver assignments
 */
export const assignCarsToRace = (raceId, assignments) => {
    socket.emit("assignCars", { raceId, assignments });
    updateRaceSessions();
};
/**
 * Changes race mode
 * @param {string} mode - New race mode
 */
export const changeRaceMode = (mode) => {
    console.log(`Changing race mode to: ${mode}`);
    // Emit the event without waiting for an update
    socket.emit("changeRaceMode", mode);
    // Request an update separately
    setTimeout(() => updateRaceSessions(), 100);
};
/**
 * Marks a race as finished
 * This will signal to the server that the race is complete, but cars haven't yet returned
 */
export const finishRace = () => {
    console.log("Finishing race - sending raceFinished event");
    // Explicitly stop the timer when finishing a race
    socket.emit("stop-timer");
    socket.emit("raceFinished");
    updateRaceSessions();
};
/**
 * Ends the race session completely
 * This signals that cars have returned and the race is fully complete
 */
export const endRaceSession = () => {
    console.log("Ending race session - sending endRaceSession event");
    socket.emit("endRaceSession");
    updateRaceSessions();
};
/**
 * Transitions to the next race in queue
 */
export const transitionToNextRace = () => {
    socket.emit("transitionToNextRace");
    updateRaceSessions();
};
/**
 * Starts a race
 * @param {number} duration - Race duration in seconds
 */
export const startRace = (duration = 600) => {
    socket.emit("activateRace", { status: 'active' });
    socket.emit("startRace");
    socket.emit("start-timer", duration);
    socket.emit("start-lap-timer");
    updateRaceSessions();
}; 
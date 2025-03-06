import { Server } from 'socket.io';

let ioInstance = null;
let raceData = [];
let flagMode = null;
let currentRace = null;
let nextRace = null;

export function initSocket(server) {
  if (!ioInstance) {
    ioInstance = new Server(server, {
      cors: { origin: "*", methods: ["GET", "POST"], credentials: true },
    });

    ioInstance.on("connection", (socket) => {
      console.log(`Client connected: ${socket.id}`);

      
      socket.emit("initialRaceData", raceData);

      socket.on("addRace", (newRace) => {
        newRace.id = Date.now(); // Generate a unique ID
        raceData.push(newRace);
        ioInstance.emit("raceAdded", newRace);
      });

      socket.on("deleteRace", ({ id }) => {
        raceData = raceData.filter((race) => race.id !== id);
        ioInstance.emit("raceDeleted", { id });
      });

      socket.on("editRace", ({ id, updatedData }) => {
        raceData = raceData.map((race) =>
          race.id === id ? { ...race, ...updatedData } : race
        );
        ioInstance.emit("raceUpdated", { id, ...updatedData });
      });

      socket.on("assignCars", ({ raceId, assignments }) => {
        raceData = raceData.map((race) =>
          race.id === raceId ? { ...race, assignments } : race
        );
        ioInstance.emit("raceUpdated", { raceId, assignments });
      });

      socket.on("updateFlagMode", (mode) => {
        flagMode = mode;
        ioInstance.emit("raceModeUpdate", { mode });
      });

      socket.on("updateCurrentRace", (race) => {
        currentRace = race;
        ioInstance.emit("currentRaceUpdated", race);
      });

      socket.on("activateNextRace", (race) => {
        nextRace = race;
        ioInstance.emit("nextRaceActivated", race);
      });

      socket.on("disconnect", () => {
        console.log(`Client disconnected: ${socket.id}`);
      });
    });

    console.log("WebSocket server initialized");
  } else {
    console.log("WebSocket server already initialized.");
  }

  return ioInstance;
}

export function getSocketInstance() {
  if (!ioInstance) {
    console.error("WebSocket instance is not initialized.");
  }
  return ioInstance;
}

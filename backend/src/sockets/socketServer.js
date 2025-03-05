import { Server } from 'socket.io';

let ioInstance = null;

export function initSocket(server) {
  if (!ioInstance) {
    ioInstance = new Server(server, {
      cors: { origin: "*", methods: ["GET", "POST"], credentials: true },
    });

    ioInstance.on("connection", (socket) => {
      console.log(`✅ Client connected: ${socket.id}`);

      socket.on("disconnect", () => {
        console.log(`❌ Client disconnected: ${socket.id}`);
      });
    });

    console.log("✅ WebSocket server initialized");
  } else {
    console.log("⚠️ WebSocket server already initialized.");
  }

  return ioInstance;
}

export function getSocketInstance() {
  if (!ioInstance) {
    console.error("❌ WebSocket instance is not initialized.");
  }
  return ioInstance;
}

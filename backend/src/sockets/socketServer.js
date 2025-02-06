const { Server } = require("socket.io");

let ioInstance = null; // store the io instance globally

function initSocket(server) { // initialize the WebSocket server
  if (!ioInstance) { // check if the instance is already initialized
    ioInstance = new Server(server, { // create a new instance
      cors: {
        origin: "*",
        methods: ["GET", "POST"],
        credentials: true,
      },
    });

    ioInstance.on("connection", (socket) => { // handle new connections
      console.log(`A client connected: ${socket.id}`);

      socket.on("message", (msg) => { // handle incoming messages
        console.log(`Received message: ${msg}`);
        socket.send("Hello from server!");
      });

      socket.on("disconnect", () => { // handle disconnections
        console.log(`Client disconnected: ${socket.id}`);
      });
    });

    console.log("WebSocket server initialized");
  }

  return ioInstance;
}

function getSocketInstance() {
  if (!ioInstance) {
    console.error("WebSocket instance is not initialized.");
  }
  return ioInstance;
}

module.exports = { initSocket, getSocketInstance };

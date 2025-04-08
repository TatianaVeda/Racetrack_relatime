//frontend/src/config/socket.js

import { io } from "socket.io-client";

const socket = io(process.env.REACT_APP_WS_URL || "ws://localhost:8080",{
     transports: ["websocket"],
     withCredentials: true,
     reconnection: true,
    });
socket.on("connect", () => {
    console.log("✅ WebSocket Connected:", socket.connected);
    });
      
socket.on('connect_error', (err) => {
  console.error(`Connection error: ${err.message}`);
    });

console.log("🔌 WebSocket Connected?", socket.connected);
window.socket = socket;

export default socket;
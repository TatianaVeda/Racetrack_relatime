//frontend/src/config/socket.js

import { io } from "socket.io-client";

const socket = io(process.env.REACT_APP_URL || "http://localhost:8080",{
     transports: ["websocket"],
     withCredentials: true
    });

console.log("🔌 WebSocket Connected?", socket.connected);
window.socket = socket;

export default socket;
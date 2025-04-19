import { io } from 'socket.io-client';

// Instead of a single socket instance, we'll keep a map of roles to socket instances
const socketMap = new Map();

// Initialize socket connection
export const initSocket = (role, accessKey) => {
  // Create socket connection with authentication
  const socket = io({
    auth: {
      role,
      accessKey
    },
    // Use the same origin as the frontend
    path: '/socket.io',
    // Add reconnection settings
    reconnection: true,
    reconnectionAttempts: 5,
    reconnectionDelay: 1000,
    // Add timeout settings
    timeout: 20000,
    // Add transport settings
    transports: ['websocket', 'polling'],
    // Add secure connection settings for ngrok
    secure: true,
    rejectUnauthorized: false
  });

  // Store this socket in our map
  socketMap.set(role, socket);
  
  return socket;
};

// Get the socket instance
export const getSocket = () => {
  // Check if any socket is available
  if (socketMap.size === 0) {
    throw new Error('Socket not initialized. Call initSocket first.');
  }
  
  // Return the first available socket
  return socketMap.values().next().value;
};

// Connect with public role (no access key needed)
export const connectAsPublic = (role = 'public') => {
  // If we already have a socket for this role, return it
  if (socketMap.has(role)) {
    return socketMap.get(role);
  }
  
  // Otherwise create a new one
  return initSocket(role, null);
};

// Disconnect the socket
export const disconnectSocket = () => {
  for (const socket of socketMap.values()) {
    socket.disconnect();
  }
  socketMap.clear();
}; 
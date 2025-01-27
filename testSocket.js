const { io } = require('socket.io-client');

// Connect to the backend server
const socket = io('http://localhost:5000');

// Emit the 'lapCompleted' event
socket.emit('lapCompleted', {
  raceId: 1,
  driver: 'Driver A',
  car: 101,
  lapTime: 123.45,
});

socket.on('lapCompleted', (lapEntry) => {
  console.log('Lap Completed Event Acknowledged:', lapEntry);
});

// Listen for any errors or other events
socket.on('connect', () => {
  console.log('Connected to the backend Socket.IO server');
});

socket.on('disconnect', () => {
  console.log('Disconnected from the backend Socket.IO server');
});

socket.on('connect_error', (err) => {
  console.error('Connection Error:', err.message);
});

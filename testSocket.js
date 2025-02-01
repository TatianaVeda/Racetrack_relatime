const io = require('socket.io-client');
const socket = io("http://localhost:5000", { transports: ["websocket"] });

socket.on("connect", () => {
    console.log("Connected to Socket.IO!");

    console.log("Requesting leaderboard data...");
    socket.emit("requestLeaderboard");
    socket.emit("lapCompleted", { raceId: 2, driver: "Driver X", car: "Car 3", lapTime: 52.3 });

    socket.on("leaderboardFetched", (data) => {
        console.log("Leaderboard Data Received:", data);
    });

    setTimeout(() => {
        console.log("Sending lapCompleted event...");
        socket.emit("lapCompleted", { raceId: 2, driver: "Driver X", car: "Car 3", lapTime: 52.3 });

        setTimeout(() => {
            console.log("Requesting leaderboard again...");
            socket.emit("requestLeaderboard");
        }, 2000);

    }, 1000);

    setTimeout(() => {
        console.log("Disconnecting...");
        socket.disconnect();
    }, 5000);
});

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const leaderboardFile = path.resolve(__dirname, '../data/leaderboard.json');

// Sample leaderboard data
const sampleLeaderboard = [
  {
    car: 3,
    driver: "John Doe",
    lapTimes: [120.5, 118.2, 117.8, 116.5],
    fastestLap: 116.5,
    currentLap: 4,
    lastLapTimestamp: Date.now() - 10000
  },
  {
    car: 5,
    driver: "Jane Smith",
    lapTimes: [121.0, 119.5, 118.8, 117.2],
    fastestLap: 117.2,
    currentLap: 4,
    lastLapTimestamp: Date.now() - 8000
  },
  {
    car: 7,
    driver: "Bob Johnson",
    lapTimes: [122.5, 120.8, 119.5],
    fastestLap: 119.5,
    currentLap: 3,
    lastLapTimestamp: Date.now() - 15000
  },
  {
    car: 12,
    driver: "Alice Brown",
    lapTimes: [123.0, 121.5, 120.2],
    fastestLap: 120.2,
    currentLap: 3,
    lastLapTimestamp: Date.now() - 12000
  }
];

// Write the sample data to the leaderboard file
try {
  fs.writeFileSync(leaderboardFile, JSON.stringify(sampleLeaderboard, null, 2));
  console.log("✅ Sample leaderboard data written successfully!");
} catch (err) {
  console.error("❌ Error writing sample leaderboard data:", err.message);
} 
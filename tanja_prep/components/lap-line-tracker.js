//Разработайте интерфейс с большими кнопками для планшета.
//Используйте состояние (useState) для хранения информации о круге.



import React, { useState, useEffect } from 'react';
import { io } from 'socket.io-client';

const LapLineTracker = () => {
    const [laps, setLaps] = useState({});
    const socket = io(process.env.REACT_APP_API_URL);

    useEffect(() => {
        socket.on('updateLaps', (updatedLaps) => setLaps(updatedLaps));
    }, []);

    const handleLap = (carId) => {
        socket.emit('lapCompleted', { carId });
    };

    return (
        <div>
            {Object.keys(laps).map((carId) => (
                <button
                    key={carId}
                    style={{ width: '100px', height: '100px', fontSize: '24px' }}
                    onClick={() => handleLap(carId)}
                >
                    Car {carId}: {laps[carId]} laps
                </button>
            ))}
        </div>
    );
};

export default LapLineTracker;
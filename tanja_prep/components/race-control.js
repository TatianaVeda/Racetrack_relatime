//Используйте кнопки для управления режимами гонки (Safe, Hazard, Danger, Finish).
//Подключите Socket.IO для отправки команд серверу.

const RaceControl = () => {
    const socket = io(process.env.REACT_APP_API_URL);

    const changeRaceMode = (mode) => {
        socket.emit('changeRaceMode', mode);
    };

    return (
        <div>
            <button onClick={() => changeRaceMode('Safe')}>Safe</button>
            <button onClick={() => changeRaceMode('Hazard')}>Hazard</button>
            <button onClick={() => changeRaceMode('Danger')}>Danger</button>
            <button onClick={() => changeRaceMode('Finish')}>Finish</button>
        </div>
    );
};
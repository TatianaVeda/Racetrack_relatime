# Описание проекта

## Модели

### leaderboard.js
- **leaderboard**: Массив для хранения записей кругов.
- **ioInstance**: Переменная для хранения экземпляра socket.io.
- **leaderboardFile**: Путь к файлу данных таблицы лидеров.
- **Функции**:
  - `emitEvent(eventName, data)`: Отправляет событие с заданным именем и данными.
  - `loadLeaderboard()`: Загружает данные таблицы лидеров из файла.
  - `resetLeaderboard()`: Сбрасывает данные таблицы лидеров.
  - `updateLeaderboard(car, driver, lapTime)`: Обновляет таблицу лидеров новыми данными круга.
  - `getLeaderboard()`: Получает текущую таблицу лидеров.

### raceSessions.js
- **raceSessions**: Массив для хранения данных сессий гонок.
- **currentRace**: Хранит текущую сессию гонки.
- **nextRace**: Хранит следующую сессию гонки.
- **flagMode**: Представляет текущий режим флага.
- **Функции**:
  - `loadRaceSessions()`: Загружает данные сессий гонок из файла.
  - `addRaceSession(sessionName)`: Добавляет новую сессию гонки.
  - `editRaceSession(raceId, updated)`: Редактирует существующую сессию гонки.
  - `assignCarsToDrivers(raceId, assignments)`: Назначает автомобили водителям для гонки.
  - `setCurrentRace(raceId, mode)`: Устанавливает текущую сессию гонки.
  - `updateRaceMode(mode)`: Обновляет режим текущей гонки.

### lapLineTracker.js
- **laps**: Массив для хранения времени кругов.
- **ioInstance**: Переменная для хранения экземпляра socket.io.
- **lapsFilePath**: Путь к файлу данных кругов.
- **Функции**:
  - `attachSocketIO(io)`: Присоединяет экземпляр socket.io.
  - `emitEvent(eventName, data)`: Отправляет событие с заданным именем и данными.
  - `loadLaps()`: Загружает данные кругов из файла.
  - `saveLaps()`: Сохраняет данные кругов в файл.
  - `addLap(raceId, car, driver, lapTime)`: Добавляет новую запись круга.
  - `getLapsForRace(raceId)`: Получает круги для конкретной гонки.
  - `resetLapsForRace(raceId)`: Сбрасывает круги для конкретной гонки.

Этот документ предоставляет обзор ключевых компонентов и их ролей в проекте. 
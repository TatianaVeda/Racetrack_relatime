const FrontDesk = () => {
    const [drivers, setDrivers] = useState([]);
    const [name, setName] = useState('');

    const addDriver = () => {
        axios.post(`${process.env.REACT_APP_API_URL}/drivers`, { name })
            .then(() => {
                setDrivers([...drivers, name]);
                setName('');
            });
    };

    return (
        <div>
            <h1>Drivers</h1>
            <ul>
                {drivers.map((driver, index) => (
                    <li key={index}>{driver}</li>
                ))}
            </ul>
            <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Driver name"
            />
            <button onClick={addDriver}>Add Driver</button>
        </div>
    );
};
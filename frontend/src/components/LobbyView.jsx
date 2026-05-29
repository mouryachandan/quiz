export default function LobbyView({ roomId, hostName, users, isHost, onStartQuiz }) {
  return (
    <section className="card lobby-card">
      <div className="lobby-header">
        <div>
          <p className="label">Room code</p>
          <h2>{roomId}</h2>
          <p className="meta">Host: {hostName} {isHost && '(you)'}</p>
        </div>
        {isHost ? (
          <button className="primary" onClick={onStartQuiz} disabled={users.length < 2}>
            {users.length < 2 ? 'Waiting for players' : 'Start quiz'}
          </button>
        ) : (
          <div className="status-pill">Waiting for host</div>
        )}
      </div>

      <div className="participant-panel">
        <h3>Connected players</h3>
        {users.length === 0 ? (
          <p className="help-text">No players yet. Share the room code above.</p>
        ) : (
          <ul>
            {users.map((player) => (
              <li key={player.name}>{player.name}</li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}

export default function EntryView({ name, roomId, onNameChange, onRoomIdChange, onCreateRoom, onJoinRoom }) {
  return (
    <section className="card entry-card">
      <h2>Create or join a live quiz</h2>
      <p className="lead">Start a room, share the code, and compete in real time with synchronized questions and timers.</p>

      <label>
        Display name
        <input value={name} onChange={onNameChange} placeholder="e.g. Alex" />
      </label>

      <div className="actions-row">
        <button className="primary" onClick={onCreateRoom}>Create room</button>
      </div>

      <div className="divider">Or join an existing room</div>

      <label>
        Room code
        <input value={roomId} onChange={onRoomIdChange} placeholder="ABC123" />
      </label>

      <div className="actions-row">
        <button onClick={onJoinRoom}>Join room</button>
      </div>
    </section>
  );
}

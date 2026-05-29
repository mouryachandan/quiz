export default function SummaryView({ scoreboard, onReset }) {
  return (
    <section className="card summary-card">
      <div className="summary-header">
        <div>
          <h2>Quiz complete</h2>
          <p className="help-text">Here are the final scores for everyone who played.</p>
        </div>
        <button className="secondary" onClick={onReset}>Go back home</button>
      </div>

      <div className="scoreboard">
        {scoreboard.map((player, index) => (
          <div key={player.name} className="score-row">
            <span>{index + 1}. {player.name}</span>
            <strong>{player.score}</strong>
          </div>
        ))}
      </div>
    </section>
  );
}

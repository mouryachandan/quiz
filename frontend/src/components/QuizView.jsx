export default function QuizView({ questionState, countdown, selectedAnswer, onSelectAnswer, results }) {
  return (
    <section className="card quiz-card">
      <div className="quiz-banner">
        <div>
          <span className="label">Question</span>
          <h2>{questionState.currentQuestionIndex + 1} / {questionState.totalQuestions}</h2>
        </div>
        <div className="timer-panel">
          <span className="label">Time left</span>
          <div className="timer-pill">{countdown}s</div>
        </div>
      </div>

      <div className="question-box">
        <p>{questionState.question.text}</p>
      </div>

      <div className="options-grid">
        {questionState.question.options.map((option, index) => {
          const selected = selectedAnswer === index;
          const isAnswerConfirmed = results !== null;
          return (
            <button
              key={index}
              className={`option-button ${selected ? 'selected' : ''} ${isAnswerConfirmed ? 'disabled' : ''}`}
              disabled={isAnswerConfirmed}
              onClick={() => onSelectAnswer(index)}
            >
              {option}
            </button>
          );
        })}
      </div>

      {results && (
        <div className="results-panel">
          <h3>Question results</h3>
          <p className="help-text">Correct answer: <strong>{questionState.question.options[results.correctIndex]}</strong></p>
          <div className="results-list">
            {results.results.map((entry) => (
              <div key={entry.name} className={`result-item ${entry.correct ? 'correct' : 'wrong'}`}>
                <span>{entry.name}</span>
                <span>{entry.correct ? 'Correct' : 'Incorrect'}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}

import { useEffect, useMemo, useState } from 'react';
import { socket } from './socket';
import EntryView from './components/EntryView';
import LobbyView from './components/LobbyView';
import QuizView from './components/QuizView';
import SummaryView from './components/SummaryView';

function App() {
  const [view, setView] = useState('entry');
  const [name, setName] = useState('');
  const [roomId, setRoomId] = useState('');
  const [hostName, setHostName] = useState('');
  const [isHost, setIsHost] = useState(false);
  const [users, setUsers] = useState([]);
  const [questionState, setQuestionState] = useState(null);
  const [selectedAnswer, setSelectedAnswer] = useState(null);
  const [countdown, setCountdown] = useState(0);
  const [message, setMessage] = useState('Welcome! Create a room or join with a code.');
  const [results, setResults] = useState(null);
  const [scoreboard, setScoreboard] = useState([]);

  useEffect(() => {
    socket.connect();

    socket.on('roomCreated', ({ roomId, hostName }) => {
      setRoomId(roomId);
      setHostName(hostName);
      setIsHost(true);
      setView('lobby');
      setMessage('Room created. Share the code with players.');
    });

    socket.on('joinSuccess', ({ roomId, hostName }) => {
      setRoomId(roomId);
      setHostName(hostName);
      setIsHost(false);
      setView('lobby');
      setMessage('Joined the room. Waiting for the host to begin.');
    });

    socket.on('connectedUsers', (participants) => {
      setUsers(participants);
    });

    socket.on('question', (payload) => {
      setQuestionState(payload);
      setSelectedAnswer(null);
      setResults(null);
      setView('quiz');
    });

    socket.on('questionResult', (payload) => {
      setResults(payload);
      setScoreboard(payload.scores || []);
    });

    socket.on('quizEnded', ({ scores }) => {
      setScoreboard(scores);
      setView('summary');
      setMessage('The quiz is over. See final rankings below.');
    });

    socket.on('errorMessage', (error) => {
      setMessage(error);
    });

    return () => {
      socket.off('roomCreated');
      socket.off('joinSuccess');
      socket.off('connectedUsers');
      socket.off('question');
      socket.off('questionResult');
      socket.off('quizEnded');
      socket.off('errorMessage');
      socket.disconnect();
    };
  }, []);

  useEffect(() => {
    if (!questionState) {
      setCountdown(0);
      return;
    }

    const interval = setInterval(() => {
      const start = Date.parse(questionState.startTime);
      const elapsed = (Date.now() - start) / 1000;
      setCountdown(Math.max(0, Math.ceil(questionState.duration - elapsed)));
    }, 100);

    return () => clearInterval(interval);
  }, [questionState]);

  const sortedScoreboard = useMemo(
    () => [...scoreboard].sort((a, b) => b.score - a.score),
    [scoreboard]
  );

  const canStartQuiz = isHost && users.length >= 1 && view === 'lobby';
  const canAnswer = view === 'quiz' && !results && countdown > 0;

  const handleCreateRoom = () => {
    if (!name.trim()) {
      setMessage('Please enter your name before creating a room.');
      return;
    }
    socket.emit('createRoom', { name: name.trim() });
  };

  const handleJoinRoom = () => {
    if (!name.trim() || !roomId.trim()) {
      setMessage('Enter both your name and the room code.');
      return;
    }
    socket.emit('joinRoom', { roomId: roomId.trim().toUpperCase(), name: name.trim() });
  };

  const handleStartQuiz = () => socket.emit('startQuiz', { roomId });

  const handleSubmitAnswer = (index) => {
    if (!canAnswer) return;
    setSelectedAnswer(index);
    socket.emit('submitAnswer', { roomId, answerIndex: index });
  };

  const handleReset = () => {
    setView('entry');
    setQuestionState(null);
    setResults(null);
    setScoreboard([]);
    setRoomId('');
    setHostName('');
    setUsers([]);
    setIsHost(false);
    setMessage('Ready for a new quiz?');
  };

  return (
    <div className="app-shell">
      <header>
        <div>
          <span className="eyebrow">Realtime quiz</span>
          <h1>Live multiplayer quiz</h1>
          <p className="subtitle">Join a room, answer timed questions, and watch scores update for everyone.</p>
        </div>
      </header>

      <div className="status-banner">{message}</div>

      {view === 'entry' && (
        <EntryView
          name={name}
          roomId={roomId}
          onNameChange={(e) => setName(e.target.value)}
          onRoomIdChange={(e) => setRoomId(e.target.value)}
          onCreateRoom={handleCreateRoom}
          onJoinRoom={handleJoinRoom}
        />
      )}

      {view === 'lobby' && (
        <LobbyView
          roomId={roomId}
          hostName={hostName}
          users={users}
          isHost={isHost}
          onStartQuiz={handleStartQuiz}
        />
      )}

      {view === 'quiz' && questionState && (
        <QuizView
          questionState={questionState}
          countdown={countdown}
          selectedAnswer={selectedAnswer}
          onSelectAnswer={handleSubmitAnswer}
          results={results}
        />
      )}

      {view === 'summary' && (
        <SummaryView scoreboard={sortedScoreboard} onReset={handleReset} />
      )}
    </div>
  );
}

export default App;

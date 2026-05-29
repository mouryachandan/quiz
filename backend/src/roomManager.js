const { prisma } = require('./db');
const { customAlphabet } = require('nanoid');

const ROOM_ID_LENGTH = 6;
const generateRoomId = customAlphabet('ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789', ROOM_ID_LENGTH);
const activeTimers = new Map();

async function createRoom(hostName) {
  const roomId = generateRoomId();
  const quiz = await prisma.quiz.findUnique({ where: { name: 'General Knowledge' } });
  if (!quiz) {
    throw new Error('Default quiz not found');
  }

  await prisma.room.create({
    data: {
      roomId,
      hostName,
      status: 'waiting',
      currentQuestionIndex: 0,
      quizId: quiz.id,
      timerSeconds: 10
    }
  });
  return { roomId, hostName };
}

async function getRoom(roomId) {
  return prisma.room.findUnique({ where: { roomId } });
}

async function getParticipants(roomId) {
  return prisma.participant.findMany({
    where: { roomId },
    orderBy: { joinedAt: 'asc' },
    select: { name: true, score: true, answeredCurrent: true, lastAnswerIndex: true }
  });
}

async function addParticipant(roomId, name, socketId) {
  const existing = await prisma.participant.findFirst({ where: { roomId, name } });
  if (existing) {
    await prisma.participant.update({
      where: { id: existing.id },
      data: { socketId, joinedAt: new Date() }
    });
  } else {
    await prisma.participant.create({
      data: { roomId, name, socketId }
    });
  }
  return getParticipants(roomId);
}

async function removeParticipant(socketId) {
  const participant = await prisma.participant.findFirst({ where: { socketId } });
  if (!participant) {
    return null;
  }
  const roomId = participant.roomId;
  await prisma.participant.delete({ where: { id: participant.id } });
  return roomId;
}

async function getQuestions(roomId) {
  const room = await getRoom(roomId);
  if (!room) return [];
  const questions = await prisma.question.findMany({
    where: { quizId: room.quizId },
    orderBy: { id: 'asc' }
  });
  return questions.map((row) => ({
    id: row.id,
    question: row.question,
    options: row.options,
    answerIndex: row.answerIndex
  }));
}

async function submitAnswer(roomId, socketId, answerIndex) {
  await prisma.participant.updateMany({
    where: { roomId, socketId, answeredCurrent: false },
    data: { answeredCurrent: true, lastAnswerIndex: answerIndex }
  });
}

async function broadcastConnectedUsers(io, roomId) {
  const participants = await getParticipants(roomId);
  io.to(roomId).emit('connectedUsers', participants.map((user) => ({ name: user.name, score: user.score })));
}

async function createQuestionBroadcast(roomId, io) {
  const room = await getRoom(roomId);
  if (!room) return;

  const questions = await getQuestions(roomId);
  if (!questions.length || room.currentQuestionIndex >= questions.length) {
    await finishQuiz(roomId, io);
    return;
  }

  const question = questions[room.currentQuestionIndex];
  const startTime = new Date();

  await prisma.room.update({
    where: { roomId },
    data: { questionStartedAt: startTime }
  });

  await prisma.participant.updateMany({
    where: { roomId },
    data: { answeredCurrent: false, lastAnswerIndex: null }
  });

  io.to(roomId).emit('question', {
    question: {
      id: question.id,
      text: question.question,
      options: question.options
    },
    currentQuestionIndex: room.currentQuestionIndex,
    totalQuestions: questions.length,
    duration: room.timerSeconds,
    startTime: startTime.toISOString()
  });

  clearTimer(roomId);
  const timeout = setTimeout(() => endQuestion(roomId, io), room.timerSeconds * 1000);
  activeTimers.set(roomId, timeout);
}

function clearTimer(roomId) {
  const timer = activeTimers.get(roomId);
  if (timer) {
    clearTimeout(timer);
    activeTimers.delete(roomId);
  }
}

async function endQuestion(roomId, io) {
  clearTimer(roomId);
  const room = await getRoom(roomId);
  if (!room || room.status !== 'started') {
    return;
  }

  const questions = await getQuestions(roomId);
  const question = questions[room.currentQuestionIndex];
  if (!question) {
    await finishQuiz(roomId, io);
    return;
  }

  const participants = await prisma.participant.findMany({ where: { roomId } });

  await prisma.participant.updateMany({
    where: { roomId, lastAnswerIndex: question.answerIndex },
    data: { score: { increment: 1 } }
  });

  const results = participants.map((player) => ({
    name: player.name,
    answerIndex: player.lastAnswerIndex,
    correct: player.lastAnswerIndex === question.answerIndex
  }));

  const scoreRes = await getParticipants(roomId);

  io.to(roomId).emit('questionResult', {
    questionId: question.id,
    correctIndex: question.answerIndex,
    results,
    scores: scoreRes,
    nextQuestionInSeconds: 3
  });

  const nextIndex = room.currentQuestionIndex + 1;
  if (nextIndex >= questions.length) {
    const timeout = setTimeout(() => finishQuiz(roomId, io), 3000);
    activeTimers.set(roomId, timeout);
  } else {
    await prisma.room.update({ where: { roomId }, data: { currentQuestionIndex: nextIndex } });
    const timeout = setTimeout(() => createQuestionBroadcast(roomId, io), 3000);
    activeTimers.set(roomId, timeout);
  }
}

async function finishQuiz(roomId, io) {
  clearTimer(roomId);
  await prisma.room.update({ where: { roomId }, data: { status: 'ended' } });
  const scoreRes = await getParticipants(roomId);
  io.to(roomId).emit('quizEnded', { scores: scoreRes });
}

async function startQuiz(roomId, io) {
  const room = await getRoom(roomId);
  if (!room || room.status !== 'waiting') {
    return null;
  }

  await prisma.room.update({
    where: { roomId },
    data: { status: 'started', currentQuestionIndex: 0 }
  });

  await createQuestionBroadcast(roomId, io);
  return true;
}

async function getRoomState(roomId) {
  const room = await getRoom(roomId);
  const participants = await getParticipants(roomId);
  return { room, participants };
}

module.exports = {
  createRoom,
  getRoom,
  addParticipant,
  removeParticipant,
  getParticipants,
  getQuestions,
  submitAnswer,
  startQuiz,
  broadcastConnectedUsers,
  getRoomState
};

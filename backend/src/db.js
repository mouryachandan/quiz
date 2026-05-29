const { execSync } = require('child_process');
const { Client } = require('pg');
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

const connectionString = process.env.DATABASE_URL || 'postgres://postgres:1234@localhost:5432/resturent';

function getAdminDatabaseUrl() {
  const url = new URL(connectionString);
  url.pathname = '/postgres';
  return url.toString();
}

async function ensureDatabaseExists() {
  const url = new URL(connectionString);
  const databaseName = url.pathname.slice(1);
  if (!databaseName) {
    throw new Error('DATABASE_URL must include a database name');
  }

  const client = new Client({ connectionString: getAdminDatabaseUrl() });
  await client.connect();
  const result = await client.query('SELECT 1 FROM pg_database WHERE datname = $1', [databaseName]);
  if (result.rowCount === 0) {
    await client.query(`CREATE DATABASE "${databaseName}"`);
  }
  await client.end();
}

function pushPrismaSchema() {
  execSync('npx prisma db push --accept-data-loss --skip-generate', {
    stdio: 'inherit',
    env: process.env
  });
}

async function seedDefaultQuiz() {
  let quiz = await prisma.quiz.findUnique({ where: { name: 'General Knowledge' } });
  if (!quiz) {
    quiz = await prisma.quiz.create({ data: { name: 'General Knowledge' } });
  }

  const questionsCount = await prisma.question.count({ where: { quizId: quiz.id } });
  if (questionsCount === 0) {
    const questions = [
      {
        question: 'Which planet is known as the Red Planet?',
        options: ['Earth', 'Mars', 'Jupiter', 'Venus'],
        answerIndex: 1
      },
      {
        question: 'What is the capital of Japan?',
        options: ['Tokyo', 'Kyoto', 'Osaka', 'Nagoya'],
        answerIndex: 0
      },
      {
        question: 'Which element has the chemical symbol O?',
        options: ['Gold', 'Oxygen', 'Silver', 'Iron'],
        answerIndex: 1
      },
      {
        question: 'How many continents are there on Earth?',
        options: ['5', '6', '7', '8'],
        answerIndex: 2
      },
      {
        question: 'Which language is primarily used for styling web pages?',
        options: ['JavaScript', 'Python', 'CSS', 'SQL'],
        answerIndex: 2
      }
    ];

    await prisma.question.createMany({
      data: questions.map((item) => ({
        quizId: quiz.id,
        question: item.question,
        options: item.options,
        answerIndex: item.answerIndex
      }))
    });
  }
}

async function initDatabase() {
  await ensureDatabaseExists();
  pushPrismaSchema();
  await seedDefaultQuiz();
}

module.exports = {
  prisma,
  initDatabase
};

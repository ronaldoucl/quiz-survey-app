import {
  Quiz,
  Question,
  QuestionType,
  QuizSubmission,
  QuizResult,
  QuestionResult,
  QuizStatistics,
  QuestionDifficultyStats,
  MultipleChoiceQuestion,
  TrueFalseQuestion,
  ShortAnswerQuestion,
  QuizAnswer
} from './types.js';
import { StorageService, generateId } from './storage.js';

// Storage instances
const quizStorage = new StorageService<Quiz>('quizzes');
const submissionStorage = new StorageService<QuizSubmission>('quiz_submissions');

// ============================================
// QUIZ CRUD
// ============================================

export function createQuiz(data: Omit<Quiz, 'id' | 'createdAt' | 'updatedAt'>): Quiz {
  const quiz: Quiz = {
    ...data,
    id: generateId(),
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    questions: data.questions.map(q => ({ ...q, id: generateId() }))
  };
  return quizStorage.create(quiz);
}

export function getAllQuizzes(): Quiz[] {
  return quizStorage.getAll();
}

export function getQuizById(id: string): Quiz | undefined {
  return quizStorage.getById(id);
}

export function updateQuiz(id: string, updates: Partial<Quiz>): Quiz | undefined {
  return quizStorage.update(id, {
    ...updates,
    updatedAt: new Date().toISOString()
  });
}

export function deleteQuiz(id: string): boolean {
  // Delete associated submissions
  const submissions = submissionStorage.query(s => s.quizId === id);
  submissions.forEach(s => submissionStorage.delete(s.id));
  return quizStorage.delete(id);
}

// ============================================
// QUIZ SUBMISSION & SCORING
// ============================================

export function submitQuiz(
  quizId: string,
  participantName: string,
  answers: QuizAnswer[]
): QuizResult | null {
  const quiz = getQuizById(quizId);
  if (!quiz) return null;

  const questionResults = gradeQuiz(quiz, answers);
  const scorableQuestions = quiz.questions.filter(q => isScorableQuestion(q));
  const correctAnswers = questionResults.filter(r => r.isCorrect).length;
  const totalQuestions = scorableQuestions.length;
  const score = totalQuestions > 0 
    ? Math.round((correctAnswers / totalQuestions) * 100) 
    : 0;

  const submission: QuizSubmission = {
    id: generateId(),
    quizId,
    participantName,
    answers,
    score,
    totalQuestions,
    correctAnswers,
    passed: score >= quiz.passingScore,
    submittedAt: new Date().toISOString()
  };

  submissionStorage.create(submission);

  return {
    submission,
    details: questionResults
  };
}

function isScorableQuestion(question: Question): boolean {
  return [
    QuestionType.MULTIPLE_CHOICE,
    QuestionType.TRUE_FALSE,
    QuestionType.SHORT_ANSWER
  ].includes(question.type);
}

function gradeQuiz(quiz: Quiz, answers: QuizAnswer[]): QuestionResult[] {
  const results: QuestionResult[] = [];
  const answerMap = new Map(answers.map(a => [a.questionId, a.answer]));

  for (const question of quiz.questions) {
    const userAnswer = answerMap.get(question.id);
    let isCorrect = false;
    let correctAnswer: string | string[] | boolean | number | undefined = undefined;

    switch (question.type) {
      case QuestionType.MULTIPLE_CHOICE: {
        const mcq = question as MultipleChoiceQuestion;
        correctAnswer = mcq.correctOptionId;
        if (mcq.allowMultiple && Array.isArray(userAnswer)) {
          isCorrect = userAnswer.includes(mcq.correctOptionId!);
        } else {
          isCorrect = userAnswer === mcq.correctOptionId;
        }
        break;
      }

      case QuestionType.TRUE_FALSE: {
        const tfq = question as TrueFalseQuestion;
        correctAnswer = tfq.correctAnswer;
        isCorrect = userAnswer === tfq.correctAnswer;
        break;
      }

      case QuestionType.SHORT_ANSWER: {
        const saq = question as ShortAnswerQuestion;
        correctAnswer = saq.correctAnswer;
        if (saq.correctAnswer && typeof userAnswer === 'string') {
          isCorrect = userAnswer.toLowerCase().trim() === 
                     saq.correctAnswer.toLowerCase().trim();
        }
        break;
      }

      default:
        isCorrect = true; // Non-scorable questions
    }

    results.push({
      questionId: question.id,
      questionText: question.text,
      userAnswer: userAnswer ?? '',
      correctAnswer,
      isCorrect
    });
  }

  return results;
}

// ============================================
// QUIZ STATISTICS
// ============================================

export function getQuizSubmissions(quizId: string): QuizSubmission[] {
  return submissionStorage.query(s => s.quizId === quizId);
}

export function getQuizStatistics(quizId: string): QuizStatistics | null {
  const quiz = getQuizById(quizId);
  if (!quiz) return null;

  const submissions = getQuizSubmissions(quizId);

  if (submissions.length === 0) {
    return {
      quizId,
      quizTitle: quiz.title,
      totalSubmissions: 0,
      averageScore: 0,
      highestScore: 0,
      lowestScore: 0,
      passRate: 0,
      questionDifficulty: []
    };
  }

  const scores = submissions.map(s => s.score);
  const passedCount = submissions.filter(s => s.passed).length;
  const questionDifficulty = calculateQuestionDifficulty(quiz, submissions);

  return {
    quizId,
    quizTitle: quiz.title,
    totalSubmissions: submissions.length,
    averageScore: Math.round(scores.reduce((a, b) => a + b, 0) / scores.length),
    highestScore: Math.max(...scores),
    lowestScore: Math.min(...scores),
    passRate: Math.round((passedCount / submissions.length) * 100),
    questionDifficulty
  };
}

function calculateQuestionDifficulty(
  quiz: Quiz,
  submissions: QuizSubmission[]
): QuestionDifficultyStats[] {
  const stats: QuestionDifficultyStats[] = [];

  for (const question of quiz.questions) {
    if (!isScorableQuestion(question)) continue;

    let correctCount = 0;
    let totalAttempts = 0;

    for (const submission of submissions) {
      const answer = submission.answers.find(a => a.questionId === question.id);
      if (!answer) continue;

      totalAttempts++;

      let isCorrect = false;
      switch (question.type) {
        case QuestionType.MULTIPLE_CHOICE: {
          const mcq = question as MultipleChoiceQuestion;
          isCorrect = answer.answer === mcq.correctOptionId;
          break;
        }
        case QuestionType.TRUE_FALSE: {
          const tfq = question as TrueFalseQuestion;
          isCorrect = answer.answer === tfq.correctAnswer;
          break;
        }
        case QuestionType.SHORT_ANSWER: {
          const saq = question as ShortAnswerQuestion;
          if (saq.correctAnswer && typeof answer.answer === 'string') {
            isCorrect = answer.answer.toLowerCase().trim() === 
                       saq.correctAnswer.toLowerCase().trim();
          }
          break;
        }
      }

      if (isCorrect) correctCount++;
    }

    stats.push({
      questionId: question.id,
      questionText: question.text,
      correctPercentage: totalAttempts > 0 
        ? Math.round((correctCount / totalAttempts) * 100) 
        : 0,
      totalAttempts
    });
  }

  return stats;
}

import { Quiz, QuizSubmission, QuizResult, QuizStatistics, QuizAnswer } from './types.js';
export declare function createQuiz(data: Omit<Quiz, 'id' | 'createdAt' | 'updatedAt'>): Quiz;
export declare function getAllQuizzes(): Quiz[];
export declare function getQuizById(id: string): Quiz | undefined;
export declare function updateQuiz(id: string, updates: Partial<Quiz>): Quiz | undefined;
export declare function deleteQuiz(id: string): boolean;
export declare function submitQuiz(quizId: string, participantName: string, answers: QuizAnswer[]): QuizResult | null;
export declare function getQuizSubmissions(quizId: string): QuizSubmission[];
export declare function getQuizStatistics(quizId: string): QuizStatistics | null;

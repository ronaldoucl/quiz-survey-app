// ============================================
// ENUMS
// ============================================

export enum QuestionType {
  MULTIPLE_CHOICE = 'multiple_choice',
  TRUE_FALSE = 'true_false',
  SHORT_ANSWER = 'short_answer',
  RATING = 'rating',
  TEXT = 'text'
}

// ============================================
// QUESTION INTERFACES
// ============================================

export interface Option {
  id: string;
  text: string;
}

export interface BaseQuestion {
  id: string;
  text: string;
  type: QuestionType;
  required: boolean;
}

export interface MultipleChoiceQuestion extends BaseQuestion {
  type: QuestionType.MULTIPLE_CHOICE;
  options: Option[];
  correctOptionId?: string;
  allowMultiple: boolean;
}

export interface TrueFalseQuestion extends BaseQuestion {
  type: QuestionType.TRUE_FALSE;
  correctAnswer?: boolean;
}

export interface ShortAnswerQuestion extends BaseQuestion {
  type: QuestionType.SHORT_ANSWER;
  correctAnswer?: string;
  maxLength: number;
}

export interface RatingQuestion extends BaseQuestion {
  type: QuestionType.RATING;
  minValue: number;
  maxValue: number;
  minLabel?: string;
  maxLabel?: string;
}

export interface TextQuestion extends BaseQuestion {
  type: QuestionType.TEXT;
  maxLength: number;
  placeholder?: string;
}

export type Question = 
  | MultipleChoiceQuestion 
  | TrueFalseQuestion 
  | ShortAnswerQuestion 
  | RatingQuestion 
  | TextQuestion;

// ============================================
// QUIZ INTERFACES
// ============================================

export interface Quiz {
  id: string;
  title: string;
  description: string;
  questions: Question[];
  createdAt: string;
  updatedAt: string;
  timeLimit?: number;
  passingScore: number;
}

export interface QuizAnswer {
  questionId: string;
  answer: string | string[] | boolean | number;
}

export interface QuizSubmission {
  id: string;
  quizId: string;
  participantName: string;
  answers: QuizAnswer[];
  score: number;
  totalQuestions: number;
  correctAnswers: number;
  passed: boolean;
  submittedAt: string;
}

export interface QuestionResult {
  questionId: string;
  questionText: string;
  userAnswer: string | string[] | boolean | number;
  correctAnswer?: string | string[] | boolean | number;
  isCorrect: boolean;
}

export interface QuizResult {
  submission: QuizSubmission;
  details: QuestionResult[];
}

// ============================================
// SURVEY INTERFACES
// ============================================

export interface Survey {
  id: string;
  title: string;
  description: string;
  questions: Question[];
  createdAt: string;
  updatedAt: string;
  isAnonymous: boolean;
  allowMultipleResponses: boolean;
}

export interface SurveyAnswer {
  questionId: string;
  answer: string | string[] | boolean | number;
}

export interface SurveyResponse {
  id: string;
  surveyId: string;
  participantName?: string;
  answers: SurveyAnswer[];
  submittedAt: string;
}

// ============================================
// STATISTICS INTERFACES
// ============================================

export interface QuestionStatistics {
  questionId: string;
  questionText: string;
  questionType: QuestionType;
  totalResponses: number;
  answerDistribution: Record<string, number>;
  averageRating?: number;
  textResponses?: string[];
}

export interface SurveyStatistics {
  surveyId: string;
  surveyTitle: string;
  totalResponses: number;
  questionStats: QuestionStatistics[];
  completionRate: number;
}

export interface QuizStatistics {
  quizId: string;
  quizTitle: string;
  totalSubmissions: number;
  averageScore: number;
  highestScore: number;
  lowestScore: number;
  passRate: number;
  questionDifficulty: QuestionDifficultyStats[];
}

export interface QuestionDifficultyStats {
  questionId: string;
  questionText: string;
  correctPercentage: number;
  totalAttempts: number;
}

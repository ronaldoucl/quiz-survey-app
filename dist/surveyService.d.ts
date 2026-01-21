import { Survey, SurveyResponse, SurveyStatistics, SurveyAnswer } from './types.js';
export declare function createSurvey(data: Omit<Survey, 'id' | 'createdAt' | 'updatedAt'>): Survey;
export declare function getAllSurveys(): Survey[];
export declare function getSurveyById(id: string): Survey | undefined;
export declare function updateSurvey(id: string, updates: Partial<Survey>): Survey | undefined;
export declare function deleteSurvey(id: string): boolean;
export declare function submitSurveyResponse(surveyId: string, answers: SurveyAnswer[], participantName?: string): SurveyResponse | null;
export declare function getSurveyResponses(surveyId: string): SurveyResponse[];
export declare function getSurveyStatistics(surveyId: string): SurveyStatistics | null;

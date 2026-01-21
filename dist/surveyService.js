import { QuestionType } from './types.js';
import { StorageService, generateId } from './storage.js';
// Storage instances
const surveyStorage = new StorageService('surveys');
const responseStorage = new StorageService('survey_responses');
// ============================================
// SURVEY CRUD
// ============================================
export function createSurvey(data) {
    const survey = {
        ...data,
        id: generateId(),
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        questions: data.questions.map(q => ({ ...q, id: generateId() }))
    };
    return surveyStorage.create(survey);
}
export function getAllSurveys() {
    return surveyStorage.getAll();
}
export function getSurveyById(id) {
    return surveyStorage.getById(id);
}
export function updateSurvey(id, updates) {
    return surveyStorage.update(id, {
        ...updates,
        updatedAt: new Date().toISOString()
    });
}
export function deleteSurvey(id) {
    // Delete associated responses
    const responses = responseStorage.query(r => r.surveyId === id);
    responses.forEach(r => responseStorage.delete(r.id));
    return surveyStorage.delete(id);
}
// ============================================
// SURVEY RESPONSE
// ============================================
export function submitSurveyResponse(surveyId, answers, participantName) {
    const survey = getSurveyById(surveyId);
    if (!survey)
        return null;
    const response = {
        id: generateId(),
        surveyId,
        participantName: survey.isAnonymous ? undefined : participantName,
        answers,
        submittedAt: new Date().toISOString()
    };
    responseStorage.create(response);
    return response;
}
// ============================================
// SURVEY STATISTICS
// ============================================
export function getSurveyResponses(surveyId) {
    return responseStorage.query(r => r.surveyId === surveyId);
}
export function getSurveyStatistics(surveyId) {
    const survey = getSurveyById(surveyId);
    if (!survey)
        return null;
    const responses = getSurveyResponses(surveyId);
    if (responses.length === 0) {
        return {
            surveyId,
            surveyTitle: survey.title,
            totalResponses: 0,
            questionStats: [],
            completionRate: 0
        };
    }
    const questionStats = survey.questions.map(question => calculateQuestionStats(question, responses));
    // Calculate completion rate
    const requiredQuestions = survey.questions.filter(q => q.required);
    let totalRequired = requiredQuestions.length * responses.length;
    let totalAnswered = 0;
    if (totalRequired > 0) {
        for (const response of responses) {
            const answeredIds = new Set(response.answers.map(a => a.questionId));
            totalAnswered += requiredQuestions.filter(q => answeredIds.has(q.id)).length;
        }
    }
    const completionRate = totalRequired > 0
        ? Math.round((totalAnswered / totalRequired) * 100)
        : 100;
    return {
        surveyId,
        surveyTitle: survey.title,
        totalResponses: responses.length,
        questionStats,
        completionRate
    };
}
function calculateQuestionStats(question, responses) {
    const answerDistribution = {};
    const textResponses = [];
    let ratingSum = 0;
    let ratingCount = 0;
    let totalResponses = 0;
    for (const response of responses) {
        const answer = response.answers.find(a => a.questionId === question.id);
        if (!answer)
            continue;
        totalResponses++;
        switch (question.type) {
            case QuestionType.MULTIPLE_CHOICE: {
                const mcq = question;
                if (Array.isArray(answer.answer)) {
                    for (const optionId of answer.answer) {
                        const option = mcq.options.find(o => o.id === optionId);
                        const key = option?.text || String(optionId);
                        answerDistribution[key] = (answerDistribution[key] || 0) + 1;
                    }
                }
                else {
                    const option = mcq.options.find(o => o.id === answer.answer);
                    const key = option?.text || String(answer.answer);
                    answerDistribution[key] = (answerDistribution[key] || 0) + 1;
                }
                break;
            }
            case QuestionType.TRUE_FALSE: {
                const key = answer.answer ? 'True' : 'False';
                answerDistribution[key] = (answerDistribution[key] || 0) + 1;
                break;
            }
            case QuestionType.RATING: {
                const value = Number(answer.answer);
                if (!isNaN(value)) {
                    ratingSum += value;
                    ratingCount++;
                    const key = String(value);
                    answerDistribution[key] = (answerDistribution[key] || 0) + 1;
                }
                break;
            }
            case QuestionType.SHORT_ANSWER:
            case QuestionType.TEXT: {
                if (typeof answer.answer === 'string' && answer.answer.trim()) {
                    textResponses.push(answer.answer.trim());
                }
                break;
            }
        }
    }
    const stats = {
        questionId: question.id,
        questionText: question.text,
        questionType: question.type,
        totalResponses,
        answerDistribution
    };
    if (ratingCount > 0) {
        stats.averageRating = Math.round((ratingSum / ratingCount) * 10) / 10;
    }
    if (textResponses.length > 0) {
        stats.textResponses = textResponses;
    }
    return stats;
}
//# sourceMappingURL=surveyService.js.map
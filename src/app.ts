import {
  Quiz,
  Survey,
  Question,
  QuestionType,
  QuizAnswer,
  SurveyAnswer,
  MultipleChoiceQuestion,
  RatingQuestion
} from './types.js';
import { generateId, formatDate, escapeHtml } from './storage.js';
import * as QuizService from './quizService.js';
import * as SurveyService from './surveyService.js';

// ============================================
// STATE
// ============================================

let currentView = 'dashboard';
let currentFormType: 'quiz' | 'survey' | null = null;
let currentItemId: string | null = null;
let currentItemType: 'quiz' | 'survey' | null = null;
let questionCount = 0;

// ============================================
// DOM HELPERS
// ============================================

function $(selector: string): HTMLElement | null {
  return document.querySelector(selector);
}

function $$(selector: string): NodeListOf<HTMLElement> {
  return document.querySelectorAll(selector);
}

function showToast(message: string, type: 'success' | 'error' | 'info' = 'info'): void {
  const toast = $('#toast') as HTMLElement;
  const toastMessage = toast.querySelector('.toast-message') as HTMLElement;
  
  toast.className = `toast ${type}`;
  toastMessage.textContent = message;
  
  setTimeout(() => {
    toast.classList.add('hidden');
  }, 3000);
}

// ============================================
// VIEW NAVIGATION
// ============================================

function switchView(viewName: string): void {
  $$('.nav-item').forEach(item => {
    item.classList.toggle('active', item.dataset.view === viewName);
  });
  
  $$('.view').forEach(view => {
    view.classList.remove('active');
  });
  
  const targetView = $(`#${viewName}-view`);
  if (targetView) {
    targetView.classList.add('active');
    currentView = viewName;
  }
  
  if (viewName === 'dashboard') loadDashboard();
  else if (viewName === 'quizzes') loadQuizzes();
  else if (viewName === 'surveys') loadSurveys();
}

// ============================================
// DASHBOARD
// ============================================

function loadDashboard(): void {
  const quizzes = QuizService.getAllQuizzes();
  const surveys = SurveyService.getAllSurveys();
  
  ($('#total-quizzes') as HTMLElement).textContent = String(quizzes.length);
  ($('#total-surveys') as HTMLElement).textContent = String(surveys.length);
  
  // Calculate total submissions
  let totalSubmissions = 0;
  quizzes.forEach(q => {
    totalSubmissions += QuizService.getQuizSubmissions(q.id).length;
  });
  surveys.forEach(s => {
    totalSubmissions += SurveyService.getSurveyResponses(s.id).length;
  });
  ($('#total-submissions') as HTMLElement).textContent = String(totalSubmissions);
  
  // Recent items
  const allItems = [
    ...quizzes.map(q => ({ ...q, itemType: 'quiz' as const })),
    ...surveys.map(s => ({ ...s, itemType: 'survey' as const }))
  ].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
   .slice(0, 5);
  
  const recentContainer = $('#recent-items') as HTMLElement;
  
  if (allItems.length === 0) {
    recentContainer.innerHTML = '<p class="empty-state">No items yet. Create your first quiz or survey!</p>';
  } else {
    recentContainer.innerHTML = allItems.map(item => `
      <div class="item-card">
        <div class="item-card-header">
          <span class="item-card-title">${escapeHtml(item.title)}</span>
          <span class="item-type-badge ${item.itemType}">${item.itemType}</span>
        </div>
        <p class="item-card-description">${escapeHtml(item.description || 'No description')}</p>
        <div class="item-card-meta">
          <span>${item.questions?.length || 0} questions</span>
          <span>Created ${formatDate(item.createdAt)}</span>
        </div>
      </div>
    `).join('');
  }
}

// ============================================
// QUIZZES
// ============================================

function loadQuizzes(): void {
  const quizzes = QuizService.getAllQuizzes();
  const container = $('#quizzes-list') as HTMLElement;
  
  if (quizzes.length === 0) {
    container.innerHTML = '<p class="empty-state">No quizzes available. Create one to get started!</p>';
  } else {
    container.innerHTML = quizzes.map(quiz => `
      <div class="item-card">
        <div class="item-card-header">
          <span class="item-card-title">${escapeHtml(quiz.title)}</span>
          <span class="item-type-badge quiz">Quiz</span>
        </div>
        <p class="item-card-description">${escapeHtml(quiz.description || 'No description')}</p>
        <div class="item-card-meta">
          <span>${quiz.questions?.length || 0} questions</span>
          <span>Pass: ${quiz.passingScore}%</span>
          ${quiz.timeLimit ? `<span>${quiz.timeLimit} min</span>` : ''}
        </div>
        <div class="item-card-actions">
          <button class="btn btn-primary btn-small" onclick="window.takeQuiz('${quiz.id}')">Take Quiz</button>
          <button class="btn btn-outline btn-small" onclick="window.viewQuizStats('${quiz.id}')">Statistics</button>
          <button class="btn btn-danger btn-small" onclick="window.deleteQuiz('${quiz.id}')">Delete</button>
        </div>
      </div>
    `).join('');
  }
}

function takeQuiz(quizId: string): void {
  const quiz = QuizService.getQuizById(quizId);
  if (!quiz) return;
  
  currentItemId = quizId;
  currentItemType = 'quiz';
  
  ($('#take-title') as HTMLElement).textContent = quiz.title;
  ($('#take-description') as HTMLElement).textContent = quiz.description || '';
  ($('#participant-name') as HTMLInputElement).value = '';
  ($('.participant-name') as HTMLElement).classList.remove('hidden');
  
  renderTakeQuestions(quiz.questions);
  
  $$('.view').forEach(v => v.classList.remove('active'));
  ($('#take-view') as HTMLElement).classList.add('active');
}

function deleteQuiz(quizId: string): void {
  if (!confirm('Are you sure you want to delete this quiz?')) return;
  
  QuizService.deleteQuiz(quizId);
  showToast('Quiz deleted successfully', 'success');
  loadQuizzes();
}

function viewQuizStats(quizId: string): void {
  const stats = QuizService.getQuizStatistics(quizId);
  if (!stats) return;
  
  ($('#stats-title') as HTMLElement).textContent = `${stats.quizTitle} - Statistics`;
  
  const content = $('#stats-content') as HTMLElement;
  content.innerHTML = `
    <div class="stats-overview">
      <div class="stats-box">
        <div class="stats-box-value">${stats.totalSubmissions}</div>
        <div class="stats-box-label">Total Submissions</div>
      </div>
      <div class="stats-box">
        <div class="stats-box-value">${stats.averageScore}%</div>
        <div class="stats-box-label">Average Score</div>
      </div>
      <div class="stats-box">
        <div class="stats-box-value">${stats.passRate}%</div>
        <div class="stats-box-label">Pass Rate</div>
      </div>
      <div class="stats-box">
        <div class="stats-box-value">${stats.highestScore}%</div>
        <div class="stats-box-label">Highest Score</div>
      </div>
    </div>
    ${stats.questionDifficulty.length > 0 ? `
      <div class="stats-section">
        <h3>Question Difficulty</h3>
        ${stats.questionDifficulty.map(q => `
          <div class="distribution-bar">
            <span class="distribution-label" title="${escapeHtml(q.questionText)}">${escapeHtml(q.questionText.substring(0, 30))}${q.questionText.length > 30 ? '...' : ''}</span>
            <div class="distribution-track">
              <div class="distribution-fill" style="width: ${q.correctPercentage}%"></div>
            </div>
            <span class="distribution-value">${q.correctPercentage}%</span>
          </div>
        `).join('')}
      </div>
    ` : '<p class="empty-state">No submissions yet</p>'}
  `;
  
  currentItemType = 'quiz';
  $$('.view').forEach(v => v.classList.remove('active'));
  ($('#stats-view') as HTMLElement).classList.add('active');
}

// ============================================
// SURVEYS
// ============================================

function loadSurveys(): void {
  const surveys = SurveyService.getAllSurveys();
  const container = $('#surveys-list') as HTMLElement;
  
  if (surveys.length === 0) {
    container.innerHTML = '<p class="empty-state">No surveys available. Create one to get started!</p>';
  } else {
    container.innerHTML = surveys.map(survey => `
      <div class="item-card">
        <div class="item-card-header">
          <span class="item-card-title">${escapeHtml(survey.title)}</span>
          <span class="item-type-badge survey">Survey</span>
        </div>
        <p class="item-card-description">${escapeHtml(survey.description || 'No description')}</p>
        <div class="item-card-meta">
          <span>${survey.questions?.length || 0} questions</span>
          ${survey.isAnonymous ? '<span>Anonymous</span>' : ''}
        </div>
        <div class="item-card-actions">
          <button class="btn btn-primary btn-small" onclick="window.takeSurvey('${survey.id}')">Respond</button>
          <button class="btn btn-outline btn-small" onclick="window.viewSurveyStats('${survey.id}')">Statistics</button>
          <button class="btn btn-danger btn-small" onclick="window.deleteSurvey('${survey.id}')">Delete</button>
        </div>
      </div>
    `).join('');
  }
}

function takeSurvey(surveyId: string): void {
  const survey = SurveyService.getSurveyById(surveyId);
  if (!survey) return;
  
  currentItemId = surveyId;
  currentItemType = 'survey';
  
  ($('#take-title') as HTMLElement).textContent = survey.title;
  ($('#take-description') as HTMLElement).textContent = survey.description || '';
  ($('#participant-name') as HTMLInputElement).value = '';
  
  if (survey.isAnonymous) {
    ($('.participant-name') as HTMLElement).classList.add('hidden');
  } else {
    ($('.participant-name') as HTMLElement).classList.remove('hidden');
  }
  
  renderTakeQuestions(survey.questions);
  
  $$('.view').forEach(v => v.classList.remove('active'));
  ($('#take-view') as HTMLElement).classList.add('active');
}

function deleteSurvey(surveyId: string): void {
  if (!confirm('Are you sure you want to delete this survey?')) return;
  
  SurveyService.deleteSurvey(surveyId);
  showToast('Survey deleted successfully', 'success');
  loadSurveys();
}

function viewSurveyStats(surveyId: string): void {
  const stats = SurveyService.getSurveyStatistics(surveyId);
  if (!stats) return;
  
  ($('#stats-title') as HTMLElement).textContent = `${stats.surveyTitle} - Statistics`;
  
  const content = $('#stats-content') as HTMLElement;
  content.innerHTML = `
    <div class="stats-overview">
      <div class="stats-box">
        <div class="stats-box-value">${stats.totalResponses}</div>
        <div class="stats-box-label">Total Responses</div>
      </div>
      <div class="stats-box">
        <div class="stats-box-value">${stats.completionRate}%</div>
        <div class="stats-box-label">Completion Rate</div>
      </div>
    </div>
    ${stats.questionStats.length > 0 ? stats.questionStats.map(q => `
      <div class="stats-section">
        <h3>${escapeHtml(q.questionText)}</h3>
        <p style="color: var(--text-muted); font-size: 0.85rem; margin-bottom: 1rem;">${q.totalResponses} responses</p>
        ${q.averageRating !== undefined ? `<p><strong>Average Rating:</strong> ${q.averageRating}</p>` : ''}
        ${Object.keys(q.answerDistribution).length > 0 ? `
          ${Object.entries(q.answerDistribution).map(([label, count]) => `
            <div class="distribution-bar">
              <span class="distribution-label">${escapeHtml(label)}</span>
              <div class="distribution-track">
                <div class="distribution-fill" style="width: ${q.totalResponses > 0 ? (count / q.totalResponses * 100) : 0}%"></div>
              </div>
              <span class="distribution-value">${count}</span>
            </div>
          `).join('')}
        ` : ''}
        ${q.textResponses && q.textResponses.length > 0 ? `
          <div style="margin-top: 1rem;">
            <strong>Text Responses:</strong>
            <ul style="margin-top: 0.5rem; padding-left: 1.5rem;">
              ${q.textResponses.map(r => `<li style="margin-bottom: 0.25rem;">${escapeHtml(r)}</li>`).join('')}
            </ul>
          </div>
        ` : ''}
      </div>
    `).join('') : '<p class="empty-state">No responses yet</p>'}
  `;
  
  currentItemType = 'survey';
  $$('.view').forEach(v => v.classList.remove('active'));
  ($('#stats-view') as HTMLElement).classList.add('active');
}

// ============================================
// CREATE FORM
// ============================================

function showCreateForm(type: 'quiz' | 'survey'): void {
  currentFormType = type;
  questionCount = 0;
  
  ($('#form-title') as HTMLElement).textContent = `Create ${type === 'quiz' ? 'Quiz' : 'Survey'}`;
  ($('#item-title') as HTMLInputElement).value = '';
  ($('#item-description') as HTMLTextAreaElement).value = '';
  ($('#questions-container') as HTMLElement).innerHTML = '';
  
  if (type === 'quiz') {
    ($('#quiz-options') as HTMLElement).classList.remove('hidden');
    ($('#survey-options') as HTMLElement).classList.add('hidden');
    ($('#time-limit') as HTMLInputElement).value = '';
    ($('#passing-score') as HTMLInputElement).value = '60';
  } else {
    ($('#quiz-options') as HTMLElement).classList.add('hidden');
    ($('#survey-options') as HTMLElement).classList.remove('hidden');
    ($('#is-anonymous') as HTMLInputElement).checked = false;
    ($('#allow-multiple') as HTMLInputElement).checked = false;
  }
  
  addQuestion();
  
  $$('.view').forEach(v => v.classList.remove('active'));
  ($('#form-view') as HTMLElement).classList.add('active');
}

function addQuestion(): void {
  questionCount++;
  const container = $('#questions-container') as HTMLElement;
  
  const card = document.createElement('div');
  card.className = 'question-card';
  card.dataset.questionIndex = String(questionCount);
  
  card.innerHTML = `
    <div class="question-header">
      <span class="question-number">Question ${questionCount}</span>
      <button type="button" class="remove-question-btn">×</button>
    </div>
    <div class="form-group">
      <label>Question Text</label>
      <input type="text" class="question-text" placeholder="Enter your question..." required>
    </div>
    <div class="form-row">
      <div class="form-group">
        <label>Question Type</label>
        <select class="question-type">
          <option value="multiple_choice">Multiple Choice</option>
          <option value="true_false">True/False</option>
          <option value="short_answer">Short Answer</option>
          <option value="rating">Rating</option>
          <option value="text">Text (Long)</option>
        </select>
      </div>
      <div class="form-group checkbox-group">
        <input type="checkbox" class="question-required" checked>
        <label>Required</label>
      </div>
    </div>
    <div class="question-options-container"></div>
  `;
  
  const typeSelect = card.querySelector('.question-type') as HTMLSelectElement;
  typeSelect.addEventListener('change', () => {
    updateQuestionOptions(card, typeSelect.value);
  });
  
  card.querySelector('.remove-question-btn')!.addEventListener('click', () => {
    card.remove();
    renumberQuestions();
  });
  
  container.appendChild(card);
  updateQuestionOptions(card, 'multiple_choice');
}

function updateQuestionOptions(card: HTMLElement, type: string): void {
  const optionsContainer = card.querySelector('.question-options-container') as HTMLElement;
  const isQuiz = currentFormType === 'quiz';
  const index = card.dataset.questionIndex;
  
  switch (type) {
    case 'multiple_choice':
      optionsContainer.innerHTML = `
        <label>Options ${isQuiz ? '(select correct answer)' : ''}</label>
        <div class="options-list">
          ${createOptionHTML(1, isQuiz, index!)}
          ${createOptionHTML(2, isQuiz, index!)}
        </div>
        <button type="button" class="add-option-btn">+ Add Option</button>
        ${!isQuiz ? `
          <div class="form-group checkbox-group" style="margin-top: 1rem;">
            <input type="checkbox" class="allow-multiple-select">
            <label>Allow multiple selections</label>
          </div>
        ` : ''}
      `;
      
      optionsContainer.querySelector('.add-option-btn')!.addEventListener('click', () => {
        const list = optionsContainer.querySelector('.options-list') as HTMLElement;
        const count = list.children.length + 1;
        const div = document.createElement('div');
        div.innerHTML = createOptionHTML(count, isQuiz, index!);
        const newOption = div.firstElementChild as HTMLElement;
        list.appendChild(newOption);
        setupOptionRemoveBtn(newOption);
      });
      
      optionsContainer.querySelectorAll('.option-item').forEach(item => {
        setupOptionRemoveBtn(item as HTMLElement);
      });
      break;
      
    case 'true_false':
      optionsContainer.innerHTML = isQuiz ? `
        <label>Correct Answer</label>
        <div class="answer-options">
          <label class="answer-option">
            <input type="radio" name="correct-tf-${index}" value="true">
            <span>True</span>
          </label>
          <label class="answer-option">
            <input type="radio" name="correct-tf-${index}" value="false">
            <span>False</span>
          </label>
        </div>
      ` : '';
      break;
      
    case 'short_answer':
      optionsContainer.innerHTML = `
        ${isQuiz ? `
          <div class="form-group">
            <label>Correct Answer (case-insensitive)</label>
            <input type="text" class="correct-answer" placeholder="Enter correct answer...">
          </div>
        ` : ''}
        <div class="form-group">
          <label>Max Length</label>
          <input type="number" class="max-length" value="200" min="1">
        </div>
      `;
      break;
      
    case 'rating':
      optionsContainer.innerHTML = `
        <div class="rating-options">
          <div class="form-group">
            <label>Min Value</label>
            <input type="number" class="min-value" value="1">
          </div>
          <div class="form-group">
            <label>Max Value</label>
            <input type="number" class="max-value" value="5">
          </div>
          <div class="form-group">
            <label>Min Label</label>
            <input type="text" class="min-label" placeholder="e.g., Poor">
          </div>
          <div class="form-group">
            <label>Max Label</label>
            <input type="text" class="max-label" placeholder="e.g., Excellent">
          </div>
        </div>
      `;
      break;
      
    case 'text':
      optionsContainer.innerHTML = `
        <div class="form-group">
          <label>Max Length</label>
          <input type="number" class="max-length" value="1000" min="1">
        </div>
        <div class="form-group">
          <label>Placeholder</label>
          <input type="text" class="placeholder-text" placeholder="Enter placeholder text...">
        </div>
      `;
      break;
  }
}

function createOptionHTML(index: number, isQuiz: boolean, questionIndex: string): string {
  return `
    <div class="option-item">
      ${isQuiz ? `<input type="radio" name="correct-option-${questionIndex}" class="correct-option" value="${index}">` : ''}
      <input type="text" class="option-text" placeholder="Option ${index}">
      <button type="button" class="remove-option-btn">×</button>
    </div>
  `;
}

function setupOptionRemoveBtn(optionItem: HTMLElement): void {
  const btn = optionItem.querySelector('.remove-option-btn');
  btn?.addEventListener('click', () => {
    const list = optionItem.parentElement;
    if (list && list.children.length > 2) {
      optionItem.remove();
    } else {
      showToast('Minimum 2 options required', 'error');
    }
  });
}

function renumberQuestions(): void {
  const cards = $$('.question-card');
  cards.forEach((card, index) => {
    (card.querySelector('.question-number') as HTMLElement).textContent = `Question ${index + 1}`;
  });
  questionCount = cards.length;
}

function saveForm(e: Event): void {
  e.preventDefault();
  
  const title = ($('#item-title') as HTMLInputElement).value.trim();
  const description = ($('#item-description') as HTMLTextAreaElement).value.trim();
  
  if (!title) {
    showToast('Title is required', 'error');
    return;
  }
  
  const questions = collectQuestions();
  if (questions.length === 0) {
    showToast('At least one question is required', 'error');
    return;
  }
  
  try {
    if (currentFormType === 'quiz') {
      const timeLimit = ($('#time-limit') as HTMLInputElement).value;
      const passingScore = parseInt(($('#passing-score') as HTMLInputElement).value) || 60;
      
      QuizService.createQuiz({
        title,
        description,
        questions,
        timeLimit: timeLimit ? parseInt(timeLimit) : undefined,
        passingScore
      });
      
      showToast('Quiz created successfully!', 'success');
      switchView('quizzes');
    } else {
      const isAnonymous = ($('#is-anonymous') as HTMLInputElement).checked;
      const allowMultipleResponses = ($('#allow-multiple') as HTMLInputElement).checked;
      
      SurveyService.createSurvey({
        title,
        description,
        questions,
        isAnonymous,
        allowMultipleResponses
      });
      
      showToast('Survey created successfully!', 'success');
      switchView('surveys');
    }
  } catch (error) {
    showToast('Failed to save. Please try again.', 'error');
  }
}

function collectQuestions(): Question[] {
  const questions: Question[] = [];
  const cards = $$('.question-card');
  
  cards.forEach(card => {
    const text = (card.querySelector('.question-text') as HTMLInputElement).value.trim();
    const type = (card.querySelector('.question-type') as HTMLSelectElement).value as QuestionType;
    const required = (card.querySelector('.question-required') as HTMLInputElement).checked;
    
    if (!text) return;
    
    const question: any = { id: generateId(), text, type, required };
    
    switch (type) {
      case 'multiple_choice': {
        const options: { id: string; text: string }[] = [];
        const optionItems = card.querySelectorAll('.option-item');
        let correctOptionId: string | undefined;
        
        optionItems.forEach((item) => {
          const optionText = (item.querySelector('.option-text') as HTMLInputElement).value.trim();
          if (optionText) {
            const optionId = generateId();
            options.push({ id: optionId, text: optionText });
            
            const radio = item.querySelector('.correct-option') as HTMLInputElement;
            if (radio && radio.checked) {
              correctOptionId = optionId;
            }
          }
        });
        
        if (options.length < 2) return;
        
        question.options = options;
        if (currentFormType === 'quiz') {
          question.correctOptionId = correctOptionId || options[0].id;
        }
        
        const allowMultiple = card.querySelector('.allow-multiple-select') as HTMLInputElement;
        question.allowMultiple = allowMultiple ? allowMultiple.checked : false;
        break;
      }
      
      case 'true_false': {
        if (currentFormType === 'quiz') {
          const index = card.dataset.questionIndex;
          const selected = card.querySelector(`input[name="correct-tf-${index}"]:checked`) as HTMLInputElement;
          question.correctAnswer = selected ? selected.value === 'true' : true;
        }
        break;
      }
      
      case 'short_answer': {
        if (currentFormType === 'quiz') {
          const correctAnswer = card.querySelector('.correct-answer') as HTMLInputElement;
          question.correctAnswer = correctAnswer ? correctAnswer.value.trim() : '';
        }
        const maxLength = card.querySelector('.max-length') as HTMLInputElement;
        question.maxLength = maxLength ? parseInt(maxLength.value) || 200 : 200;
        break;
      }
      
      case 'rating': {
        question.minValue = parseInt((card.querySelector('.min-value') as HTMLInputElement).value) || 1;
        question.maxValue = parseInt((card.querySelector('.max-value') as HTMLInputElement).value) || 5;
        const minLabel = card.querySelector('.min-label') as HTMLInputElement;
        const maxLabel = card.querySelector('.max-label') as HTMLInputElement;
        if (minLabel) question.minLabel = minLabel.value.trim();
        if (maxLabel) question.maxLabel = maxLabel.value.trim();
        break;
      }
      
      case 'text': {
        const maxLength = card.querySelector('.max-length') as HTMLInputElement;
        question.maxLength = maxLength ? parseInt(maxLength.value) || 1000 : 1000;
        const placeholder = card.querySelector('.placeholder-text') as HTMLInputElement;
        if (placeholder) question.placeholder = placeholder.value.trim();
        break;
      }
    }
    
    questions.push(question as Question);
  });
  
  return questions;
}

// ============================================
// TAKE QUIZ/SURVEY
// ============================================

function renderTakeQuestions(questions: Question[]): void {
  const container = $('#take-questions-container') as HTMLElement;
  
  container.innerHTML = questions.map((q, idx) => {
    const requiredMark = q.required ? '<span class="required-indicator">*</span>' : '';
    let answerHtml = '';
    
    switch (q.type) {
      case QuestionType.MULTIPLE_CHOICE: {
        const mcq = q as MultipleChoiceQuestion;
        answerHtml = `
          <div class="answer-options">
            ${mcq.options.map(opt => `
              <label class="answer-option">
                <input type="${mcq.allowMultiple ? 'checkbox' : 'radio'}" 
                       name="answer-${q.id}" 
                       value="${opt.id}">
                <span>${escapeHtml(opt.text)}</span>
              </label>
            `).join('')}
          </div>
        `;
        break;
      }
        
      case QuestionType.TRUE_FALSE:
        answerHtml = `
          <div class="answer-options">
            <label class="answer-option">
              <input type="radio" name="answer-${q.id}" value="true">
              <span>True</span>
            </label>
            <label class="answer-option">
              <input type="radio" name="answer-${q.id}" value="false">
              <span>False</span>
            </label>
          </div>
        `;
        break;
        
      case QuestionType.SHORT_ANSWER: {
        const saq = q as any;
        answerHtml = `
          <input type="text" 
                 class="answer-input" 
                 data-question-id="${q.id}"
                 maxlength="${saq.maxLength || 200}"
                 placeholder="Type your answer...">
        `;
        break;
      }
        
      case QuestionType.RATING: {
        const rq = q as RatingQuestion;
        const buttons = [];
        for (let i = rq.minValue; i <= rq.maxValue; i++) {
          buttons.push(`<button type="button" class="rating-btn" data-value="${i}">${i}</button>`);
        }
        answerHtml = `
          <div class="rating-labels" style="display: flex; justify-content: space-between; margin-bottom: 0.5rem; font-size: 0.85rem; color: var(--text-secondary);">
            <span>${escapeHtml(rq.minLabel || String(rq.minValue))}</span>
            <span>${escapeHtml(rq.maxLabel || String(rq.maxValue))}</span>
          </div>
          <div class="rating-input" data-question-id="${q.id}">
            ${buttons.join('')}
          </div>
          <input type="hidden" class="rating-value" data-question-id="${q.id}">
        `;
        break;
      }
        
      case QuestionType.TEXT: {
        const tq = q as any;
        answerHtml = `
          <textarea class="answer-input" 
                    data-question-id="${q.id}"
                    maxlength="${tq.maxLength || 1000}"
                    rows="4"
                    placeholder="${escapeHtml(tq.placeholder || 'Type your response...')}"></textarea>
        `;
        break;
      }
    }
    
    return `
      <div class="question-card" data-question-id="${q.id}">
        <p class="question-text-display">${idx + 1}. ${escapeHtml(q.text)}${requiredMark}</p>
        ${answerHtml}
      </div>
    `;
  }).join('');
  
  // Setup rating buttons
  container.querySelectorAll('.rating-input').forEach(ratingGroup => {
    ratingGroup.querySelectorAll('.rating-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        ratingGroup.querySelectorAll('.rating-btn').forEach(b => b.classList.remove('selected'));
        btn.classList.add('selected');
        const questionId = (ratingGroup as HTMLElement).dataset.questionId;
        const hiddenInput = container.querySelector(`.rating-value[data-question-id="${questionId}"]`) as HTMLInputElement;
        if (hiddenInput) {
          hiddenInput.value = (btn as HTMLElement).dataset.value || '';
        }
      });
    });
  });
}

function submitTakeForm(e: Event): void {
  e.preventDefault();
  
  const participantName = ($('#participant-name') as HTMLInputElement).value.trim();
  const container = $('#take-questions-container') as HTMLElement;
  const answers: (QuizAnswer | SurveyAnswer)[] = [];
  
  container.querySelectorAll('.question-card').forEach(card => {
    const questionId = (card as HTMLElement).dataset.questionId!;
    let answer: string | string[] | boolean | number | null = null;
    
    // Multiple choice / true-false
    const radios = card.querySelectorAll(`input[name="answer-${questionId}"]:checked`);
    const checkboxes = card.querySelectorAll(`input[name="answer-${questionId}"][type="checkbox"]:checked`);
    
    if (checkboxes.length > 0) {
      answer = Array.from(checkboxes).map(cb => (cb as HTMLInputElement).value);
    } else if (radios.length > 0) {
      const value = (radios[0] as HTMLInputElement).value;
      answer = value === 'true' ? true : value === 'false' ? false : value;
    }
    
    // Text input
    const textInput = card.querySelector('.answer-input') as HTMLInputElement | HTMLTextAreaElement;
    if (textInput) {
      answer = textInput.value.trim();
    }
    
    // Rating
    const ratingInput = card.querySelector('.rating-value') as HTMLInputElement;
    if (ratingInput && ratingInput.value) {
      answer = parseInt(ratingInput.value);
    }
    
    if (answer !== null && answer !== '' && !(Array.isArray(answer) && answer.length === 0)) {
      answers.push({ questionId, answer });
    }
  });
  
  try {
    if (currentItemType === 'quiz') {
      const result = QuizService.submitQuiz(currentItemId!, participantName, answers as QuizAnswer[]);
      if (result) {
        showQuizResults(result);
      }
    } else {
      SurveyService.submitSurveyResponse(currentItemId!, answers as SurveyAnswer[], participantName || undefined);
      showSurveyResults();
    }
  } catch (error) {
    showToast('Failed to submit. Please try again.', 'error');
  }
}

function showQuizResults(result: any): void {
  const content = $('#results-content') as HTMLElement;
  const submission = result.submission;
  const details = result.details;
  
  content.innerHTML = `
    <div class="result-summary">
      <div class="result-score ${submission.passed ? 'passed' : 'failed'}">${submission.score}%</div>
      <div class="result-status">${submission.passed ? '🎉 Passed!' : '😔 Not Passed'}</div>
      <p class="result-details">
        You got ${submission.correctAnswers} out of ${submission.totalQuestions} questions correct.
      </p>
    </div>
    <div class="result-breakdown">
      <h3>Question Breakdown</h3>
      ${details.map((d: any, idx: number) => `
        <div class="result-item ${d.isCorrect ? 'correct' : 'incorrect'}">
          <p class="result-item-question">${idx + 1}. ${escapeHtml(d.questionText)}</p>
          <p class="result-item-answer">
            Your answer: <strong>${formatAnswer(d.userAnswer)}</strong>
            ${!d.isCorrect && d.correctAnswer !== undefined ? 
              `<br>Correct answer: <strong>${formatAnswer(d.correctAnswer)}</strong>` : ''}
          </p>
        </div>
      `).join('')}
    </div>
  `;
  
  $$('.view').forEach(v => v.classList.remove('active'));
  ($('#results-view') as HTMLElement).classList.add('active');
}

function showSurveyResults(): void {
  const content = $('#results-content') as HTMLElement;
  
  content.innerHTML = `
    <div class="result-summary">
      <div class="result-score passed" style="font-size: 3rem;">✓</div>
      <div class="result-status">Thank You!</div>
      <p class="result-details">Your response has been recorded successfully.</p>
    </div>
  `;
  
  $$('.view').forEach(v => v.classList.remove('active'));
  ($('#results-view') as HTMLElement).classList.add('active');
}

function formatAnswer(answer: any): string {
  if (typeof answer === 'boolean') {
    return answer ? 'True' : 'False';
  }
  if (Array.isArray(answer)) {
    return answer.join(', ');
  }
  return String(answer);
}

// ============================================
// INITIALIZATION
// ============================================

function init(): void {
  // Navigation
  $$('.nav-item').forEach(item => {
    item.addEventListener('click', () => {
      switchView(item.dataset.view || 'dashboard');
    });
  });
  
  // Create buttons
  $('#create-quiz-btn')?.addEventListener('click', () => showCreateForm('quiz'));
  $('#create-survey-btn')?.addEventListener('click', () => showCreateForm('survey'));
  
  // Form handlers
  $('#add-question-btn')?.addEventListener('click', addQuestion);
  $('#item-form')?.addEventListener('submit', saveForm);
  $('#cancel-form')?.addEventListener('click', () => switchView('create'));
  $('#back-to-create')?.addEventListener('click', () => switchView('create'));
  
  // Take form
  $('#take-form')?.addEventListener('submit', submitTakeForm);
  $('#back-to-list')?.addEventListener('click', () => {
    switchView(currentItemType === 'quiz' ? 'quizzes' : 'surveys');
  });
  
  // Results
  $('#back-to-dashboard')?.addEventListener('click', () => switchView('dashboard'));
  
  // Stats
  $('#back-from-stats')?.addEventListener('click', () => {
    switchView(currentItemType === 'quiz' ? 'quizzes' : 'surveys');
  });
  
  // Load dashboard
  loadDashboard();
}

// Expose functions to window for onclick handlers
(window as any).takeQuiz = takeQuiz;
(window as any).deleteQuiz = deleteQuiz;
(window as any).viewQuizStats = viewQuizStats;
(window as any).takeSurvey = takeSurvey;
(window as any).deleteSurvey = deleteSurvey;
(window as any).viewSurveyStats = viewSurveyStats;

// Initialize when DOM is ready
document.addEventListener('DOMContentLoaded', init);

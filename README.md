# QuizFlow - Quiz & Survey Application

A client-side quiz and survey application built with TypeScript, HTML, and CSS. Uses localStorage for data persistence.

## Features

### Quizzes
- Create quizzes with multiple question types
- Set passing scores
- Automatic scoring with detailed results
- View statistics and question difficulty analysis

### Surveys
- Create surveys with various question types
- Support for anonymous responses
- View response statistics and distributions

### Question Types
- **Multiple Choice** - Single or multiple selection options
- **True/False** - Binary choice questions
- **Short Answer** - Text input with optional correct answer (for quizzes)
- **Rating** - Numeric scale with customizable range
- **Text** - Long-form text responses

## Project Structure

```
quiz-survey-app/
├── src/
│   ├── types.ts          # TypeScript interfaces & types
│   ├── storage.ts        # localStorage service
│   ├── quizService.ts    # Quiz business logic & scoring
│   ├── surveyService.ts  # Survey business logic & statistics
│   └── app.ts            # Main application logic
├── dist/                 # Compiled JavaScript (generated)
├── index.html            # Main HTML file
├── styles.css            # Stylesheet
├── tsconfig.json         # TypeScript configuration
└── README.md
```

## Setup & Usage

### Option 1: Using TypeScript Compiler

1. **Install TypeScript globally (if not installed):**
   ```bash
   npm install -g typescript
   ```

2. **Compile TypeScript:**
   ```bash
   cd quiz-survey-app
   tsc
   ```

3. **Serve the files:**
   You need a local server because of ES modules. Options:
   
   Using Python:
   ```bash
   python -m http.server 8000
   ```
   
   Using Node.js (npx):
   ```bash
   npx serve .
   ```
   
   Using VS Code Live Server extension.

4. **Open in browser:**
   Navigate to `http://localhost:8000`

### Option 2: Pre-compiled (dist folder included)

If the `dist/` folder is already included with compiled JS files:

1. Serve the files using any local server
2. Open in browser

## Data Storage

All data is stored in the browser's localStorage:
- `quizzes` - Quiz definitions
- `surveys` - Survey definitions  
- `quiz_submissions` - Quiz submission records
- `survey_responses` - Survey response records

**Note:** Data persists in the browser. Clearing browser data will remove all quizzes and surveys.

## Browser Compatibility

Works in all modern browsers that support:
- ES2020 JavaScript
- ES Modules
- localStorage

## Development

To modify the application:

1. Edit TypeScript files in `src/`
2. Recompile with `tsc`
3. Refresh browser

## License

MIT

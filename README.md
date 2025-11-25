# Fake News Detector

A sophisticated AI-powered fake news detection system built with React, Tailwind CSS, and LangChain. This application analyzes news content using multiple sources and provides detailed credibility reports.

## Features

- 🤖 **AI-Powered Analysis** - Uses Google Gemini and LangChain for sophisticated content analysis
- 🔍 **Multi-Source Verification** - Cross-references claims with multiple reliable sources
- 📊 **Detailed Reports** - Provides credibility scores, source analysis, and warning indicators
- 🎨 **Beautiful UI** - Modern, responsive interface built with Tailwind CSS
- ⚡ **Real-time Analysis** - Fast processing with live progress indicators

## Prerequisites

Before running this application, make sure you have:

1. **Node.js** (v16 or higher)
2. **Google AI API Key** - Get one from [Google AI Studio](https://makersuite.google.com/app/apikey)
3. **Tavily API Key** - Get one from [Tavily](https://app.tavily.com/)

## Installation

1. **Clone or navigate to the project directory:**
   ```bash
   cd fakeNewsDetector
   ```

2. **Install backend dependencies:**
   ```bash
   npm install express cors concurrently
   ```

3. **Install frontend dependencies:**
   ```bash
   cd frontend
   npm install
   cd ..
   ```

4. **Set up environment variables:**
   Create a `.env` file in the root directory with:
   ```env
   GOOGLE_API_KEY=your_google_ai_api_key_here
   TAVILY_API_KEY=your_tavily_api_key_here
   ```

## Running the Application

### Development Mode (Recommended)

Run both backend and frontend simultaneously:
```bash
npm run dev
```

This will start:
- Backend server on `http://localhost:3001`
- Frontend development server on `http://localhost:5173`

### Production Mode

1. **Build the frontend:**
   ```bash
   cd frontend
   npm run build
   cd ..
   ```

2. **Start the backend server:**
   ```bash
   npm start
   ```

## How to Use

1. **Open the application** in your web browser (usually `http://localhost:5173`)

2. **Paste news content** into the text area - this can be:
   - News headlines
   - Full news articles
   - Social media posts
   - Any text content you want to verify

3. **Click "Analyze Content"** and wait for the AI to process the information

4. **Review the results** which include:
   - **Credibility Score** (0-100)
   - **Confidence Level** of the analysis
   - **Source Analysis** showing which sources were checked
   - **Warning Signs** if any suspicious elements are detected
   - **Detailed Analysis** with reasoning

## API Endpoints

### Health Check
```
GET /api/health
```

### Analyze News Content
```
POST /api/analyze
Content-Type: application/json

{
  "text": "News content to analyze"
}
```

## Technology Stack

### Backend
- **Node.js & Express** - Server framework
- **LangChain** - AI orchestration
- **Google Gemini** - Large language model
- **Tavily API** - Web search and scraping
- **Cheerio** - HTML parsing

### Frontend
- **React** - User interface framework
- **Tailwind CSS** - Styling and design system
- **Vite** - Build tool and development server

## Project Structure

```
fakeNewsDetector/
├── agent.js              # Original analysis logic
├── server.js              # Express API server
├── package.json           # Backend dependencies
├── .env                   # Environment variables
└── frontend/
    ├── src/
    │   ├── components/    # React components
    │   ├── services/      # API utilities
    │   └── ...
    ├── package.json       # Frontend dependencies
    └── ...
```

## Customization

### Adding New Analysis Features

1. **Modify the LangChain pipeline** in `server.js`
2. **Add new nodes** to the StateGraph for additional analysis steps
3. **Update the frontend** to display new result fields

### Styling Changes

The application uses Tailwind CSS. You can:
- Modify colors in `tailwind.config.js`
- Update component styles in the JSX files
- Add custom CSS in `src/index.css`

## Troubleshooting

### Common Issues

1. **"Analysis failed" error**
   - Check your API keys in the `.env` file
   - Ensure you have internet connectivity
   - Verify that the Google AI API and Tavily API are accessible

2. **Frontend not connecting to backend**
   - Make sure the backend is running on port 3001
   - Check for CORS errors in the browser console

3. **Build errors**
   - Ensure all dependencies are installed
   - Try deleting `node_modules` and running `npm install` again

### Debug Mode

To see detailed logs, check the server console where you'll see:
- Search queries being made
- Content being scraped
- AI analysis steps
- Final results

## Contributing

Feel free to contribute by:
- Adding new analysis features
- Improving the UI/UX
- Optimizing performance
- Adding tests

## License

This project is open source. Feel free to use and modify as needed.

## Disclaimer

This tool is designed to assist in fact-checking but should not be the sole source for determining news authenticity. Always verify important information through multiple trusted sources.
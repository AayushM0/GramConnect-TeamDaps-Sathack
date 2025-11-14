# AI Route Agent

The AI Route Agent is an intelligent system that listens to user speech, converts it to text, analyzes the intent, and suggests which route/function should be used in the application.

## Features

- **Route Indexing**: Automatically scans backend routes and frontend pages to build a knowledge base
- **Natural Language Processing**: Uses OpenRouter embeddings to understand user intent
- **Route Suggestion**: Recommends the most relevant routes based on semantic similarity
- **Voice Integration**: Works with speech-to-text systems
- **Web Interface**: Provides a React component for displaying suggestions

## Components

1. **Indexer** (`indexer.js`): Scans the codebase and creates embeddings for routes
2. **Reasoner** (`reasoner.js`): Analyzes queries and finds relevant routes
3. **Agent Route** (`agentRoute.js`): Backend API endpoint for analysis
4. **Voice Agent** (`VoiceAgent.jsx`): Frontend component for displaying results

## Setup

1. Add your OpenRouter API key to the `.env` file:
   ```
   OPENROUTER_API_KEY=your_openrouter_api_key
   ```

2. Install the required dependency:
   ```bash
   cd backend
   npm install
   ```

3. Index the routes:
   ```bash
   npm run index:routes
   ```

## Usage

### Backend API

POST `/agent/analyze`
```json
{
  "query": "I want to create a new complaint"
}
```

Response:
```json
{
  "intent": "create",
  "query": "I want to create a new complaint",
  "bestRoute": {
    "method": "POST",
    "path": "/api/complaints",
    "filePath": "/backend/src/routes/complaintRoutes.js",
    "confidence": 0.92
  },
  "topMatches": [...],
  "reason": "Based on semantic similarity, the route "POST /api/complaints" is the most relevant to your query."
}
```

### Frontend Component

```jsx
import VoiceAgent from './agent/VoiceAgent';

// sttText comes from your speech-to-text system
<VoiceAgent sttText={sttText} />
```

## How It Works

1. **Indexing Phase**: The indexer scans all route files and frontend pages, extracts routes, and generates embeddings using OpenRouter's text-embedding-3-small model.

2. **Analysis Phase**: When a user query comes in, it's converted to an embedding and compared against the stored route embeddings using cosine similarity.

3. **Recommendation Phase**: The top matching routes are returned with confidence scores and reasoning.

## Safety

- The agent only suggests routes and never executes them automatically
- All file operations are wrapped in try/catch blocks
- No global variable pollution or shared-state mutation
- Works offline with local embeddings when OpenRouter is unavailable
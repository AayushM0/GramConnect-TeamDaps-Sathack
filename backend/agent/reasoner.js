import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

// Load environment variables
import dotenv from 'dotenv';
dotenv.config();

// Get the directory name in ES modules
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

/**
 * Calculate cosine similarity between two vectors
 * @param {Array<number>} vecA - First vector
 * @param {Array<number>} vecB - Second vector
 * @returns {number} - Cosine similarity
 */
function cosineSimilarity(vecA, vecB) {
  if (vecA.length !== vecB.length) {
    throw new Error('Vectors must have the same length');
  }
  
  let dotProduct = 0;
  let magnitudeA = 0;
  let magnitudeB = 0;
  
  for (let i = 0; i < vecA.length; i++) {
    dotProduct += vecA[i] * vecB[i];
    magnitudeA += vecA[i] * vecA[i];
    magnitudeB += vecB[i] * vecB[i];
  }
  
  magnitudeA = Math.sqrt(magnitudeA);
  magnitudeB = Math.sqrt(magnitudeB);
  
  if (magnitudeA === 0 || magnitudeB === 0) {
    return 0;
  }
  
  return dotProduct / (magnitudeA * magnitudeB);
}

/**
 * Generate embedding for text using OpenRouter
 * @param {string} text - Text to embed
 * @returns {Array<number>} - Embedding vector
 */
async function generateEmbedding(text) {
  try {
    // Check if API key is set
    if (!process.env.OPENROUTER_API_KEY) {
      console.error('OPENROUTER_API_KEY is not set in environment variables');
      // Return a zero vector as fallback
      return new Array(1536).fill(0);
    }
    
    const response = await fetch('https://openrouter.ai/api/v1/embeddings', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${process.env.OPENROUTER_API_KEY}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        model: 'text-embedding-3-small',
        input: text
      })
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`OpenRouter API error: ${response.status} ${response.statusText} - ${errorText}`);
    }

    const data = await response.json();
    return data.data[0].embedding;
  } catch (error) {
    console.error('Error generating embedding:', error);
    // Return a zero vector as fallback
    return new Array(1536).fill(0);
  }
}

/**
 * Find the most relevant routes for a given query
 * @param {string} query - User query
 * @returns {Object} - Recommended route with confidence and reasoning
 */
async function analyzeQuery(query) {
  console.log(`Analyzing query: ${query}`);
  
  // Load vector store
  const vectorStorePath = path.join(__dirname, 'vectorStore.json');
  if (!fs.existsSync(vectorStorePath)) {
    throw new Error('Vector store not found. Please run the indexer first with "npm run index:routes".');
  }
  
  let vectorStore;
  try {
    vectorStore = JSON.parse(fs.readFileSync(vectorStorePath, 'utf-8'));
  } catch (error) {
    throw new Error(`Error reading vector store: ${error.message}`);
  }
  
  if (!vectorStore || vectorStore.length === 0) {
    throw new Error('Vector store is empty. Please run the indexer first with "npm run index:routes".');
  }
  
  // Generate embedding for the query
  const queryEmbedding = await generateEmbedding(query);
  
  // Calculate similarities
  const similarities = vectorStore.map(route => ({
    ...route,
    similarity: cosineSimilarity(queryEmbedding, route.embedding)
  }));
  
  // Sort by similarity (descending)
  similarities.sort((a, b) => b.similarity - a.similarity);
  
  // Get top 3 matches
  const topMatches = similarities.slice(0, 3);
  
  // Determine the best match
  const bestMatch = topMatches[0];
  
  // Generate reasoning
  let intent = '';
  
  // Enhanced intent detection
  if (query.toLowerCase().includes('login') || query.toLowerCase().includes('sign in')) {
    intent = 'login';
  } else if (query.toLowerCase().includes('register') || query.toLowerCase().includes('signup') || query.toLowerCase().includes('create account')) {
    intent = 'signup';
  } else if (query.toLowerCase().includes('create') || query.toLowerCase().includes('add') || query.toLowerCase().includes('new')) {
    intent = 'create';
  } else if (query.toLowerCase().includes('delete') || query.toLowerCase().includes('remove')) {
    intent = 'delete';
  } else if (query.toLowerCase().includes('update') || query.toLowerCase().includes('edit') || query.toLowerCase().includes('modify')) {
    intent = 'update';
  } else if (query.toLowerCase().includes('get') || query.toLowerCase().includes('list') || query.toLowerCase().includes('show') || query.toLowerCase().includes('view')) {
    intent = 'read';
  } else {
    intent = 'unknown';
  }
  
  // Format the response
  const result = {
    intent: intent,
    query: query,
    bestRoute: bestMatch ? {
      method: bestMatch.method,
      path: bestMatch.path,
      filePath: bestMatch.filePath,
      confidence: bestMatch.similarity
    } : null,
    topMatches: topMatches.map(match => ({
      method: match.method,
      path: match.path,
      filePath: match.filePath,
      confidence: match.similarity
    })),
    reason: bestMatch ? `Based on semantic similarity, the route "${bestMatch.method} ${bestMatch.path}" is the most relevant to your query.` : 'No matching route found.'
  };
  
  return result;
}

export { analyzeQuery };
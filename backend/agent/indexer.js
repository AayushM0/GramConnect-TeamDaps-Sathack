import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

// Get the directory name in ES modules
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

/**
 * Generate embedding for text using OpenRouter
 * @param {string} text - Text to embed
 * @returns {Array<number>} - Embedding vector
 */
async function generateEmbedding(text) {
  try {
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
      throw new Error(`OpenRouter API error: ${response.status} ${response.statusText}`);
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
 * Recursively scan directories to find route files
 * @param {string} dir - Directory to scan
 * @param {RegExp} pattern - Pattern to match files
 * @returns {Array<string>} - List of file paths
 */
function scanFiles(dir, pattern) {
  let results = [];
  const list = fs.readdirSync(dir);
  
  list.forEach(file => {
    file = path.resolve(dir, file);
    const stat = fs.statSync(file);
    
    if (stat && stat.isDirectory()) {
      results = [...results, ...scanFiles(file, pattern)];
    } else if (pattern.test(file)) {
      results.push(file);
    }
  });
  
  return results;
}

/**
 * Extract routes from a route file
 * @param {string} filePath - Path to the route file
 * @returns {Array<Object>} - List of routes with their methods and paths
 */
function extractRoutes(filePath) {
  const content = fs.readFileSync(filePath, 'utf-8');
  const routes = [];
  
  // Regex to match Express route definitions
  const routeRegex = /(get|post|put|delete|patch)\s*\(\s*['"`]([^'"`]+)['"`]/gi;
  let match;
  
  while ((match = routeRegex.exec(content)) !== null) {
    // Extract a more descriptive snippet that includes comments or function names
    const snippet = extractCodeSnippet(content, match.index);
    const descriptiveText = extractDescriptiveText(content, match.index, match[1], match[2]);
    
    routes.push({
      method: match[1].toUpperCase(),
      path: match[2],
      filePath: filePath,
      snippet: snippet,
      descriptiveText: descriptiveText
    });
  }
  
  return routes;
}

/**
 * Extract a code snippet around a matched route
 * @param {string} content - File content
 * @param {number} index - Index of the match
 * @returns {string} - Code snippet
 */
function extractCodeSnippet(content, index) {
  const lines = content.split('\n');
  let lineNumber = 0;
  let charCount = 0;
  
  // Find the line number of the match
  for (let i = 0; i < lines.length; i++) {
    if (charCount + lines[i].length >= index) {
      lineNumber = i;
      break;
    }
    charCount += lines[i].length + 1; // +1 for newline
  }
  
  // Extract 3 lines before and after the match
  const start = Math.max(0, lineNumber - 3);
  const end = Math.min(lines.length, lineNumber + 4);
  
  return lines.slice(start, end).join('\n');
}

/**
 * Extract a more descriptive text for the route based on surrounding context
 * @param {string} content - File content
 * @param {number} index - Index of the match
 * @param {string} method - HTTP method
 * @param {string} path - Route path
 * @returns {string} - Descriptive text
 */
function extractDescriptiveText(content, index, method, path) {
  const lines = content.split('\n');
  let lineNumber = 0;
  let charCount = 0;
  
  // Find the line number of the match
  for (let i = 0; i < lines.length; i++) {
    if (charCount + lines[i].length >= index) {
      lineNumber = i;
      break;
    }
    charCount += lines[i].length + 1; // +1 for newline
  }
  
  // Look for comments or descriptive text around the route
  let descriptiveText = "";
  
  // Check previous lines for comments
  for (let i = lineNumber - 1; i >= Math.max(0, lineNumber - 5); i--) {
    const line = lines[i].trim();
    if (line.startsWith('//') || line.startsWith('/*') || line.startsWith('*')) {
      descriptiveText = line.replace(/^[/]*\s*/, '') + " " + descriptiveText;
    } else if (line.length > 0 && !line.startsWith('router.')) {
      // If we find a non-empty, non-route line, stop looking
      break;
    }
  }
  
  // If no comments found, use the function name if available
  if (!descriptiveText) {
    // Try to find the function name from the route definition
    const routeLine = lines[lineNumber].trim();
    const funcMatch = routeLine.match(/,\s*(\w+)\s*\)/);
    if (funcMatch) {
      descriptiveText = funcMatch[1];
    }
  }
  
  // If still no descriptive text, use a generic description
  if (!descriptiveText) {
    descriptiveText = `Handle ${method.toUpperCase()} request for ${path}`;
  }
  
  return descriptiveText;
}

/**
 * Extract routes from frontend pages/components
 * @param {string} filePath - Path to the frontend file
 * @returns {Array<Object>} - List of routes with their paths
 */
function extractFrontendRoutes(filePath) {
  const content = fs.readFileSync(filePath, 'utf-8');
  const routes = [];
  
  // For frontend files, we'll extract the file path as a route
  const relativePath = path.relative(path.join(__dirname, '..', 'frontend', 'src'), filePath);
  const routePath = '/' + relativePath.replace(/\\/g, '/').replace('.jsx', '').toLowerCase();
  
  routes.push({
    method: 'GET',
    path: routePath,
    filePath: filePath,
    snippet: content.substring(0, Math.min(200, content.length)) + (content.length > 200 ? '...' : '')
  });
  
  return routes;
}

/**
 * Index all routes in the application
 */
async function indexRoutes() {
  console.log('Starting route indexing...');
  
  // Check if OPENROUTER_API_KEY is set
  if (!process.env.OPENROUTER_API_KEY) {
    console.error('ERROR: OPENROUTER_API_KEY is not set in environment variables');
    console.error('Please add OPENROUTER_API_KEY=your_key_here to your .env file');
    return;
  }
  
  const allRoutes = [];
  
  // Index backend routes
  console.log('Indexing backend routes...');
  // Fix the path - we're already in the backend directory
  const backendRoutesDir = path.join(__dirname, '..', 'src', 'routes');
  console.log('Backend routes directory:', backendRoutesDir);
  
  if (!fs.existsSync(backendRoutesDir)) {
    console.error('Backend routes directory does not exist');
    return;
  }
  
  const backendRouteFiles = scanFiles(backendRoutesDir, /\.js$/);
  console.log(`Found ${backendRouteFiles.length} backend route files`);
  
  for (const file of backendRouteFiles) {
    try {
      const routes = extractRoutes(file);
      allRoutes.push(...routes);
      console.log(`Found ${routes.length} routes in ${file}`);
    } catch (error) {
      console.error(`Error processing ${file}:`, error.message);
    }
  }
  
  // Index frontend pages
  console.log('Indexing frontend pages...');
  // Fix the path - go up two levels to the project root, then to frontend
  const projectRoot = path.join(__dirname, '..', '..');
  const frontendPagesDir = path.join(projectRoot, 'frontend', 'src', 'pages');
  console.log('Frontend pages directory:', frontendPagesDir);
  
  if (!fs.existsSync(frontendPagesDir)) {
    console.error('Frontend pages directory does not exist');
    return;
  }
  
  const frontendPageFiles = scanFiles(frontendPagesDir, /\.jsx$/);
  console.log(`Found ${frontendPageFiles.length} frontend page files`);
  
  for (const file of frontendPageFiles) {
    try {
      const routes = extractFrontendRoutes(file);
      allRoutes.push(...routes);
      console.log(`Found ${routes.length} routes in ${file}`);
    } catch (error) {
      console.error(`Error processing ${file}:`, error.message);
    }
  }
  
  // Index frontend components (optional)
  console.log('Indexing frontend components...');
  const frontendComponentsDir = path.join(projectRoot, 'frontend', 'src', 'components');
  console.log('Frontend components directory:', frontendComponentsDir);
  
  if (!fs.existsSync(frontendComponentsDir)) {
    console.error('Frontend components directory does not exist');
    return;
  }
  
  const frontendComponentFiles = scanFiles(frontendComponentsDir, /\.jsx$/);
  console.log(`Found ${frontendComponentFiles.length} frontend component files`);
  
  for (const file of frontendComponentFiles) {
    try {
      const routes = extractFrontendRoutes(file);
      allRoutes.push(...routes);
      console.log(`Found ${routes.length} components in ${file}`);
    } catch (error) {
      console.error(`Error processing ${file}:`, error.message);
    }
  }
  
  console.log(`Total routes found: ${allRoutes.length}`);
  
  if (allRoutes.length === 0) {
    console.log('No routes found. Check if the directories exist and contain files.');
    return;
  }
  
  // Generate embeddings for each route
  console.log('Generating embeddings...');
  const vectorStore = [];
  
  for (let i = 0; i < allRoutes.length; i++) {
    const route = allRoutes[i];
    // Use a more descriptive text for embedding generation
    const textToEmbed = `${route.method} ${route.path} ${route.descriptiveText || route.snippet}`;
    
    try {
      const embedding = await generateEmbedding(textToEmbed);
      vectorStore.push({
        id: i,
        method: route.method,
        path: route.path,
        filePath: route.filePath,
        snippet: route.snippet,
        descriptiveText: route.descriptiveText,
        embedding: embedding
      });
      console.log(`Generated embedding for ${route.method} ${route.path}`);
    } catch (error) {
      console.error(`Error generating embedding for ${route.method} ${route.path}:`, error.message);
    }
  }
  
  // Save vector store to file
  const vectorStorePath = path.join(__dirname, 'vectorStore.json');
  try {
    console.log(`Saving vector store to ${vectorStorePath}`);
    fs.writeFileSync(vectorStorePath, JSON.stringify(vectorStore, null, 2));
    console.log(`Vector store saved to ${vectorStorePath}`);
    console.log(`Indexed ${vectorStore.length} routes`);
  } catch (error) {
    console.error(`Error saving vector store to ${vectorStorePath}:`, error.message);
  }
}

// Run the indexer if this file is executed directly
console.log('Script started, checking if running directly...');
console.log('import.meta.url:', import.meta.url);
console.log('process.argv[1]:', process.argv[1]);

if (import.meta.url === `file://${process.argv[1]}`) {
  console.log('Running indexer directly...');
  indexRoutes().catch(console.error);
} else {
  console.log('indexer.js module loaded');
}

export { indexRoutes };
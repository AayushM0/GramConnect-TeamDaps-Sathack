#!/usr/bin/env node

/**
 * Initialize the AI Route Agent by indexing all routes
 * This script should be run after any major changes to the codebase
 */

import { indexRoutes } from './indexer.js';

console.log('Initializing AI Route Agent...');
console.log('This may take a few moments as we index all routes and generate embeddings using OpenRouter...\n');

try {
  await indexRoutes();
  console.log('\n✅ AI Route Agent initialization complete!');
  console.log('You can now use the agent to analyze user queries and suggest relevant routes.');
} catch (error) {
  console.error('❌ Error initializing AI Route Agent:', error.message);
  process.exit(1);
}
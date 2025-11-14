import { analyzeQuery } from './reasoner.js';

/**
 * Test the agent with sample queries
 */
async function testAgent() {
  console.log('Testing AI Route Agent...\n');
  
  const testQueries = [
    'I want to create a new complaint',
    'Show me all complaints',
    'Delete my account',
    'Update complaint status',
    'Login to my account',
    'Register as a new user'
  ];
  
  for (const query of testQueries) {
    try {
      console.log(`Query: "${query}"`);
      const result = await analyzeQuery(query);
      console.log(`Best route: ${result.bestRoute?.method} ${result.bestRoute?.path} (confidence: ${(result.bestRoute?.confidence * 100).toFixed(2)}%)`);
      console.log(`Intent: ${result.intent}`);
      console.log(`Reason: ${result.reason}\n`);
    } catch (error) {
      console.error(`Error analyzing "${query}":`, error.message);
    }
  }
}

// Run the test if this file is executed directly
if (import.meta.url === `file://${process.argv[1]}`) {
  testAgent().catch(console.error);
}

export { testAgent };
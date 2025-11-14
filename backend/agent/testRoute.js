#!/usr/bin/env node

/**
 * Test the agent route by sending a sample request
 * This script verifies that the agent route is properly integrated
 */

import axios from 'axios';

async function testAgentRoute() {
  console.log('Testing AI Route Agent API endpoint...\n');
  
  const testQueries = [
    'I want to create a new complaint',
    'Show me all complaints',
    'Delete my account'
  ];
  
  for (const query of testQueries) {
    try {
      console.log(`Sending query: "${query}"`);
      
      const response = await axios.post('http://localhost:3000/agent/analyze', {
        query: query
      });
      
      console.log(`✅ Success!`);
      console.log(`   Intent: ${response.data.intent}`);
      console.log(`   Best route: ${response.data.bestRoute?.method} ${response.data.bestRoute?.path}`);
      console.log(`   Confidence: ${(response.data.bestRoute?.confidence * 100).toFixed(2)}%`);
      console.log('');
    } catch (error) {
      if (error.response) {
        console.log(`❌ Error ${error.response.status}: ${error.response.data.message || error.response.statusText}`);
      } else {
        console.log(`❌ Network error: ${error.message}`);
      }
    }
  }
  
  console.log('Test complete.');
}

// Run the test if this file is executed directly
if (import.meta.url === `file://${process.argv[1]}`) {
  testAgentRoute().catch(console.error);
}

export { testAgentRoute };
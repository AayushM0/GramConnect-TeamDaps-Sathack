#!/usr/bin/env node

/**
 * Demo script for the automatic execution flow
 * Shows how the agent understands prompts, finds routes, creates API format, and hits backend
 */

import { executeAPI } from './executor.js';

async function runExecutionDemo() {
  console.log('🚀 AI Agent Execution Flow Demo');
  console.log('===============================\n');
  
  console.log('The AI agent now follows this process:');
  console.log('1. Understand the user prompt');
  console.log('2. Find the appropriate route');
  console.log('3. Create an API format with the data');
  console.log('4. Hit the backend with that request\n');
  
  // Demo 1: Login with parameters in query
  console.log('📋 Demo 1: Login with parameters in query');
  console.log('--------------------------------------');
  console.log('User says: "Login with email user@example.com and password password123"');
  const loginResult1 = await executeAPI('Login with email user@example.com and password password123');
  console.log('Process:');
  console.log('  - Understand prompt: Login intent detected');
  console.log('  - Find route: POST /api/users/login');
  console.log('  - Create API format: { email: "user@example.com", password: "password123" }');
  console.log('  - Hit backend: Sending POST request to /api/users/login');
  console.log('Result:', JSON.stringify(loginResult1, null, 2));
  console.log('');
  
  // Demo 2: Login with missing parameters
  console.log('📋 Demo 2: Login with missing parameters');
  console.log('-----------------------------------');
  console.log('User says: "I want to login to my account"');
  const loginResult2 = await executeAPI('I want to login to my account');
  console.log('Process:');
  console.log('  - Understand prompt: Login intent detected');
  console.log('  - Find route: POST /api/users/login');
  console.log('  - Create API format: Missing email and password');
  console.log('  - Hit backend: Not possible, asking for missing parameters');
  console.log('Result:', JSON.stringify(loginResult2, null, 2));
  console.log('');
  
  // Demo 3: Signup with parameters in query
  console.log('📋 Demo 3: Signup with parameters in query');
  console.log('---------------------------------------');
  console.log('User says: "Signup with name John Doe, email john@example.com, password secure123, phone 1234567890"');
  const signupResult1 = await executeAPI('Signup with name John Doe, email john@example.com, password secure123, phone 1234567890');
  console.log('Process:');
  console.log('  - Understand prompt: Signup intent detected');
  console.log('  - Find route: POST /api/users/register');
  console.log('  - Create API format: { name: "John Doe", email: "john@example.com", password: "secure123", phone: "1234567890", location: {...} }');
  console.log('  - Hit backend: Sending POST request to /api/users/register');
  console.log('Result:', JSON.stringify(signupResult1, null, 2));
  console.log('');
  
  // Demo 4: Signup with missing parameters
  console.log('📋 Demo 4: Signup with missing parameters');
  console.log('------------------------------------');
  console.log('User says: "I want to create a new account with name Jane Smith and email jane@example.com"');
  const signupResult2 = await executeAPI('I want to create a new account with name Jane Smith and email jane@example.com');
  console.log('Process:');
  console.log('  - Understand prompt: Signup intent detected');
  console.log('  - Find route: POST /api/users/register');
  console.log('  - Create API format: Missing password and phone');
  console.log('  - Hit backend: Not possible, asking for missing parameters');
  console.log('Result:', JSON.stringify(signupResult2, null, 2));
  console.log('');
  
  console.log('✨ The AI agent now automatically:');
  console.log('   • Understands user prompts using natural language processing');
  console.log('   • Finds the appropriate backend routes');
  console.log('   • Extracts parameters directly from user queries');
  console.log('   • Creates proper API request formats');
  console.log('   • Executes API calls automatically when possible');
  console.log('   • Asks for missing information when needed');
}

// Run the demo if this file is executed directly
if (import.meta.url === `file://${process.argv[1]}`) {
  runExecutionDemo().catch(console.error);
}

export { runExecutionDemo };
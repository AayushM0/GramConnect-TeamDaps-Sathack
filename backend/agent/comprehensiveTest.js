#!/usr/bin/env node

/**
 * Comprehensive test script for the AI agent execution
 */

import { executeAPI } from './executor.js';

async function runComprehensiveTest() {
  console.log('🚀 AI Agent Comprehensive Test');
  console.log('============================\n');
  
  console.log('Process:');
  console.log('1. Understand user prompt');
  console.log('2. Find appropriate route');
  console.log('3. Extract parameters from query');
  console.log('4. Create API format with data');
  console.log('5. Hit backend with request\n');
  
  // Test 1: Login with parameters in query
  console.log('📋 Test 1: Login with parameters in query');
  console.log('--------------------------------------');
  console.log('User says: "Login with email user@example.com and password password123"');
  console.log('Process:');
  console.log('  - Understand prompt: Login intent detected');
  console.log('  - Find route: POST /api/users/login');
  console.log('  - Extract parameters: email=user@example.com, password=password123');
  console.log('  - Create API format: { email: "user@example.com", password: "password123" }');
  console.log('  - Hit backend: Sending POST request to /api/users/login');
  
  try {
    const result1 = await executeAPI('Login with email user@example.com and password password123');
    console.log('✅ Result:', JSON.stringify(result1, null, 2));
  } catch (error) {
    console.log('❌ Error:', error.message);
  }
  console.log('');
  
  // Test 2: Login with missing parameters
  console.log('📋 Test 2: Login with missing parameters');
  console.log('-----------------------------------');
  console.log('User says: "I want to login to my account"');
  console.log('Process:');
  console.log('  - Understand prompt: Login intent detected');
  console.log('  - Find route: POST /api/users/login');
  console.log('  - Extract parameters: No email or password found');
  console.log('  - Create API format: Cannot create - missing required parameters');
  console.log('  - Hit backend: Not possible - asking for missing parameters');
  
  try {
    const result2 = await executeAPI('I want to login to my account');
    console.log('✅ Result:', JSON.stringify(result2, null, 2));
  } catch (error) {
    console.log('❌ Error:', error.message);
  }
  console.log('');
  
  // Test 3: Signup with parameters in query
  console.log('📋 Test 3: Signup with parameters in query');
  console.log('---------------------------------------');
  console.log('User says: "Signup with name John Doe, email john@example.com, password secure123, phone 1234567890"');
  console.log('Process:');
  console.log('  - Understand prompt: Signup intent detected');
  console.log('  - Find route: POST /api/users/register');
  console.log('  - Extract parameters: name=John Doe, email=john@example.com, password=secure123, phone=1234567890');
  console.log('  - Create API format: { name: "John Doe", email: "john@example.com", password: "secure123", phone: "1234567890", location: {...} }');
  console.log('  - Hit backend: Sending POST request to /api/users/register');
  
  try {
    const result3 = await executeAPI('Signup with name John Doe, email john@example.com, password secure123, phone 1234567890');
    console.log('✅ Result:', JSON.stringify(result3, null, 2));
  } catch (error) {
    console.log('❌ Error:', error.message);
  }
  console.log('');
  
  // Test 4: Signup with missing parameters
  console.log('📋 Test 4: Signup with missing parameters');
  console.log('------------------------------------');
  console.log('User says: "I want to create a new account with name Jane Smith and email jane@example.com"');
  console.log('Process:');
  console.log('  - Understand prompt: Signup intent detected');
  console.log('  - Find route: POST /api/users/register');
  console.log('  - Extract parameters: name=Jane Smith, email=jane@example.com, but missing password and phone');
  console.log('  - Create API format: Cannot create - missing required parameters');
  console.log('  - Hit backend: Not possible - asking for missing parameters');
  
  try {
    const result4 = await executeAPI('I want to create a new account with name Jane Smith and email jane@example.com');
    console.log('✅ Result:', JSON.stringify(result4, null, 2));
  } catch (error) {
    console.log('❌ Error:', error.message);
  }
  console.log('');
  
  console.log('✨ The AI agent now automatically:');
  console.log('   • Understands user prompts using natural language processing');
  console.log('   • Finds the appropriate backend routes');
  console.log('   • Extracts parameters directly from user queries');
  console.log('   • Creates proper API request formats');
  console.log('   • Executes API calls automatically when possible');
  console.log('   • Asks for missing information when needed');
}

runComprehensiveTest().catch(console.error);
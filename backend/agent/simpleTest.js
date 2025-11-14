#!/usr/bin/env node

/**
 * Simple test script for the AI agent execution
 */

import { executeAPI } from './executor.js';

async function runSimpleTest() {
  console.log('🚀 AI Agent Simple Test');
  console.log('======================\n');
  
  // Test 1: Login with parameters in query
  console.log('Test 1: Login with parameters in query');
  console.log('------------------------------------');
  try {
    const result1 = await executeAPI('Login with email user@example.com and password password123');
    console.log('Result:', JSON.stringify(result1, null, 2));
  } catch (error) {
    console.log('Error:', error.message);
  }
  console.log('');
  
  // Test 2: Login with missing parameters
  console.log('Test 2: Login with missing parameters');
  console.log('---------------------------------');
  try {
    const result2 = await executeAPI('I want to login to my account');
    console.log('Result:', JSON.stringify(result2, null, 2));
  } catch (error) {
    console.log('Error:', error.message);
  }
  console.log('');
  
  // Test 3: Signup with parameters in query
  console.log('Test 3: Signup with parameters in query');
  console.log('-----------------------------------');
  try {
    const result3 = await executeAPI('Signup with name John Doe, email john@example.com, password secure123, phone 1234567890');
    console.log('Result:', JSON.stringify(result3, null, 2));
  } catch (error) {
    console.log('Error:', error.message);
  }
  console.log('');
  
  console.log('✅ Tests completed!');
}

runSimpleTest().catch(console.error);
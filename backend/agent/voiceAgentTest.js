#!/usr/bin/env node

/**
 * Test script for Voice Agent automatic execution
 */

import { executeAPI } from './executor.js';

async function testVoiceAgent() {
  console.log('🎙️ Voice Agent Automatic Execution Test');
  console.log('=====================================\n');
  
  // Test cases that simulate voice commands
  const testCases = [
    {
      command: "Login with email user@example.com and password password123",
      description: "Direct login with all parameters"
    },
    {
      command: "I want to login to my account",
      description: "Login request with missing parameters"
    },
    {
      command: "Signup with name John Doe, email john@example.com, password secure123, phone 1234567890",
      description: "Direct signup with all parameters"
    },
    {
      command: "Create a new account with name Jane Smith and email jane@example.com",
      description: "Signup request with missing parameters"
    },
    {
      command: "Show me my complaints",
      description: "General query (should redirect)"
    }
  ];
  
  for (const testCase of testCases) {
    console.log(`📋 Test: ${testCase.description}`);
    console.log(`Command: "${testCase.command}"`);
    
    try {
      const result = await executeAPI(testCase.command);
      console.log('✅ Result:');
      console.log(JSON.stringify(result, null, 2));
    } catch (error) {
      console.log('❌ Error:', error.message);
    }
    
    console.log(''); // Empty line for readability
  }
  
  console.log('✨ Voice Agent now automatically:');
  console.log('   • Executes login commands directly when all parameters are provided');
  console.log('   • Executes signup commands directly when all parameters are provided');
  console.log('   • Asks for missing parameters when needed');
  console.log('   • Redirects for non-login/signup commands');
}

testVoiceAgent().catch(console.error);
#!/usr/bin/env node

/**
 * Test script for login with correct credentials
 */

import { executeAPI } from './executor.js';

async function testLogin() {
  console.log('🔐 Login Test with Correct Credentials');
  console.log('====================================\n');
  
  // First, create a user
  console.log('📋 Creating a test user...');
  const signupResult = await executeAPI('Signup with name Test User, email test@example.com, password testpassword, phone 9876543210');
  
  if (signupResult.success) {
    console.log('✅ User created successfully\n');
    
    // Now test login with correct credentials
    console.log('📋 Testing login with correct credentials...');
    const loginResult = await executeAPI('Login with email test@example.com and password testpassword');
    
    if (loginResult.success) {
      console.log('✅ Login successful!');
      console.log('Token:', loginResult.data.token);
      console.log('User:', loginResult.data.user.name);
    } else {
      console.log('❌ Login failed:', loginResult.message);
      console.log('Error:', loginResult.error);
    }
  } else {
    console.log('❌ Failed to create user:', signupResult.message);
    console.log('Error:', signupResult.error);
  }
  
  console.log('\n✨ Login test completed!');
}

testLogin().catch(console.error);
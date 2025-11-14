import axios from 'axios';
import { analyzeQuery } from './reasoner.js';

/**
 * Execute API calls based on user intent
 * @param {string} query - User query
 * @param {Object} context - User context (token, etc.)
 * @returns {Object} - Execution result
 */
async function executeAPI(query, context = {}) {
  try {
    // First, analyze the query to understand intent
    const analysis = await analyzeQuery(query);
    
    // Extract intent and parameters from the query
    const intent = analysis.intent;
    const route = analysis.bestRoute;
    
    console.log(`Executing intent: ${intent} for route: ${route?.method} ${route?.path}`);
    
    // Handle different intents
    switch(intent) {
      case 'login':
        return await handleLogin(query, context);
      case 'signup':
      case 'create':
        return await handleSignup(query, context);
      default:
        // For other intents, return the suggested route
        return {
          success: true,
          message: 'Query analyzed successfully',
          analysis: analysis,
          action: 'redirect',
          route: route
        };
    }
  } catch (error) {
    console.error('Error executing API:', error);
    return {
      success: false,
      error: error.message
    };
  }
}

/**
 * Handle login intent
 * @param {string} query - User query
 * @param {Object} context - User context
 * @returns {Object} - Login result
 */
async function handleLogin(query, context) {
  // Try to extract parameters from query if not in context
  const extractedParams = extractLoginParameters(query);
  const email = context.email || extractedParams.email;
  const password = context.password || extractedParams.password;
  
  // Check if we have email and password
  if (email && password) {
    try {
      // Make actual API call to login
      const response = await axios.post('http://localhost:5000/api/users/login', {
        email: email,
        password: password
      });
      
      return {
        success: true,
        message: 'Login successful',
        action: 'login_success',
        data: response.data
      };
    } catch (error) {
      return {
        success: false,
        message: 'Login failed',
        action: 'login_failed',
        error: error.response?.data || error.message
      };
    }
  } else {
    // Ask for missing parameters
    const missingParams = [];
    if (!email) missingParams.push('email');
    if (!password) missingParams.push('password');
    
    return {
      success: false,
      message: 'Missing required parameters for login',
      action: 'missing_params',
      missingParams: missingParams,
      intent: 'login'
    };
  }
}

/**
 * Handle signup intent
 * @param {string} query - User query
 * @param {Object} context - User context
 * @returns {Object} - Signup result
 */
async function handleSignup(query, context) {
  // Try to extract parameters from query if not in context
  const extractedParams = extractSignupParameters(query);
  
  // Merge context and extracted parameters
  const mergedParams = {
    ...extractedParams,
    ...context
  };
  
  // Check if we have required signup parameters
  const requiredParams = ['name', 'email', 'password', 'phone', 'location'];
  const missingParams = requiredParams.filter(param => !mergedParams[param]);
  
  if (missingParams.length === 0) {
    try {
      // Make actual API call to register
      const response = await axios.post('http://localhost:5000/api/users/register', {
        name: mergedParams.name,
        email: mergedParams.email,
        password: mergedParams.password,
        phone: mergedParams.phone,
        location: mergedParams.location,
        role: mergedParams.role || 'citizen'
      });
      
      return {
        success: true,
        message: 'Signup successful',
        action: 'signup_success',
        data: response.data
      };
    } catch (error) {
      return {
        success: false,
        message: 'Signup failed',
        action: 'signup_failed',
        error: error.response?.data || error.message
      };
    }
  } else {
    return {
      success: false,
      message: 'Missing required parameters for signup',
      action: 'missing_params',
      missingParams: missingParams,
      intent: 'signup'
    };
  }
}

/**
 * Extract login parameters from query using pattern matching
 * @param {string} query - User query
 * @returns {Object} - Extracted parameters
 */
function extractLoginParameters(query) {
  const params = {};
  
  // Extract email
  const emailMatch = query.match(/(?:email|mail)\s*(?:is|:)?\s*["']?([a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,})["']?/i);
  if (emailMatch) params.email = emailMatch[1];
  
  // Extract password
  const passwordMatch = query.match(/(?:password|pass)\s*(?:is|:)?\s*["']?(\w+)["']?/i);
  if (passwordMatch) params.password = passwordMatch[1];
  
  // If we didn't find email with "email" keyword, try to find any email
  if (!params.email) {
    const anyEmailMatch = query.match(/([a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,})/);
    if (anyEmailMatch) params.email = anyEmailMatch[1];
  }
  
  return params;
}

/**
 * Extract signup parameters from query using pattern matching
 * @param {string} query - User query
 * @returns {Object} - Extracted parameters
 */
function extractSignupParameters(query) {
  const params = {};
  
  // Extract name
  const nameMatch = query.match(/(?:my\s+name\s+is|name\s+is|name:?)\s*["']?([a-zA-Z\s]+)["']?/i);
  if (nameMatch) params.name = nameMatch[1].trim();
  
  // Extract email
  const emailMatch = query.match(/(?:email|mail)\s*(?:is|:)?\s*["']?([a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,})["']?/i);
  if (emailMatch) params.email = emailMatch[1];
  
  // Extract password
  const passwordMatch = query.match(/(?:password|pass)\s*(?:is|:)?\s*["']?(\w+)["']?/i);
  if (passwordMatch) params.password = passwordMatch[1];
  
  // Extract phone
  const phoneMatch = query.match(/(?:phone|mobile)(?:\s+number)?\s*(?:is|:)?\s*["']?([\d\s-]+)["']?/i);
  if (phoneMatch) params.phone = phoneMatch[1].trim();
  
  // If we didn't find email with "email" keyword, try to find any email
  if (!params.email) {
    const anyEmailMatch = query.match(/([a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,})/);
    if (anyEmailMatch) params.email = anyEmailMatch[1];
  }
  
  // Set default location if not found
  params.location = {
    state: 'Default State',
    district: 'Default District',
    block: 'Default Block'
  };
  
  return params;
}

export { executeAPI };
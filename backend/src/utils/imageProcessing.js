import { spawn } from 'child_process';
import fs from 'fs';
import path from 'path';
import axios from 'axios';

/**
 * Execute Python script to generate image description
 * @param {string} imagePath - Path to the uploaded image
 * @returns {Promise<string>} - Generated description
 */
export const generateImageDescription = (imagePath) => {
  return new Promise((resolve, reject) => {
    // Get the absolute path to the img_to_txt directory
    const imgToTxtDir = path.join(process.cwd(), '..', 'img_to_txt');
    const scriptPath = path.join(imgToTxtDir, 'generate_description.py');
    const configPath = path.join(imgToTxtDir, 'config.json');
    
    console.log('Executing Python script:', scriptPath);
    console.log('Image path:', imagePath);
    console.log('Working directory:', imgToTxtDir);
    
    // Check if the image file exists
    if (!fs.existsSync(imagePath)) {
      reject(new Error(`Image file not found: ${imagePath}`));
      return;
    }
    
    // Check if the script exists
    if (!fs.existsSync(scriptPath)) {
      reject(new Error(`Image processing script not found: ${scriptPath}`));
      return;
    }
    
    // Check if Python dependencies are available
    const pythonCheck = spawn('python', ['-c', 'import PIL, transformers, torch; print("Dependencies OK")'], {
      cwd: imgToTxtDir
    });
    
    let pythonCheckOutput = '';
    let pythonCheckError = '';
    
    pythonCheck.stdout.on('data', (data) => {
      pythonCheckOutput += data.toString();
    });
    
    pythonCheck.stderr.on('data', (data) => {
      pythonCheckError += data.toString();
    });
    
    pythonCheck.on('close', (code) => {
      if (code !== 0) {
        const errorMessage = `Python dependencies not installed. Please run: pip install -r ${path.join(imgToTxtDir, 'requirements.txt')}\nError: ${pythonCheckError}`;
        console.error('Python dependency error:', errorMessage);
        reject(new Error(errorMessage));
        return;
      }
      
      // Spawn Python process for image processing
      const python = spawn('python', [
        scriptPath,
        '--image', imagePath,
        '--config', configPath
      ], {
        cwd: imgToTxtDir
      });
      
      let stdout = '';
      let stderr = '';
      
      python.stdout.on('data', (data) => {
        stdout += data.toString();
      });
      
      python.stderr.on('data', (data) => {
        stderr += data.toString();
      });
      
      python.on('close', (code) => {
        if (code !== 0) {
          console.error('Python script error:', stderr);
          reject(new Error(`Python script exited with code ${code}: ${stderr}`));
          return;
        }
        
        // Parse the output to extract the description
        try {
          // Look for the description in the stdout
          const lines = stdout.split('\n');
          let description = '';
          
          for (let i = 0; i < lines.length; i++) {
            if (lines[i].includes('Description:')) {
              description = lines[i].replace('Description:', '').trim();
              break;
            }
          }
          
          if (description) {
            console.log('Generated description:', description);
            resolve(description);
          } else {
            // Try to parse as JSON if it's a structured output
            try {
              const jsonMatch = stdout.match(/\[.*\]/s);
              if (jsonMatch) {
                const results = JSON.parse(jsonMatch[0]);
                if (results.length > 0 && results[0].description) {
                  resolve(results[0].description);
                  return;
                }
              }
            } catch (parseError) {
              // Ignore parse error and fall through
            }
            
            reject(new Error('Could not extract description from Python output'));
          }
        } catch (error) {
          reject(new Error(`Failed to parse Python output: ${error.message}`));
        }
      });
      
      python.on('error', (error) => {
        console.error('Failed to start Python process:', error);
        reject(new Error(`Failed to start Python process: ${error.message}`));
      });
    });
  });
};

/**
 * Use OpenRouter API to generate title and category from description
 * @param {string} description - Image description
 * @returns {Promise<Object>} - Generated title and category
 */
export const generateTitleAndCategory = async (description) => {
  try {
    const apiKey = process.env.OPENROUTER_API_KEY;
    if (!apiKey) {
      throw new Error('OPENROUTER_API_KEY is not configured');
    }
    
    console.log('Generating title and category for description:', description);
    
    const response = await axios.post('https://openrouter.ai/api/v1/chat/completions', {
      model: "openai/gpt-3.5-turbo",
      messages: [
        {
          role: "system",
          content: "You are a helpful assistant that analyzes civic issue descriptions and generates appropriate titles and categories. Categories should be one of: water, electricity, roads, healthcare, education, other."
        },
        {
          role: "user",
          content: `Based on this description of a civic issue, generate a concise title (max 10 words) and appropriate category:
          
"${description}"

Respond in JSON format: {"title": "...", "category": "..."}`
        }
      ],
      temperature: 0.7,
      max_tokens: 150
    }, {
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'HTTP-Referer': 'http://localhost:5000', // Your site URL
        'X-Title': 'JanMitra', // Your app name
        'Content-Type': 'application/json'
      }
    });
    
    const content = response.data.choices[0].message.content;
    console.log('OpenRouter response:', content);
    
    // Extract JSON from the response
    try {
      // Try to find JSON in the response
      const jsonMatch = content.match(/\{.*\}/s);
      if (jsonMatch) {
        const result = JSON.parse(jsonMatch[0]);
        return {
          title: result.title || 'Civic Issue Report',
          category: result.category || 'other'
        };
      }
    } catch (parseError) {
      // If JSON parsing fails, try to extract manually
      console.log('Could not parse JSON, extracting manually');
      const titleMatch = content.match(/"title"\s*:\s*"([^"]+)"/i);
      const categoryMatch = content.match(/"category"\s*:\s*"([^"]+)"/i);
      
      return {
        title: titleMatch ? titleMatch[1] : 'Civic Issue Report',
        category: categoryMatch ? categoryMatch[1] : 'other'
      };
    }
    
    // Fallback if no JSON found
    return {
      title: 'Civic Issue Report',
      category: 'other'
    };
  } catch (error) {
    console.error('Error generating title and category:', error.message);
    throw new Error(`Failed to generate title and category: ${error.message}`);
  }
};

export default {
  generateImageDescription,
  generateTitleAndCategory
};
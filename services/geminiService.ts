import { GoogleGenAI, Type } from "@google/genai";
import { GeneratedCode } from '../types';

const API_KEY = process.env.API_KEY;

if (!API_KEY) {
  throw new Error("API_KEY environment variable is not set");
}

const ai = new GoogleGenAI({ apiKey: API_KEY });

const codeGenerationSchema = {
  type: Type.ARRAY,
  items: {
    type: Type.OBJECT,
    properties: {
      path: {
        type: Type.STRING,
        description: 'The full path of the file, including directories (e.g., "index.html", "css/style.css", "js/app.js").',
      },
      content: {
        type: Type.STRING,
        description: 'The full content of the file. If modifying a file, this should be the complete new content.',
      },
    },
    required: ['path', 'content'],
  }
};

export const generateWebsiteCode = async (prompt: string, currentCode?: GeneratedCode): Promise<GeneratedCode> => {
  try {
    const contextPrompt = currentCode && currentCode.length > 0
      ? `
        You are an expert web developer AI. The user wants to modify an existing web project.
        Below is the current file structure and content of the project.

        Current Project Files:
        ${currentCode.map(file => `
        --- File: ${file.path} ---
        ${file.content}
        --------------------------
        `).join('\n')}

        User's Change Request: "${prompt}"

        Based on the user's request, update the existing files or create new ones.
        - IMPORTANT: Return the *complete* project structure, including all modified and unmodified files. 
        - If you modify a file, provide its full new content.
        - If a file is not changed, return it as is.
        - If you add a new file, include it in the structure.
        - If a file should be deleted, simply omit it from the returned array.
        - The main HTML file MUST be named 'index.html' and reside at the root.
        - Ensure all HTML files are complete HTML5 documents starting with <!DOCTYPE html>.
        - The main HTML file must include the script for Tailwind CSS: <script src="https://cdn.tailwindcss.com"></script>.
      `
      : `
        You are an expert web developer AI. The user wants to create a new web project from scratch.

        User's Initial Request: "${prompt}"

        Generate a complete, modern, and visually appealing web project based on the user's request.
        The project may consist of multiple files (HTML, CSS, JavaScript, PHP).
        
        Follow these instructions carefully:
        1.  **File Structure**: Create a logical file structure. For example, place CSS in a 'css/' folder and JavaScript in a 'js/' folder. The main HTML file MUST be named 'index.html' and be at the root.
        2.  **HTML (index.html and others)**: Write complete HTML5 documents. They MUST start with <!DOCTYPE html>.
            - Inside the <head>, include a relevant <title> and meta tags.
            - CRITICAL: The main HTML file must include the script for Tailwind CSS: <script src="https://cdn.tailwindcss.com"></script>.
            - Link to your CSS and JS files using relative paths (e.g., <link rel="stylesheet" href="css/style.css">).
            - All styling should primarily use Tailwind CSS classes.
        3.  **CSS**: Provide custom CSS only if a style is impossible with Tailwind.
        4.  **JavaScript**: Provide client-side interactivity.
        5.  **PHP**: Provide server-side logic if requested.
      `;

    const finalPrompt = `
      ${contextPrompt}

      Your final output MUST be a single, valid JSON array of file objects, where each object has "path" and "content" keys. Do not wrap it in markdown backticks.
      
      Example for a simple project:
      [
        {
          "path": "index.html",
          "content": "<!DOCTYPE html>..."
        },
        {
          "path": "css/style.css",
          "content": "body { font-family: sans-serif; }"
        }
      ]
    `;

    const response = await ai.models.generateContent({
      model: "gemini-2.5-pro",
      contents: [{ parts: [{ text: finalPrompt }] }],
      config: {
        responseMimeType: "application/json",
        responseSchema: codeGenerationSchema,
      },
    });

    const jsonText = response.text.trim();
    const parsedJson = JSON.parse(jsonText);
    
    if (Array.isArray(parsedJson)) {
        return parsedJson.filter(file => file.path && typeof file.content === 'string');
    }
    
    throw new Error("API did not return a valid file array.");

  } catch (error) {
    console.error("Error generating website code:", error);
    const errorMessage = error instanceof Error ? error.message : "An unknown error occurred.";
    return [{
      path: 'error.html',
      content: `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Error</title>
    <script src="https://cdn.tailwindcss.com"></script>
</head>
<body>
    <div class="p-4 m-4 text-red-400 bg-red-900/50 rounded-lg">
        <h2 class="font-bold text-lg">Error Generating Code</h2>
        <p>${errorMessage}</p>
        <p class="mt-2 text-sm text-red-300">Please check the console for more details and try again.</p>
    </div>
</body>
</html>`,
    }];
  }
};
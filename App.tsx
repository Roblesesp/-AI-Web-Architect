import React, { useState, useCallback, useRef } from 'react';
import { ChatPanel } from './components/ChatPanel';
import { CodeEditorPanel } from './components/CodeEditorPanel';
import { ChatMessage, GeneratedCode } from './types';
import { generateWebsiteCode } from './services/geminiService';
import { SparklesIcon, SaveIcon, LoadIcon } from './components/Icons';

const initialCode: GeneratedCode = [{
  path: 'index.html',
  content: `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>AI Web Architect</title>
    <script src="https://cdn.tailwindcss.com"></script>
</head>
<body class="bg-gray-100">
    <div class="flex items-center justify-center h-screen">
        <div class="text-center p-8">
            <h1 class="text-4xl font-bold text-gray-800 mb-4">Welcome to AI Web Architect</h1>
            <p class="text-lg text-gray-600">Describe the website you want to build in the chat panel on the left.</p>
            <p class="text-md text-gray-500 mt-2">For example: "Create a portfolio page for a photographer."</p>
        </div>
    </div>
</body>
</html>`
}];

const initialMessages: ChatMessage[] = [
    {
        role: 'model',
        text: "¡Hola! Soy tu asistente de desarrollo web. Describe la página que te gustaría crear y generaré el código por ti."
    }
];

function App() {
  const [messages, setMessages] = useState<ChatMessage[]>(initialMessages);
  const [code, setCode] = useState<GeneratedCode>(initialCode);
  const [isLoading, setIsLoading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);


  const handleSendMessage = useCallback(async (prompt: string) => {
    const newUserMessage: ChatMessage = { role: 'user', text: prompt };
    setMessages(prev => [...prev, newUserMessage]);
    setIsLoading(true);

    // Pass the current code to the generation function for context
    const generatedCode = await generateWebsiteCode(prompt, code);
    setCode(generatedCode);

    const newModelMessage: ChatMessage = {
      role: 'model',
      text: "He actualizado el proyecto según tu solicitud. Revisa la previsualización y los archivos. ¿Qué más te gustaría cambiar?",
    };

    setMessages(prev => [...prev, newModelMessage]);
    setIsLoading(false);
  }, [code]); // Add `code` as a dependency

  const handleSaveProject = () => {
    const projectData = {
      messages,
      code,
    };
    const blob = new Blob([JSON.stringify(projectData, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'ai-web-architect-project.json';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleLoadProject = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const text = e.target?.result;
        if (typeof text !== 'string') throw new Error("File is not valid text.");
        const projectData = JSON.parse(text);
        
        if (projectData.messages && Array.isArray(projectData.messages) && Array.isArray(projectData.code)) {
            setMessages(projectData.messages);
            setCode(projectData.code);
        } else {
          throw new Error("Invalid project file structure.");
        }
      } catch (error) {
        console.error("Failed to load project:", error);
        alert(`Error al cargar el proyecto: ${error instanceof Error ? error.message : "Unknown error"}`);
      }
    };
    reader.readAsText(file);
    event.target.value = '';
  };

  const triggerFileLoad = () => {
    fileInputRef.current?.click();
  }

  return (
    <div className="h-screen w-screen flex flex-col p-4 bg-slate-900 gap-4">
      <header className="flex-shrink-0 flex justify-between items-start">
        <div>
            <div className="flex items-center gap-3">
                <SparklesIcon className="w-8 h-8 text-sky-400"/>
                <h1 className="text-2xl font-bold text-slate-100">AI Web Architect</h1>
            </div>
            <p className="text-slate-400">Tu estudio de desarrollo web impulsado por IA</p>
        </div>
        <div className="flex items-center gap-2">
            <button
                onClick={handleSaveProject}
                className="flex items-center gap-2 px-3 py-1.5 text-sm font-medium rounded-md bg-slate-700 text-slate-200 hover:bg-slate-600 transition-all focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-slate-900 focus:ring-sky-500"
                aria-label="Save project"
            >
                <SaveIcon className="w-4 h-4" />
                <span>Guardar</span>
            </button>
            <button
                onClick={triggerFileLoad}
                className="flex items-center gap-2 px-3 py-1.5 text-sm font-medium rounded-md bg-slate-700 text-slate-200 hover:bg-slate-600 transition-all focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-slate-900 focus:ring-sky-500"
                aria-label="Load project"
            >
                <LoadIcon className="w-4 h-4" />
                <span>Cargar</span>
            </button>
            <input
                type="file"
                ref={fileInputRef}
                onChange={handleLoadProject}
                className="hidden"
                accept=".json"
            />
        </div>
      </header>
      
      <main className="flex-1 grid grid-cols-1 lg:grid-cols-5 gap-4 min-h-0">
        <div className="lg:col-span-2 min-h-0">
          <ChatPanel messages={messages} onSendMessage={handleSendMessage} isLoading={isLoading} />
        </div>
        <div className="lg:col-span-3 min-h-0">
          <CodeEditorPanel code={code} />
        </div>
      </main>
    </div>
  );
}

export default App;

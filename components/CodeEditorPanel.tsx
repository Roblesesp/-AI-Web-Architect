import React, { useState, useMemo, useCallback, useEffect } from 'react';
import { GeneratedCode, GeneratedFile } from '../types';
import { CopyIcon, CheckIcon, DownloadIcon, FullScreenIcon, ExitFullScreenIcon } from './Icons';

interface CodeEditorPanelProps {
  code: GeneratedCode;
}

const CodeEditor: React.FC<{ code: string; language: string }> = ({ code, language }) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = useCallback(() => {
    navigator.clipboard.writeText(code).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  }, [code]);

  return (
    <div className="relative h-full font-mono text-sm bg-slate-900 rounded-b-lg">
      <button
        onClick={handleCopy}
        className="absolute top-2 right-2 p-2 rounded-md bg-slate-700 hover:bg-slate-600 text-slate-300 transition-all focus:outline-none focus:ring-2 focus:ring-sky-500"
        aria-label={`Copy ${language} code`}
      >
        {copied ? <CheckIcon className="w-5 h-5 text-green-400" /> : <CopyIcon className="w-5 h-5" />}
      </button>
      <textarea
        readOnly
        value={code}
        className="w-full h-full p-4 bg-transparent text-slate-300 resize-none border-none focus:outline-none focus:ring-0"
        spellCheck="false"
      />
    </div>
  );
};

const FullScreenPreview: React.FC<{ srcDoc: string; onClose: () => void }> = ({ srcDoc, onClose }) => {
    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape') {
                onClose();
            }
        };
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [onClose]);

    return (
        <div className="fixed inset-0 z-50 bg-slate-900/80 backdrop-blur-sm flex flex-col">
            <div className="flex-shrink-0 flex justify-end p-2">
                <button
                    onClick={onClose}
                    className="flex items-center gap-2 px-3 py-1.5 text-sm font-medium rounded-md bg-slate-700 text-slate-200 hover:bg-slate-600 transition-all focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-slate-900 focus:ring-sky-500"
                    aria-label="Exit full screen"
                >
                    <ExitFullScreenIcon className="w-5 h-5" />
                    <span>Cerrar (Esc)</span>
                </button>
            </div>
            <div className="flex-grow p-4 pb-4">
                 <iframe
                    srcDoc={srcDoc}
                    title="Full Screen Preview"
                    className="w-full h-full border-2 border-slate-700 rounded-lg bg-white"
                    sandbox="allow-scripts allow-same-origin"
                />
            </div>
        </div>
    );
};

export const CodeEditorPanel: React.FC<CodeEditorPanelProps> = ({ code }) => {
  const [activeTab, setActiveTab] = useState<string>('Preview');
  const [isDownloading, setIsDownloading] = useState(false);
  const [isFullScreen, setIsFullScreen] = useState(false);

  useEffect(() => {
    if (activeTab !== 'Preview' && !code.find(file => file.path === activeTab)) {
      setActiveTab('Preview');
    }
  }, [code, activeTab]);

  const previewSrcDoc = useMemo(() => {
    const htmlFile = code.find(f => f.path === 'index.html') || code.find(f => f.path.endsWith('.html'));
    if (!htmlFile) return '<html><body style="background: #1e293b; color: #e2e8f0; font-family: sans-serif; display: grid; place-content: center; height: 100vh; margin: 0;"><h1>No HTML file found to preview.</h1></body></html>';

    let htmlContent = htmlFile.content;

    const cssFiles = code.filter(f => f.path.endsWith('.css'));
    const jsFiles = code.filter(f => f.path.endsWith('.js'));
    
    const cssContent = cssFiles.map(f => f.content).join('\n\n');
    if (cssContent) {
      htmlContent = htmlContent.replace('</head>', `<style>${cssContent}</style></head>`);
    }

    const jsContent = jsFiles.map(f => f.content).join('\n\n');
    if (jsContent) {
      htmlContent = htmlContent.replace('</body>', `<script>${jsContent}</script></body>`);
    }

    return htmlContent;
  }, [code]);

  const handleDownload = useCallback(async () => {
    if (code.length === 0) {
        alert("No code to download.");
        return;
    }
    setIsDownloading(true);
    try {
      const JSZip = (window as any).JSZip;
      if (!JSZip) {
        console.error("JSZip library is not loaded.");
        alert("Could not start download. JSZip library is missing.");
        setIsDownloading(false);
        return;
      }

      const zip = new JSZip();
      
      code.forEach(file => {
        zip.file(file.path, file.content);
      });
      
      const content = await zip.generateAsync({ type: "blob" });
      
      let downloadName = 'website-project.zip';
      const htmlFile = code.find(f => f.path.toLowerCase() === 'index.html');
      if (htmlFile) {
          const titleMatch = htmlFile.content.match(/<title>(.*?)<\/title>/i);
          if (titleMatch && titleMatch[1]) {
              const projectName = titleMatch[1]
                  .trim()
                  .toLowerCase()
                  .replace(/[\s_]+/g, '-')
                  .replace(/[^a-z0-9-]/g, '')
                  .replace(/-+/g, '-');
              if (projectName) {
                  downloadName = `${projectName}.zip`;
              }
          }
      }

      const link = document.createElement("a");
      link.href = URL.createObjectURL(content);
      link.download = downloadName;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(link.href);

    } catch (error) {
      console.error("Error creating zip file:", error);
      alert("An error occurred while creating the zip file.");
    } finally {
      setIsDownloading(false);
    }
  }, [code]);

  const renderContent = () => {
    if (activeTab === 'Preview') {
      return (
        <div className="h-full bg-white rounded-b-lg overflow-hidden">
          <iframe
            srcDoc={previewSrcDoc}
            title="Preview"
            className="w-full h-full border-0"
            sandbox="allow-scripts allow-same-origin"
          />
        </div>
      );
    }
    
    const activeFile = code.find(file => file.path === activeTab);
    if (activeFile) {
      const language = activeTab.split('.').pop() || 'text';
      return <CodeEditor code={activeFile.content} language={language.toUpperCase()} />;
    }

    return null;
  };
  
  const TABS = ['Preview', ...code.map(file => file.path)];

  return (
    <>
      {isFullScreen && <FullScreenPreview srcDoc={previewSrcDoc} onClose={() => setIsFullScreen(false)} />}
      <div className="flex flex-col h-full bg-slate-800 rounded-lg shadow-lg">
        <div className="flex-shrink-0 flex justify-between items-center border-b border-slate-700">
          <nav className="flex space-x-2 px-2 overflow-x-auto" aria-label="Tabs">
            {TABS.map((tab) => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={`
                  flex-shrink-0 mt-2 px-4 py-2 text-sm font-medium rounded-t-md transition-colors whitespace-nowrap
                  focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-slate-800 focus:ring-sky-500
                  ${
                    activeTab === tab
                      ? 'bg-slate-900 text-sky-400'
                      : 'text-slate-400 hover:text-slate-200 hover:bg-slate-700/50'
                  }
                `}
              >
                {tab}
              </button>
            ))}
          </nav>
          <div className="pr-4 flex-shrink-0 flex items-center gap-2">
              {activeTab === 'Preview' && (
                  <button
                      onClick={() => setIsFullScreen(true)}
                      className="p-1.5 text-sm font-medium rounded-md bg-slate-700 text-slate-200 hover:bg-slate-600 transition-all focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-slate-800 focus:ring-sky-500"
                      aria-label="Enter full screen preview"
                  >
                      <FullScreenIcon className="w-4 h-4" />
                  </button>
              )}
              <button
                  onClick={handleDownload}
                  disabled={isDownloading || code.length === 0}
                  className="flex items-center gap-2 px-3 py-1.5 text-sm font-medium rounded-md bg-sky-600 text-white hover:bg-sky-500 disabled:bg-slate-600 disabled:cursor-not-allowed transition-all focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-slate-800 focus:ring-sky-500"
                  aria-label="Download project as zip"
              >
                  <DownloadIcon className="w-4 h-4" />
                  <span>{isDownloading ? 'Descargando...' : 'Descargar'}</span>
              </button>
          </div>
        </div>
        <div className="flex-grow min-h-0">
          {renderContent()}
        </div>
      </div>
    </>
  );
};
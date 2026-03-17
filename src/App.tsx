/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { generateEdoCastleImage } from './services/geminiService';
import { 
  TowerControl as Tower, 
  Cloud, 
  Sun, 
  CloudRain, 
  Moon, 
  Camera, 
  Download, 
  Loader2,
  Info,
  History,
  Map as MapIcon,
  Globe
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

declare global {
  interface Window {
    aistudio: {
      hasSelectedApiKey: () => Promise<boolean>;
      openSelectKey: () => Promise<void>;
    };
  }
}

type Weather = 'day' | 'sunset' | 'rain' | 'night';
type TimePeriod = 'edo' | 'modern';
type ViewType = 'exterior' | 'interior';

export default function App() {
  const [prompt, setPrompt] = useState('');
  const [weather, setWeather] = useState<Weather>('day');
  const [timePeriod, setTimePeriod] = useState<TimePeriod>('edo');
  const [viewType, setViewType] = useState<ViewType>('exterior');
  const [quality, setQuality] = useState<'standard' | 'high'>('high');
  const [isGenerating, setIsGenerating] = useState(false);
  const [progress, setProgress] = useState(0);
  const [generatedImage, setGeneratedImage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [hasApiKey, setHasApiKey] = useState(false);

  useEffect(() => {
    const checkKey = async () => {
      if (window.aistudio?.hasSelectedApiKey) {
        const selected = await window.aistudio.hasSelectedApiKey();
        setHasApiKey(selected);
      }
    };
    checkKey();
  }, []);

  const handleOpenKeyDialog = async () => {
    if (window.aistudio?.openSelectKey) {
      await window.aistudio.openSelectKey();
      setHasApiKey(true);
    }
  };

  // Simulate progress
  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (isGenerating) {
      setProgress(0);
      interval = setInterval(() => {
        setProgress((prev) => {
          if (prev >= 95) return prev;
          const increment = Math.random() * 15;
          return Math.min(prev + increment, 95);
        });
      }, 800);
    } else {
      setProgress(0);
    }
    return () => clearInterval(interval);
  }, [isGenerating]);

  const handleGenerate = async () => {
    if (isGenerating) return;
    
    setIsGenerating(true);
    setError(null);
    
    try {
      // Modify prompt based on view type
      const enhancedPrompt = viewType === 'interior' 
        ? `Interior of the Edo Castle main keep. Massive wooden pillars (keyaki), steep wooden staircases, dark polished wooden floors, golden sliding doors (fusuma-e) with pine tree paintings, dim lighting from paper lanterns. ${prompt}`
        : prompt;

      const imageUrl = await generateEdoCastleImage(enhancedPrompt, weather, timePeriod, quality);
      setGeneratedImage(imageUrl);
      setProgress(100);
    } catch (err: any) {
      if (err.message?.includes('RESOURCE_EXHAUSTED') || err.status === 429) {
        setError('APIの利用制限（クォータ）に達しました。ご自身のAPIキーを設定するか、品質を「Standard」に下げてお試しください。');
      } else if (err.message?.includes('PERMISSION_DENIED') || err.status === 403) {
        setError(
          'APIの実行権限がありません。4Kモデル（High Quality）の使用には有料のGoogle CloudプロジェクトのAPIキーが必要です。' +
          '品質を「Standard」に切り替えるか、https://ai.google.dev/gemini-api/docs/billing をご確認ください。'
        );
      } else {
        setError('画像の生成に失敗しました。もう一度お試しください。');
      }
      console.error(err);
    } finally {
      setTimeout(() => setIsGenerating(false), 500);
    }
  };

  const handleDownload = () => {
    if (!generatedImage) return;
    const link = document.createElement('a');
    link.href = generatedImage;
    link.download = `edo-castle-${timePeriod}-${weather}-${Date.now()}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const weatherOptions: { id: Weather; label: string; icon: React.ReactNode }[] = [
    { id: 'day', label: '昼 (Day)', icon: <Sun className="w-4 h-4" /> },
    { id: 'sunset', label: '夕方 (Sunset)', icon: <History className="w-4 h-4" /> },
    { id: 'rain', label: '雨 (Rain)', icon: <CloudRain className="w-4 h-4" /> },
    { id: 'night', label: '夜 (Night)', icon: <Moon className="w-4 h-4" /> },
  ];

  return (
    <div className="min-h-screen bg-[#141414] text-[#E4E3E0] font-sans selection:bg-[#F27D26] selection:text-white">
      {/* Header */}
      <header className="border-b border-[#E4E3E0]/10 p-6 flex justify-between items-center">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-[#F27D26] rounded-sm flex items-center justify-center">
            <Tower className="text-[#141414] w-6 h-6" />
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight uppercase">Edo Castle Architect AI</h1>
            <p className="text-[10px] text-[#E4E3E0]/50 uppercase tracking-[0.2em]">Historical Reconstruction Engine v1.0</p>
          </div>
        </div>
        <div className="flex items-center gap-4">
          <div className="flex items-center bg-white/5 border border-white/10 rounded-lg p-1">
            <button
              onClick={() => setQuality('standard')}
              className={`px-3 py-1 rounded text-[10px] uppercase tracking-wider transition-all ${quality === 'standard' ? 'bg-[#F27D26] text-black font-bold' : 'text-white/40 hover:text-white'}`}
            >
              Standard
            </button>
            <button
              onClick={() => setQuality('high')}
              className={`px-3 py-1 rounded text-[10px] uppercase tracking-wider transition-all ${quality === 'high' ? 'bg-[#F27D26] text-black font-bold' : 'text-white/40 hover:text-white'}`}
            >
              High (4K)
            </button>
          </div>
          {!hasApiKey && (
            <button
              onClick={handleOpenKeyDialog}
              className="px-4 py-2 bg-[#F27D26]/10 border border-[#F27D26]/30 rounded text-[10px] uppercase tracking-widest text-[#F27D26] hover:bg-[#F27D26]/20 transition-all"
            >
              Select API Key
            </button>
          )}
          <div className="hidden md:flex items-center gap-6 text-[10px] uppercase tracking-widest text-[#E4E3E0]/40">
            <div className="flex items-center gap-2">
              <span className={`w-1.5 h-1.5 rounded-full ${hasApiKey ? 'bg-emerald-500' : 'bg-amber-500'} animate-pulse`}></span>
              {hasApiKey ? 'Premium Mode' : 'Standard Mode'}
            </div>
            <div>Kan'ei Era Model Loaded</div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto p-6 grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Controls Panel */}
        <div className="lg:col-span-4 space-y-8">
          <section className="space-y-4">
            <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-widest text-[#E4E3E0]/60">
              <Info className="w-3 h-3" />
              <span>Configuration</span>
            </div>
            
            <div className="space-y-6 bg-[#1A1A1A] p-6 border border-[#E4E3E0]/5 rounded-lg">
              {/* View Type Selection */}
              <div className="space-y-2">
                <label className="text-[10px] uppercase tracking-widest text-[#E4E3E0]/40">Perspective / View</label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    onClick={() => setViewType('exterior')}
                    className={`flex items-center justify-center gap-2 p-3 rounded border text-xs transition-all ${
                      viewType === 'exterior' 
                        ? 'bg-[#F27D26] border-[#F27D26] text-[#141414] font-bold' 
                        : 'bg-[#141414] border-[#E4E3E0]/10 text-[#E4E3E0]/60 hover:border-[#E4E3E0]/30'
                    }`}
                  >
                    <Tower className="w-4 h-4" />
                    外観 (Exterior)
                  </button>
                  <button
                    onClick={() => setViewType('interior')}
                    className={`flex items-center justify-center gap-2 p-3 rounded border text-xs transition-all ${
                      viewType === 'interior' 
                        ? 'bg-[#F27D26] border-[#F27D26] text-[#141414] font-bold' 
                        : 'bg-[#141414] border-[#E4E3E0]/10 text-[#E4E3E0]/60 hover:border-[#E4E3E0]/30'
                    }`}
                  >
                    <MapIcon className="w-4 h-4" />
                    内部 (Interior)
                  </button>
                </div>
              </div>

              {/* Time Period Selection */}
              <div className="space-y-2">
                <label className="text-[10px] uppercase tracking-widest text-[#E4E3E0]/40">Time Period / Setting</label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    onClick={() => setTimePeriod('edo')}
                    className={`flex items-center justify-center gap-2 p-3 rounded border text-xs transition-all ${
                      timePeriod === 'edo' 
                        ? 'bg-[#F27D26] border-[#F27D26] text-[#141414] font-bold' 
                        : 'bg-[#141414] border-[#E4E3E0]/10 text-[#E4E3E0]/60 hover:border-[#E4E3E0]/30'
                    }`}
                  >
                    <History className="w-4 h-4" />
                    江戸時代 (Edo)
                  </button>
                  <button
                    onClick={() => setTimePeriod('modern')}
                    className={`flex items-center justify-center gap-2 p-3 rounded border text-xs transition-all ${
                      timePeriod === 'modern' 
                        ? 'bg-[#F27D26] border-[#F27D26] text-[#141414] font-bold' 
                        : 'bg-[#141414] border-[#E4E3E0]/10 text-[#E4E3E0]/60 hover:border-[#E4E3E0]/30'
                    }`}
                  >
                    <Globe className="w-4 h-4" />
                    現代 (Modern)
                  </button>
                </div>
              </div>

              {/* Prompt Input */}
              <div className="space-y-2">
                <label className="text-[10px] uppercase tracking-widest text-[#E4E3E0]/40">Custom Prompt (Optional)</label>
                <textarea
                  value={prompt}
                  onChange={(e) => setPrompt(e.target.value)}
                  placeholder="例: 堀から見上げた構図、桜が舞っている..."
                  className="w-full bg-[#141414] border border-[#E4E3E0]/10 rounded p-3 text-sm focus:border-[#F27D26] outline-none transition-colors min-h-[100px] resize-none"
                />
              </div>

              {/* Weather Selection */}
              <div className="space-y-2">
                <label className="text-[10px] uppercase tracking-widest text-[#E4E3E0]/40">Environment / Weather</label>
                <div className="grid grid-cols-2 gap-2">
                  {weatherOptions.map((opt) => (
                    <button
                      key={opt.id}
                      onClick={() => setWeather(opt.id)}
                      className={`flex items-center gap-2 p-3 rounded border text-xs transition-all ${
                        weather === opt.id 
                          ? 'bg-[#F27D26] border-[#F27D26] text-[#141414] font-bold' 
                          : 'bg-[#141414] border-[#E4E3E0]/10 text-[#E4E3E0]/60 hover:border-[#E4E3E0]/30'
                      }`}
                    >
                      {opt.icon}
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Generate Button */}
              <button
                onClick={handleGenerate}
                disabled={isGenerating}
                className="w-full bg-[#E4E3E0] text-[#141414] py-4 rounded font-bold uppercase tracking-widest hover:bg-white transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
              >
                {isGenerating ? (
                  <>
                    <Loader2 className="w-5 h-5 animate-spin" />
                    Generating...
                  </>
                ) : (
                  <>
                    <Camera className="w-5 h-5" />
                    Reconstruct Keep
                  </>
                )}
              </button>

              {error && (
                <p className="text-red-400 text-[10px] uppercase tracking-wider text-center">{error}</p>
              )}
            </div>
          </section>

          <section className="space-y-4">
            <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-widest text-[#E4E3E0]/60">
              <History className="w-3 h-3" />
              <span>Historical Specs</span>
            </div>
            <div className="bg-[#1A1A1A] p-4 border border-[#E4E3E0]/5 rounded-lg text-[10px] space-y-2 font-mono text-[#E4E3E0]/40">
              <div className="flex justify-between"><span>Total Height</span><span>58.63m</span></div>
              <div className="flex justify-between"><span>Wooden Structure</span><span>43.63m</span></div>
              <div className="flex justify-between"><span>Stone Base</span><span>15.00m</span></div>
              <div className="flex justify-between"><span>Total Area</span><span>4141.56m²</span></div>
              <div className="flex justify-between"><span>Room Count</span><span>71</span></div>
              <div className="flex justify-between"><span>Gables (Hafu)</span><span>2 O-hafu / 4-6 Kara / 8-12 Chidori</span></div>
              <div className="flex justify-between"><span>Moat Width (South)</span><span>15.0m</span></div>
              <div className="flex justify-between"><span>Era</span><span>Kan'ei (1638)</span></div>
              <div className="pt-2 mt-2 border-t border-[#E4E3E0]/5">
                <a 
                  href="https://maps.app.goo.gl/HqE9ERuQgS1BkNCp7" 
                  target="_blank" 
                  rel="noopener noreferrer"
                  className="flex items-center gap-2 text-[#F27D26] hover:underline"
                >
                  <MapIcon className="w-3 h-3" />
                  View Historical Site (Google Maps)
                </a>
              </div>
            </div>
          </section>
        </div>

        {/* Preview Panel */}
        <div className="lg:col-span-8 flex flex-col gap-4">
          <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-widest text-[#E4E3E0]/60">
            <div className="flex items-center gap-2">
              <Camera className="w-3 h-3" />
              <span>Visual Output</span>
            </div>
            {generatedImage && (
              <button 
                onClick={handleDownload}
                className="flex items-center gap-2 hover:text-[#F27D26] transition-colors cursor-pointer bg-transparent border-none"
              >
                <Download className="w-3 h-3" />
                Download
              </button>
            )}
          </div>

          <div className="relative aspect-video bg-[#1A1A1A] border border-[#E4E3E0]/10 rounded-lg overflow-hidden flex items-center justify-center group">
            <AnimatePresence mode="wait">
              {generatedImage ? (
                <motion.img
                  key={generatedImage}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  src={generatedImage}
                  alt="Generated Edo Castle"
                  className="w-full h-full object-cover"
                  referrerPolicy="no-referrer"
                />
              ) : (
                <div className="text-center space-y-4 p-12">
                  {isGenerating ? (
                    <div className="space-y-4">
                      <div className="relative w-24 h-24 mx-auto">
                        <Loader2 className="w-24 h-24 animate-spin text-[#F27D26] opacity-20" />
                        <div className="absolute inset-0 flex items-center justify-center">
                          <span className="text-lg font-mono font-bold text-[#F27D26]">
                            {Math.round(progress)}%
                          </span>
                        </div>
                      </div>
                      <p className="text-[10px] uppercase tracking-[0.3em] text-[#E4E3E0]/40 animate-pulse">
                        Processing Historical Data...
                      </p>
                    </div>
                  ) : (
                    <>
                      <Tower className="w-16 h-16 mx-auto text-[#E4E3E0]/10" />
                      <p className="text-[10px] uppercase tracking-[0.3em] text-[#E4E3E0]/30">
                        Ready for Reconstruction
                      </p>
                    </>
                  )}
                </div>
              )}
            </AnimatePresence>

            {/* Viewfinder Overlay */}
            <div className="absolute inset-0 pointer-events-none border-[20px] border-transparent">
              <div className="absolute top-0 left-0 w-8 h-8 border-t border-l border-[#E4E3E0]/20"></div>
              <div className="absolute top-0 right-0 w-8 h-8 border-t border-r border-[#E4E3E0]/20"></div>
              <div className="absolute bottom-0 left-0 w-8 h-8 border-b border-l border-[#E4E3E0]/20"></div>
              <div className="absolute bottom-0 right-0 w-8 h-8 border-b border-r border-[#E4E3E0]/20"></div>
              <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-4 h-4 border border-[#E4E3E0]/10 rounded-full"></div>
            </div>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="bg-[#1A1A1A] p-4 border border-[#E4E3E0]/5 rounded-lg">
              <p className="text-[8px] uppercase tracking-widest text-[#E4E3E0]/30 mb-1">Resolution</p>
              <p className="text-xs font-mono">3840 x 2160 (8K)</p>
            </div>
            <div className="bg-[#1A1A1A] p-4 border border-[#E4E3E0]/5 rounded-lg">
              <p className="text-[8px] uppercase tracking-widest text-[#E4E3E0]/30 mb-1">Engine</p>
              <p className="text-xs font-mono">Gemini 2.5 Flash</p>
            </div>
            <div className="bg-[#1A1A1A] p-4 border border-[#E4E3E0]/5 rounded-lg">
              <p className="text-[8px] uppercase tracking-widest text-[#E4E3E0]/30 mb-1">Style</p>
              <p className="text-xs font-mono">Photorealistic CG</p>
            </div>
            <div className="bg-[#1A1A1A] p-4 border border-[#E4E3E0]/5 rounded-lg">
              <p className="text-[8px] uppercase tracking-widest text-[#E4E3E0]/30 mb-1">Accuracy</p>
              <p className="text-xs font-mono">Kan'ei Era Spec</p>
            </div>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="mt-12 border-t border-[#E4E3E0]/10 p-8 text-[10px] text-[#E4E3E0]/30 uppercase tracking-[0.2em] text-center">
        &copy; 2026 Edo Castle Digital Reconstruction Project
      </footer>
    </div>
  );
}

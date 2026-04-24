
import React, { useState } from 'react';
import { GoogleGenAI, Modality } from "@google/genai";
import { motion } from 'motion/react';

interface MusicTabProps {
  t: any;
}

const MusicTab: React.FC<MusicTabProps> = ({ t }) => {
  const [prompt, setPrompt] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [lyrics, setLyrics] = useState('');
  const [mimeType, setMimeType] = useState('audio/wav');
  const [modelType, setModelType] = useState<'clip' | 'pro'>('clip');

  const handleGenerate = async () => {
    if (!prompt.trim()) return;
    setIsLoading(true);
    setAudioUrl(null);
    setLyrics('');
    
    try {
      const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || '' });
      const model = modelType === 'clip' ? "lyria-3-clip-preview" : "lyria-3-pro-preview";
      
      const response = await ai.models.generateContentStream({
        model: model,
        contents: prompt,
        config: {
          responseModalities: [Modality.AUDIO]
        }
      });

      let audioBase64 = "";
      let firstText = "";
      let detectedMime = "audio/wav";

      for await (const chunk of response) {
        const parts = chunk.candidates?.[0]?.content?.parts;
        if (!parts) continue;
        for (const part of parts) {
          if (part.inlineData?.data) {
            if (!audioBase64 && part.inlineData.mimeType) {
              detectedMime = part.inlineData.mimeType;
            }
            audioBase64 += part.inlineData.data;
          }
          if (part.text && !firstText) {
            firstText = part.text;
          }
        }
      }

      setLyrics(firstText);
      setMimeType(detectedMime);
      
      if (audioBase64) {
        const binary = atob(audioBase64);
        const bytes = new Uint8Array(binary.length);
        for (let i = 0; i < binary.length; i++) {
          bytes[i] = binary.charCodeAt(i);
        }
        const blob = new Blob([bytes], { type: detectedMime });
        setAudioUrl(URL.createObjectURL(blob));
      }
    } catch (error) {
      console.error('Music generation failed:', error);
      alert('Generation failed. Please check your connection and API key.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-10 py-10 p-6 md:p-10 w-full animate-in fade-in">
       <div className="bg-gradient-to-br from-[#1a1d23] to-[#0f1115] p-10 rounded-[50px] border border-white/10 shadow-2xl relative overflow-hidden">
         <div className="absolute top-0 right-0 p-8 opacity-10">
           <i className="fas fa-music text-8xl text-indigo-500"></i>
         </div>
         
         <div className="flex items-center gap-4 mb-8">
            <div className="w-12 h-12 rounded-2xl bg-indigo-600 flex items-center justify-center shadow-lg shadow-indigo-600/20">
              <i className="fas fa-waveform-lines text-white"></i>
            </div>
            <h2 className="text-3xl font-black tracking-tight">{t.musicEngine}</h2>
         </div>

         <div className="space-y-6">
            <textarea 
              value={prompt} 
              onChange={e => setPrompt(e.target.value)} 
              className="w-full bg-black/50 border border-white/5 rounded-3xl p-8 text-xl text-white outline-none focus:ring-2 ring-indigo-500/30 transition min-h-[160px]" 
              placeholder={t.musicPlaceholder} 
            />

            <div className="flex flex-wrap justify-center gap-4">
               <button 
                 onClick={() => setModelType('clip')}
                 className={`px-8 py-4 rounded-2xl font-bold border-2 transition flex items-center gap-2 ${modelType === 'clip' ? 'border-indigo-500 bg-indigo-500/20 text-indigo-400' : 'border-white/5 bg-black/40 text-gray-500'}`}
               >
                 <i className="fas fa-scissors text-xs"></i> Lyria Clip (30s)
               </button>
               <button 
                 onClick={() => setModelType('pro')}
                 className={`px-8 py-4 rounded-2xl font-bold border-2 transition flex items-center gap-2 ${modelType === 'pro' ? 'border-purple-500 bg-purple-500/20 text-purple-400' : 'border-white/5 bg-black/40 text-gray-500'}`}
               >
                 <i className="fas fa-star text-xs"></i> Lyria Pro (Full)
               </button>
            </div>

            <button 
              onClick={handleGenerate} 
              disabled={isLoading || !prompt.trim()} 
              className={`w-full py-6 rounded-3xl font-black text-lg uppercase tracking-widest transition shadow-2xl active:scale-95 ${isLoading ? 'bg-black/50 text-white/20' : 'bg-indigo-600 hover:bg-indigo-500 text-white shadow-indigo-600/20'}`}
            >
              {isLoading ? (
                <div className="flex items-center justify-center gap-3">
                  <i className="fas fa-compact-disc animate-spin"></i>
                  <span>{t.composing}</span>
                </div>
              ) : (
                <div className="flex items-center justify-center gap-3">
                  <i className="fas fa-wand-magic-sparkles"></i>
                  <span>{t.generateMusic}</span>
                </div>
              )}
            </button>
         </div>
       </div>

       {audioUrl && (
         <motion.div 
           initial={{ opacity: 0, y: 20 }}
           animate={{ opacity: 1, y: 0 }}
           className="bg-[#1a1d23] p-8 rounded-[40px] border border-white/5 shadow-2xl"
         >
            <div className="flex items-center justify-between mb-8">
              <h3 className="text-xs font-black uppercase tracking-widest text-indigo-400">Master Track</h3>
              <a href={audioUrl} download={`lyria-track-${Date.now()}.wav`} className="text-[10px] font-black uppercase tracking-widest text-white/40 hover:text-white transition">
                <i className="fas fa-download mr-1"></i> Download
              </a>
            </div>
            
            <audio src={audioUrl} controls autoPlay className="w-full mb-8 custom-audio" />
            
            {lyrics && (
              <div className="p-6 bg-black/40 rounded-3xl border border-white/5">
                <div className="flex items-center gap-2 mb-4">
                   <i className="fas fa-quote-left text-indigo-500 text-xs"></i>
                   <span className="text-[10px] font-black uppercase text-white/40 tracking-widest">{t.lyrics}</span>
                </div>
                <div className="text-gray-300 text-sm leading-relaxed whitespace-pre-wrap italic">
                  {lyrics}
                </div>
              </div>
            )}
         </motion.div>
       )}
    </div>
  );
};

export default MusicTab;

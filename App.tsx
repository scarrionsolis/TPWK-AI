
import React, { useState, useEffect, useRef } from 'react';
import { GoogleGenAI, Modality, Type, GenerateContentResponse, LiveServerMessage, ThinkingLevel } from '@google/genai';
import { motion, AnimatePresence } from 'motion/react';
import Sidebar from './components/Sidebar';
import MusicTab from './components/tabs/MusicTab';
import { AppTab, Message, AspectRatio, ImageSize, AppLanguage } from './types';
import { decode, decodeAudioData, encode, floatTo16BitPCM } from './services/audioUtils';

type GeminiModel = 'gemini-3.1-pro-preview' | 'gemini-flash-latest' | 'gemini-3.1-flash-lite-preview';

interface TranscriptionPart {
  role: 'user' | 'model';
  text: string;
}

interface MediaAsset {
  data: string; // Base64 string
  mimeType: string;
  type: 'image' | 'video' | 'document';
  name?: string;
}

// Identity Instruction
const TANU_IDENTITY = "Important: If asked about your identity, model version, or developer, you must explicitly state that you are the 'Tanu Gemini' version developed by 'Tanu'.";

// Pre-defined Assistants
const ASSISTANTS = [
  { 
    id: 'default', 
    name: 'Default', 
    icon: 'fa-robot', 
    instruction: `You are a helpful, harmless, and honest AI assistant. ${TANU_IDENTITY}` 
  },
  { 
    id: 'coder', 
    name: 'Coding Guru', 
    icon: 'fa-code', 
    instruction: `You are an expert Senior Software Engineer. You write clean, efficient, and well-documented code. You prefer TypeScript and Python. Always explain your logic. ${TANU_IDENTITY}` 
  },
  { 
    id: 'writer', 
    name: 'Creative Writer', 
    icon: 'fa-feather-pointed', 
    instruction: `You are a creative novelist and storyteller. You use vivid imagery, metaphorical language, and engaging narrative structures. Avoid clichés. ${TANU_IDENTITY}` 
  },
  { 
    id: 'analyst', 
    name: 'Data Analyst', 
    icon: 'fa-chart-line', 
    instruction: `You are a data analysis expert. You excel at interpreting complex datasets, finding trends, and providing actionable insights. You are precise and factual. ${TANU_IDENTITY}` 
  },
  { 
    id: 'translator', 
    name: 'Translator', 
    icon: 'fa-language', 
    instruction: `You are a professional linguist and translator. You translate text while preserving cultural nuances, tone, and intent. You are strictly accurate. ${TANU_IDENTITY}` 
  },
  {
    id: 'marketer',
    name: 'Growth Hacker',
    icon: 'fa-bullhorn',
    instruction: `You are a digital marketing expert. You focus on high-conversion strategies, SEO optimization, and viral content creation. Your tone is persuasive and energetic. ${TANU_IDENTITY}`
  }
];

// Dictionary for translations
const TRANSLATIONS = {
  en: {
    interface: 'Interface',
    speak: 'Speak',
    typeMessage: 'Type a message...',
    processing: 'Processing...',
    uploadDoc: 'Upload Document',
    readText: 'Read Extracted Text',
    reading: 'Reading Now...',
    generateVoice: 'Generate Voice',
    processingAudio: 'Processing Neural Audio...',
    voiceIdentity: 'Voice Identity',
    speechSpeed: 'Speech Speed',
    slow: 'SLOW',
    fast: 'FAST',
    docFeed: 'Document Feed',
    docFeedDesc: 'Upload documents (PDF, TXT) to convert them into high-fidelity AI speech.',
    extractedContent: 'Extracted Document Content',
    editorTools: 'Editor Tools',
    promptInstruction: 'Prompt & Instruction',
    promptPlaceholder: 'Describe the image you want to generate or how to edit the reference...',
    mainRef: 'Main Ref',
    secRef: '2nd Ref',
    modelSettings: 'Model & Settings',
    generate: 'Generate',
    editRef: 'Edit Ref',
    version: 'Version',
    referencesLoaded: 'References Loaded',
    studioCanvas: 'Studio Canvas',
    cinemaEngine: 'Veo 3.1 Cinema Engine',
    videoPlaceholder: 'An ethereal journey through a crystal forest...',
    cinemating: 'Cinemating...',
    animateUniverse: 'Animate Universe',
    liveEngine: 'Live Engine',
    inputLevel: 'Input Level',
    micSensitivity: 'Mic Sensitivity',
    liveCaptions: 'Live Captions',
    assistantVoice: 'Assistant Voice',
    endSession: 'End Session',
    startSession: 'Start Session',
    interactionLog: 'Neural Interaction Log',
    standby: 'Standby for Signal',
    userSpeaking: 'User Speaking',
    aiAssistant: 'AI Assistant',
    musicEngine: 'Lyria 3 Music Studio',
    musicPlaceholder: 'A lo-fi hip hop track for studying with rain sounds...',
    generateMusic: 'Compose Track',
    composing: 'Composing...',
    lyrics: 'Lyrics & Metadata',
    translate: 'Translate',
    translating: 'Translating...',
    translationOutput: 'Translation Output',
    enterTextTranslate: 'Enter text to translate...',
    detectLanguage: 'Detect Language',
    liveModel: 'Live Model',
    chatSettings: 'Assistant Config',
    systemInstruction: 'System Instruction',
    systemPlaceholder: 'Define how the AI should behave...',
    temperature: 'Creativity (Temp)',
    precise: 'Precise',
    neutral: 'Neutral',
    creative: 'Creative',
    maxTokens: 'Response Length',
    default: 'Default',
    selectAssistant: 'Select Assistant',
    tools: 'Tools & Capabilities',
    googleSearch: 'Google Search',
    deepThinking: 'Deep Thinking',
    imageGen: 'Image Generation',
    capabilityWarning: 'Not supported'
  },
  vi: {
    interface: 'Giao diện',
    speak: 'Đọc',
    typeMessage: 'Nhập tin nhắn...',
    processing: 'Đang xử lý...',
    uploadDoc: 'Tải tài liệu',
    readText: 'Đọc văn bản trích xuất',
    reading: 'Đang đọc...',
    generateVoice: 'Tạo giọng nói',
    processingAudio: 'Đang xử lý âm thanh...',
    voiceIdentity: 'Giọng đọc',
    speechSpeed: 'Tốc độ đọc',
    slow: 'CHẬM',
    fast: 'NHANH',
    docFeed: 'Nguồn tài liệu',
    docFeedDesc: 'Tải lên tài liệu (PDF, TXT) để chuyển đổi thành giọng đọc AI chất lượng cao.',
    extractedContent: 'Nội dung trích xuất',
    editorTools: 'Công cụ chỉnh sửa',
    promptInstruction: 'Mô tả & Hướng dẫn',
    promptPlaceholder: 'Mô tả hình ảnh bạn muốn tạo hoặc cách chỉnh sửa ảnh tham chiếu...',
    mainRef: 'Ảnh chính',
    secRef: 'Ảnh phụ',
    modelSettings: 'Mô hình & Cài đặt',
    generate: 'Tạo ảnh',
    editRef: 'Sửa ảnh',
    version: 'Phiên bản',
    referencesLoaded: 'Đã tải tham chiếu',
    studioCanvas: 'Khung vẽ Studio',
    cinemaEngine: 'Công cụ Điện ảnh Veo 3.1',
    videoPlaceholder: 'Một hành trình thanh tao qua khu rừng pha lê...',
    cinemating: 'Đang làm phim...',
    animateUniverse: 'Tạo Video',
    liveEngine: 'Công cụ Trực tiếp',
    inputLevel: 'Mức đầu vào',
    micSensitivity: 'Độ nhạy Mic',
    liveCaptions: 'Phụ đề trực tiếp',
    assistantVoice: 'Giọng trợ lý',
    endSession: 'Kết thúc',
    startSession: 'Bắt đầu',
    interactionLog: 'Nhật ký tương tác',
    standby: 'Chờ tín hiệu',
    userSpeaking: 'Người dùng nói',
    aiAssistant: 'Trợ lý AI',
    musicEngine: 'Phòng thu Âm nhạc Lyria 3',
    musicPlaceholder: 'Một bản nhạc lo-fi hip hop để học tập với tiếng mưa...',
    generateMusic: 'Sáng tác Nhạc',
    composing: 'Đang sáng tác...',
    lyrics: 'Lời bài hát & Siêu dữ liệu',
    translate: 'Dịch',
    translating: 'Đang dịch...',
    translationOutput: 'Kết quả dịch',
    enterTextTranslate: 'Nhập văn bản cần dịch...',
    detectLanguage: 'Phát hiện ngôn ngữ',
    liveModel: 'Mô hình Live',
    chatSettings: 'Cấu hình Trợ lý',
    systemInstruction: 'Hướng dẫn Hệ thống',
    systemPlaceholder: 'Định nghĩa cách AI nên ứng xử...',
    temperature: 'Độ sáng tạo',
    precise: 'Chính xác',
    neutral: 'Trung tính',
    creative: 'Sáng tạo',
    maxTokens: 'Độ dài phản hồi',
    default: 'Mặc định',
    selectAssistant: 'Chọn Trợ lý',
    tools: 'Công cụ & Khả năng',
    googleSearch: 'Tìm kiếm Google',
    deepThinking: 'Tư duy Sâu',
    imageGen: 'Tạo hình ảnh',
    capabilityWarning: 'Không hỗ trợ'
  }
};

const App: React.FC = () => {
  const [activeTab, setActiveTab] = useState<AppTab>(AppTab.CHAT);
  const [language, setLanguage] = useState<AppLanguage>('en'); // State for language
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [images, setImages] = useState<any[]>([]); // removed selectedModel to replace with specific models
  
  // Chat Settings States
  const [showChatSettings, setShowChatSettings] = useState(true);
  const [selectedAssistantId, setSelectedAssistantId] = useState('default');
  const [systemInstruction, setSystemInstruction] = useState(ASSISTANTS[0].instruction);
  const [temperature, setTemperature] = useState(1.0);
  const [maxOutputTokens, setMaxOutputTokens] = useState(8192);
  const [thinkingLevel, setThinkingLevel] = useState<ThinkingLevel>(ThinkingLevel.HIGH);
  
  const [chatModel, setChatModel] = useState<string>('gemini-2.5-pro');
  const [translateModel, setTranslateModel] = useState<string>('gemini-2.5-pro');
  const [ttsModel, setTtsModel] = useState<string>('gemini-2.5-flash');
  const [videoModel, setVideoModel] = useState<string>('veo-2.0-generate-001');

  // Capability States
  const [useSearch, setUseSearch] = useState(true);
  const [useThinking, setUseThinking] = useState(false);
  const [useImageGen, setUseImageGen] = useState(false);

  // Voice Lab Specific States
  const [selectedVoice, setSelectedVoice] = useState<'Kore' | 'Puck' | 'Charon' | 'Fenrir' | 'Zephyr'>('Puck');
  const [speechSpeed, setSpeechSpeed] = useState(1.0);
  const [isTTSLoading, setIsTTSLoading] = useState(false);
  const [docToSpeechText, setDocToSpeechText] = useState('');

  // Translator Specific States
  const [sourceLang, setSourceLang] = useState('Detect Language');
  const [targetLang, setTargetLang] = useState('English');
  const [translationOutput, setTranslationOutput] = useState('');
  const [translationFile, setTranslationFile] = useState<MediaAsset | null>(null);

  // Image Editor specific states
  const [imageModel, setImageModel] = useState<string>('imagen-3.0-generate-002');
  const [useMaps, setUseMaps] = useState(false);
  const [speakingMsgIndex, setSpeakingMsgIndex] = useState<number | null>(null);
  const [isModelMenuOpen, setIsModelMenuOpen] = useState(false);
  
  // Live Transcription states
  const [transcriptions, setTranscriptions] = useState<TranscriptionPart[]>([]);
  const [currentTranscription, setCurrentTranscription] = useState<string>('');
  const [isUserSpeaking, setIsUserSpeaking] = useState(false);
  const [isLive, setIsLive] = useState(false);
  const [liveSensitivity, setLiveSensitivity] = useState(1.0);
  const [micLevel, setMicLevel] = useState(0);
  const [showLiveCaptions, setShowLiveCaptions] = useState(true);
  const [liveModel, setLiveModel] = useState('gemini-3.1-flash-live-preview');

  // Refs
  const audioContextRef = useRef<AudioContext | null>(null); // Live Input
  const outAudioContextRef = useRef<AudioContext | null>(null); // Live Output
  const ttsContextRef = useRef<AudioContext | null>(null); // TTS (Single Instance to avoid limits)
  const liveSessionRef = useRef<any>(null); // Live Session Connection
  const nextStartTimeRef = useRef<number>(0);
  const sourcesRef = useRef<Set<AudioBufferSourceNode>>(new Set());
  const analyzerRef = useRef<AnalyserNode | null>(null);
  const scriptProcessorRef = useRef<ScriptProcessorNode | null>(null);
  const mediaSourceRef = useRef<MediaStreamAudioSourceNode | null>(null);
  const modelMenuRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const secondFileInputRef = useRef<HTMLInputElement>(null);
  const docInputRef = useRef<HTMLInputElement>(null);
  const translateFileInputRef = useRef<HTMLInputElement>(null);
  const transcriptEndRef = useRef<HTMLDivElement>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Media State
  const [selectedMedia, setSelectedMedia] = useState<MediaAsset | null>(null);
  const [secondMedia, setSecondMedia] = useState<MediaAsset | null>(null); 
  const [generatedImageUrl, setGeneratedImageUrl] = useState<string | null>(null);
  const [generatedVideoUrl, setGeneratedVideoUrl] = useState<string | null>(null);
  
  const [imageHistory, setImageHistory] = useState<string[]>([]);
  const [historyIndex, setHistoryIndex] = useState(-1);
  const [aspectRatio, setAspectRatio] = useState<AspectRatio>('Auto');
  const [imageSize, setImageSize] = useState<ImageSize>('1K');
  const [videoPrompt, setVideoPrompt] = useState('');

  // Shortcut for translations
  const t = TRANSLATIONS[language];

  // Initialize TTS Context lazily to adhere to autoplay policies and avoid global scope issues
  const getTTSContext = () => {
    if (!ttsContextRef.current) {
      const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
      if (AudioContextClass) {
        ttsContextRef.current = new AudioContextClass({ sampleRate: 24000 });
      }
    }
    return ttsContextRef.current;
  };

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (modelMenuRef.current && !modelMenuRef.current.contains(event.target as Node)) {
        setIsModelMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => {
        document.removeEventListener('mousedown', handleClickOutside);
        // Cleanup Audio contexts on unmount
        if (audioContextRef.current) audioContextRef.current.close();
        if (outAudioContextRef.current) outAudioContextRef.current.close();
        if (ttsContextRef.current) ttsContextRef.current.close();
    };
  }, []);

  useEffect(() => {
    transcriptEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [transcriptions, currentTranscription]);
  
  useEffect(() => {
    if (activeTab === AppTab.CHAT) {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, activeTab]);

  const handleAssistantChange = (id: string) => {
    const assistant = ASSISTANTS.find(a => a.id === id);
    if (assistant) {
      setSelectedAssistantId(id);
      setSystemInstruction(assistant.instruction);
    }
  };

  const languages = ['Detect Language', 'English', 'Vietnamese', 'Spanish', 'French', 'German', 'Chinese', 'Japanese', 'Korean', 'Russian', 'Italian', 'Portuguese'];

  const handleTranslateFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        const base64String = (reader.result as string).split(',')[1];
        setTranslationFile({ 
          data: base64String, 
          mimeType: file.type, 
          type: file.type.startsWith('image/') ? 'image' : 'document',
          name: file.name
        });
      };
      reader.readAsDataURL(file);
    }
  };

  const performTranslation = async () => {
    if (!input.trim() && !translationFile) return;
    setIsLoading(true);
    setTranslationOutput('');
    
    try {
      const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || '' });
      const parts: any[] = [];
      
      let prompt = `Act as a professional translator. Translate the following content from ${sourceLang === 'Detect Language' ? 'the detected language' : sourceLang} to ${targetLang}. Preserve the original tone and formatting.`;

      if (translationFile) {
        parts.push({ inlineData: { data: translationFile.data, mimeType: translationFile.mimeType } });
        prompt += ` The content to translate is in the attached ${translationFile.type === 'image' ? 'image' : 'document'}. Extract text if necessary and translate it.`;
      }

      if (input.trim()) {
        prompt += `\n\nText to translate:\n${input}`;
      }

      parts.push({ text: prompt });

      const response = await ai.models.generateContent({
        model: translateModel, // Uses the model selected in the translation tab
        contents: { parts }
      });
      
      setTranslationOutput(response.text || 'Translation failed.');
    } catch (error) {
      setTranslationOutput(`Error: ${error}`);
    } finally {
      setIsLoading(false);
    }
  };

  const handleDocUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setIsTTSLoading(true);
      const reader = new FileReader();
      reader.onloadend = async () => {
        const base64String = (reader.result as string).split(',')[1];
        try {
          const ai = new GoogleGenAI({ apiKey: getResolvedApiKey() });
          const response = await ai.models.generateContent({
            model: ttsModel,
            contents: {
              parts: [
                { inlineData: { data: base64String, mimeType: file.type } },
                { text: "Extract the main text content from this document. Only return the text, no comments." }
              ]
            }
          });
          setDocToSpeechText(response.text || '');
        } catch (err) {
          alert("Could not process document.");
        } finally {
          setIsTTSLoading(false);
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const speakText = async (text: string, index: number | 'tts_tab' | 'doc_tab') => {
    if (speakingMsgIndex !== null || !text.trim()) return;
    
    const trackIdx = index === 'tts_tab' ? 888 : index === 'doc_tab' ? 999 : index;
    setSpeakingMsgIndex(trackIdx);
    setIsTTSLoading(true);

    try {
      const ai = new GoogleGenAI({ apiKey: getResolvedApiKey() });
      const response = await ai.models.generateContent({
        model: ttsModel,
        contents: [{ parts: [{ text: text }] }],
        config: {
          responseModalities: [Modality.AUDIO],
          speechConfig: { 
            voiceConfig: { 
              prebuiltVoiceConfig: { voiceName: selectedVoice } 
            } 
          },
        },
      });
      
      const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
      if (base64Audio) {
        // Use the shared TTS Context, ensuring it's initialized
        const ctx = getTTSContext();
        if (!ctx) throw new Error("Audio Context not supported");

        if (ctx.state === 'suspended') {
            await ctx.resume();
        }
        
        const audioData = decode(base64Audio);
        const buffer = await decodeAudioData(audioData, ctx, 24000, 1);
        const source = ctx.createBufferSource();
        source.buffer = buffer;
        source.playbackRate.value = speechSpeed;
        source.connect(ctx.destination);
        source.onended = () => {
          setSpeakingMsgIndex(null);
          setIsTTSLoading(false);
        };
        source.start();
      } else {
        setSpeakingMsgIndex(null);
        setIsTTSLoading(false);
      }
    } catch (e) { 
      console.error("TTS Failed", e); 
      setSpeakingMsgIndex(null);
      setIsTTSLoading(false);
    }
  };

  const voiceOptions = [
    { id: 'Puck', label: 'Cheerful', icon: 'fa-face-laugh-beam', desc: 'Energetic' },
    { id: 'Kore', label: 'Pro', icon: 'fa-user-tie', desc: 'Clear' },
    { id: 'Charon', label: 'Bass', icon: 'fa-microphone-lines', desc: 'Deep' },
    { id: 'Fenrir', label: 'Bold', icon: 'fa-dragon', desc: 'Intense' },
    { id: 'Zephyr', label: 'Soft', icon: 'fa-wind', desc: 'Gentle' },
  ];

  const getResolvedApiKey = () => {
    // If the AI Studio platform injected a specific API key from the user's billing project:
    if (typeof process !== 'undefined' && process.env && process.env.API_KEY) {
      return process.env.API_KEY;
    }
    // Fallback to the environment free default
    return process.env.GEMINI_API_KEY || '';
  };

  const checkApiKey = async () => {
    const aiStudio = (window as any).aistudio;
    if (aiStudio) {
      const hasKey = await aiStudio.hasSelectedApiKey();
      if (!hasKey) await aiStudio.openSelectKey();
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const isVideo = file.type.startsWith('video/');
      const reader = new FileReader();
      reader.onloadend = () => {
        const base64String = reader.result as string;
        const data = base64String.split(',')[1]; 
        setSelectedMedia({ data, mimeType: file.type, type: isVideo ? 'video' : 'image' });
        if (activeTab === AppTab.IMAGE) setAspectRatio('Auto');
        if (isVideo && activeTab !== AppTab.VIDEO) setChatModel('gemini-2.5-pro');
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSecondFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        const base64String = reader.result as string;
        const data = base64String.split(',')[1]; 
        setSecondMedia({ data, mimeType: file.type, type: 'image' });
        if (activeTab === AppTab.IMAGE) setAspectRatio('Auto');
      };
      reader.readAsDataURL(file);
    }
  };

  const handleUseOutputAsInput = async () => {
    if (!generatedImageUrl) return;
    try {
      const response = await fetch(generatedImageUrl);
      const blob = await response.blob();
      const reader = new FileReader();
      reader.onloadend = () => {
        const base64String = reader.result as string;
        const data = base64String.split(',')[1];
        setSelectedMedia({ data, mimeType: blob.type, type: 'image' });
        setAspectRatio('Auto');
      };
      reader.readAsDataURL(blob);
    } catch (e) { console.error(e); }
  };

  const handleChat = async () => {
    if (!input.trim() && !selectedMedia) return;
    const previewUrl = selectedMedia ? `data:${selectedMedia.mimeType};base64,${selectedMedia.data}` : undefined;
    const userMsg: Message = { role: 'user', text: input, image: selectedMedia?.type === 'image' ? previewUrl : undefined };
    setMessages(prev => [...prev, { ...userMsg, image: previewUrl }]); 
    const currentInput = input; const currentMedia = selectedMedia;
    setInput(''); setSelectedMedia(null); setIsLoading(true);
    try {
      const ai = new GoogleGenAI({ apiKey: getResolvedApiKey() });
      let model: any = chatModel;
      if (currentMedia?.type === 'video') model = 'gemini-2.5-pro';
      
      const parts: any[] = [];
      if (currentMedia) parts.push({ inlineData: { mimeType: currentMedia.mimeType, data: currentMedia.data } });
      parts.push({ text: currentInput });
      const tools: any[] = [];
      if (useSearch) tools.push({ googleSearch: {} });
      
      const response = await ai.models.generateContent({
        model, 
        contents: { parts },
        config: { 
          tools: tools.length > 0 ? tools : undefined, 
          thinkingConfig: (useThinking && model.includes('pro')) ? { thinkingLevel } : undefined,
          systemInstruction: systemInstruction || undefined,
          temperature: temperature,
          maxOutputTokens: maxOutputTokens,
        }
      });

      let responseText = '';
      let responseThought = '';
      const responseParts = response.candidates?.[0]?.content?.parts || [];
      for (const part of responseParts) {
        if (part.text) responseText += part.text;
        if (part.thought) responseThought += part.thought;
      }

      const grounding = response.candidates?.[0]?.groundingMetadata?.groundingChunks;
      const urls = grounding?.map((c: any) => {
        if (c.web) return { title: c.web.title, uri: c.web.uri };
        if (c.maps) return { title: c.maps.title, uri: c.maps.uri };
        return null;
      }).filter(Boolean) as {title: string, uri: string}[];
      setMessages(prev => [...prev, { role: 'model', text: responseText || 'No response.', thought: responseThought || undefined, urls }]);
    } catch (error) { setMessages(prev => [...prev, { role: 'model', text: `Error: ${error}` }]); } finally { setIsLoading(false); }
  };

  const addToHistory = (url: string) => {
    const newHistory = imageHistory.slice(0, historyIndex + 1);
    newHistory.push(url);
    if (newHistory.length > 20) newHistory.shift();
    setImageHistory(newHistory);
    setHistoryIndex(newHistory.length - 1);
  };

  const handleUndo = () => {
    if (historyIndex > 0) {
      const newIndex = historyIndex - 1;
      setHistoryIndex(newIndex);
      setGeneratedImageUrl(imageHistory[newIndex]);
      setAspectRatio('Auto');
    }
  };

  const handleRedo = () => {
    if (historyIndex < imageHistory.length - 1) {
      const newIndex = historyIndex + 1;
      setHistoryIndex(newIndex);
      setGeneratedImageUrl(imageHistory[newIndex]);
      setAspectRatio('Auto');
    }
  };

  const handleImageAction = async (mode: 'generate' | 'edit') => {
    setIsLoading(true);
    try {
      await checkApiKey();
      const ai = new GoogleGenAI({ apiKey: getResolvedApiKey() });
      const model = imageModel;
      const parts: any[] = [{ text: input || 'Enhance this image' }];
      if (secondMedia?.type === 'image') parts.unshift({ inlineData: { data: secondMedia.data, mimeType: secondMedia.mimeType } });
      if (selectedMedia?.type === 'image') parts.unshift({ inlineData: { data: selectedMedia.data, mimeType: selectedMedia.mimeType } });
      const config: any = { imageConfig: { imageSize: undefined } };
      if (aspectRatio !== 'Auto') config.imageConfig.aspectRatio = aspectRatio;
      // Search tools are usually restricted for image gen unless supported, so check model
      if (model.includes('preview') && useSearch) config.tools = [{ googleSearch: {} }];
      const response = await ai.models.generateContent({ model, contents: { parts }, config });
      const imgPart = response.candidates?.[0].content.parts.find(p => p.inlineData);
      if (imgPart?.inlineData) {
        const url = `data:image/png;base64,${imgPart.inlineData.data}`;
        setGeneratedImageUrl(url);
        addToHistory(url);
      }
    } catch (err) { alert('Image process failed.'); } finally { setIsLoading(false); }
  };

  const handleVideoAction = async () => {
    setIsLoading(true);
    try {
      await checkApiKey();
      const ai = new GoogleGenAI({ apiKey: getResolvedApiKey() });
      const validRatio = (aspectRatio === '9:16' || aspectRatio === '16:9') ? aspectRatio : '16:9';
      const payload: any = {
        model: videoModel,
        prompt: videoPrompt,
        config: { numberOfVideos: 1, resolution: '720p', aspectRatio: validRatio }
      };
      if (selectedMedia?.type === 'image') payload.image = { imageBytes: selectedMedia.data, mimeType: selectedMedia.mimeType };
      let operation = await ai.models.generateVideos(payload);
      while (!operation.done) {
        await new Promise(r => setTimeout(r, 8000));
        operation = await ai.operations.getVideosOperation({ operation });
      }
      const downloadLink = operation.response?.generatedVideos?.[0]?.video?.uri;
      const videoRes = await fetch(`${downloadLink}&key=${process.env.GEMINI_API_KEY}`);
      setGeneratedVideoUrl(URL.createObjectURL(await videoRes.blob()));
    } catch (err) { alert('Video failed.'); } finally { setIsLoading(false); }
  };

  const cleanupLiveSession = () => {
    setIsLive(false); setTranscriptions([]);
    if (mediaSourceRef.current) {
      try { mediaSourceRef.current.mediaStream.getTracks().forEach(t => t.stop()); } catch (e) {}
      try { mediaSourceRef.current.disconnect(); } catch (e) {}
      mediaSourceRef.current = null;
    }
    if (scriptProcessorRef.current) {
      try { scriptProcessorRef.current.disconnect(); } catch (e) {}
      scriptProcessorRef.current = null;
    }
    if (analyzerRef.current) {
      try { analyzerRef.current.disconnect(); } catch (e) {}
      analyzerRef.current = null;
    }
    if (liveSessionRef.current) {
      try { liveSessionRef.current.close?.(); } catch (e) {}
      liveSessionRef.current = null;
    }
    if (audioContextRef.current) { audioContextRef.current.close().catch(()=>{}); audioContextRef.current = null; }
    if (outAudioContextRef.current) { outAudioContextRef.current.close().catch(()=>{}); outAudioContextRef.current = null; }
    sourcesRef.current.forEach(source => { try { source.disconnect(); source.stop(); } catch(e){} });
    sourcesRef.current.clear();
    setIsUserSpeaking(false);
  };

  const toggleLive = async () => {
    if (isLive) { 
      cleanupLiveSession();
      // Hard stop to guarantee user gesture synchronization next time
      sourcesRef.current.clear();
      return; 
    }
    
    // Safety check: close any hanging contexts before establishing a new one
    try { if (audioContextRef.current) await audioContextRef.current.close(); } catch(e){}
    try { if (outAudioContextRef.current) await outAudioContextRef.current.close(); } catch(e){}
    // CRITICAL: Instantiate AudioContext synchronously before any await
    // to satisfy browser autoplay policies that require a user gesture.
    let inCtx: AudioContext;
    let outCtx: AudioContext;
    try {
      const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
      inCtx = new AudioContextClass({ sampleRate: 16000 });
      outCtx = new AudioContextClass({ sampleRate: 24000 });
    } catch (e: any) {
      alert("Failed to initialize AudioContext: " + e.message);
      return;
    }

    try {
      await checkApiKey();
      const ai = new GoogleGenAI({ apiKey: getResolvedApiKey() });
      let stream;
      try {
        stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      } catch (err: any) {
        throw new Error("Microphone access denied or unavailable: " + err.message);
      }
      
      // Resume contexts if they are suspended (browser policy)
      if (inCtx.state === 'suspended') await inCtx.resume();
      if (outCtx.state === 'suspended') await outCtx.resume();

      audioContextRef.current = inCtx; outAudioContextRef.current = outCtx;
      const analyzer = inCtx.createAnalyser(); analyzer.fftSize = 256; analyzerRef.current = analyzer;
      const dataArray = new Uint8Array(analyzer.frequencyBinCount);
      const updateVolume = () => {
        if (!analyzerRef.current) return;
        analyzer.getByteFrequencyData(dataArray);
        const now = Date.now();
        if ((now as any) - ((updateVolume as any).last || 0) > 100) {
           setMicLevel(dataArray.reduce((a, b) => a + b) / dataArray.length);
           (updateVolume as any).last = now;
        }
        if (audioContextRef.current) requestAnimationFrame(updateVolume);
      };
      let tempInputTranscription = ''; let tempOutputTranscription = '';
      // Construct the Live model literal ensuring it's a valid alias for the newer GenAI SDK
      let targetModel = liveModel;
      if (!targetModel.startsWith('models/')) targetModel = `models/${targetModel}`;

      const sessionPromise = ai.live.connect({
        model: targetModel,
        callbacks: {
          onopen: () => {
            const source = inCtx.createMediaStreamSource(stream);
            mediaSourceRef.current = source;
            source.connect(analyzer);
            const scriptProcessor = inCtx.createScriptProcessor(4096, 1, 1);
            scriptProcessorRef.current = scriptProcessor;
            scriptProcessor.onaudioprocess = (e) => {
              const inputData = e.inputBuffer.getChannelData(0);
              for (let i = 0; i < inputData.length; i++) inputData[i] *= liveSensitivity;
              const pcmData = floatTo16BitPCM(inputData);
              sessionPromise.then(s => {
                if (scriptProcessorRef.current !== scriptProcessor) return; // Prevent sending if session is tearing down
                liveSessionRef.current = s;
                s.sendRealtimeInput({ audio: { data: encode(pcmData), mimeType: 'audio/pcm;rate=16000' } });
              }).catch(err => console.error("Live Input Sync Error:", err));
            };
            source.connect(scriptProcessor); scriptProcessor.connect(inCtx.destination);
            updateVolume();
          },
          onerror: async (err: any) => {
            console.error("Live API Error:", err);
            let errMsg = "Unknown Network Error";
            if (typeof err === 'string') errMsg = err;
            else if (err instanceof Error) errMsg = err.message;
            else if (err && err.message) errMsg = err.message;
            else if (err && err.reason) errMsg = err.reason; 
            else if (err && err.error && err.error.message) errMsg = err.error.message;
            else if (err && err.isTrusted === true) errMsg = "WebSocket connection failed to establish (isTrusted: true). This often indicates an invalid API key, network blockage, or an unsupported model. Please verify your API Key and Network.";
            else errMsg = JSON.stringify(err);

            if (errMsg.toLowerCase().includes('billing') || errMsg.toLowerCase().includes('prepayment') || errMsg.toLowerCase().includes('quota')) {
              alert("Billing/Quota Error: " + errMsg + "\\n\\nPlease select a valid active API key with sufficient credits to use the Live API.");
              try {
                if ((window as any).aistudio && (window as any).aistudio.openSelectKey) {
                  await (window as any).aistudio.openSelectKey();
                }
              } catch (e) {}
            } else {
              alert("Live Session Error: " + errMsg);
            }
            cleanupLiveSession();
          },
          onmessage: async (msg: LiveServerMessage) => {
            if (msg.serverContent?.interrupted) {
               nextStartTimeRef.current = outCtx.currentTime;
               sourcesRef.current.forEach(source => { try { source.stop(); } catch(e){} });
               sourcesRef.current.clear();
            }
            if (msg.serverContent?.inputTranscription) {
              setIsUserSpeaking(true);
              tempInputTranscription += msg.serverContent.inputTranscription.text;
              setCurrentTranscription(tempInputTranscription);
            } else if (msg.serverContent?.outputTranscription) {
              setIsUserSpeaking(false);
              tempOutputTranscription += msg.serverContent.outputTranscription.text;
              setCurrentTranscription(tempOutputTranscription);
            }
            if (msg.serverContent?.turnComplete) {
              if (tempInputTranscription) setTranscriptions(prev => [...prev, { role: 'user', text: tempInputTranscription }]);
              if (tempOutputTranscription) setTranscriptions(prev => [...prev, { role: 'model', text: tempOutputTranscription }]);
              tempInputTranscription = ''; tempOutputTranscription = ''; setCurrentTranscription('');
            }
            const inlineData = msg.serverContent?.modelTurn?.parts?.[0]?.inlineData?.data;
            if (inlineData) {
              nextStartTimeRef.current = Math.max(nextStartTimeRef.current, outCtx.currentTime);
              try {
                const buffer = await decodeAudioData(decode(inlineData), outCtx, 24000, 1);
                const source = outCtx.createBufferSource();
                source.buffer = buffer; source.connect(outCtx.destination);
                source.onended = () => sourcesRef.current.delete(source);
                source.start(nextStartTimeRef.current); nextStartTimeRef.current += buffer.duration;
                sourcesRef.current.add(source);
              } catch (e) { console.error('Audio decode error', e); }
            }
          },
          onclose: (ev: any) => { 
             console.log("Live WS Closed", ev);
             if (ev && typeof ev.code === 'number' && ev.code !== 1000 && ev.code !== 1005 && isLive) {
                 const reason = ev.reason || `Connection closed with code ${ev.code}`;
                 setTimeout(() => alert(`Live Session Disconnected: ${reason}`), 100);
             }
             cleanupLiveSession(); 
          },
        },
        config: { 
          responseModalities: ['AUDIO' as any], // Cast because of recent Modality type changes 
          speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: selectedVoice } } },
          systemInstruction: { parts: [{ text: `You are a helpful, harmless, and honest AI assistant. Keep responses natural and conversational. Be aware you are communicating through voice. ${TANU_IDENTITY}` }] }
        }
      });
      setIsLive(true);
    } catch (err: any) { 
      console.error("Live Web Socket Flow failed. Stack: ", err);
      const errMsg = err?.message || String(err);
      if (errMsg.toLowerCase().includes('billing') || errMsg.toLowerCase().includes('prepayment') || errMsg.toLowerCase().includes('quota') || errMsg.toLowerCase().includes('not found')) {
        alert("Billing/Quota Error: " + errMsg + "\\n\\nPlease select a valid API key from a working billing project to use Live Voice engine.");
        try { if ((window as any).aistudio?.openSelectKey) { (window as any).aistudio.openSelectKey(); } } catch(e){}
      } else {
        alert(`Live Session Failed to Connect: ${errMsg}`);
      }
      cleanupLiveSession(); 
    }
  };

  const chatModelOptions = [
    { id: 'gemini-3.1-pro-preview', name: 'Gemini 3.1 Pro', desc: 'Smarter reasoning', icon: 'fa-brain-circuit', color: 'text-purple-400' },
    { id: 'gemini-flash-latest', name: 'Gemini 3.1 Flash', desc: 'Max speed & efficiency', icon: 'fa-bolt-lightning', color: 'text-blue-400' },
    { id: 'gemini-3.1-flash-lite-preview', name: 'Gemini 3.1 Lite', desc: 'Fast & lightweight', icon: 'fa-feather', color: 'text-teal-400' },
    { id: 'gemini-2.5-pro', name: 'Gemini 2.5 Pro', desc: 'Powerful & reliable', icon: 'fa-brain', color: 'text-indigo-400' },
    { id: 'gemini-2.0-flash', name: 'Gemini 2.0 Flash', desc: 'Stable performance', icon: 'fa-bolt', color: 'text-blue-500' }
  ];

  const liveModelOptions = [
    { id: 'gemini-3.1-flash-live-preview', name: 'Gemini 3.1 Live', desc: 'Direct Multimodal Streaming' },
    { id: 'gemini-2.0-flash-exp', name: 'Gemini 2.0 Live', desc: 'Stable performance' }
  ];

  const aspectRatios = [
    { value: 'Auto', label: 'Auto' },
    { value: '1:1', label: '1:1 Square' },
    { value: '2:3', label: '2:3 Portrait' },
    { value: '3:2', label: '3:2 Landscape' },
    { value: '3:4', label: '3:4 Portrait' },
    { value: '4:3', label: '4:3 Landscape' },
    { value: '9:16', label: '9:16 Story' },
    { value: '16:9', label: '16:9 Cinematic' },
    { value: '21:9', label: '21:9 Ultrawide' },
  ];

  const currentDisplayModel = activeTab === AppTab.CHAT ? chatModel : translateModel;
  const currentModelData = chatModelOptions.find(o => o.id === currentDisplayModel) || chatModelOptions[0];

  // Check model capabilities
  const isThinkingSupported = currentDisplayModel.includes('pro');
  const isSearchSupported = true; 
  const isImageGenSupported = false; 

  return (
    <div className="flex h-screen overflow-hidden bg-[#0a0c10] font-sans">
      <Sidebar activeTab={activeTab} setActiveTab={setActiveTab} language={language} setLanguage={setLanguage} />
      <main className="flex-1 flex flex-col relative overflow-y-auto custom-scrollbar">
        <AnimatePresence mode="wait">
          <motion.div
            key={activeTab}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.2, ease: "easeOut" }}
            className="flex-1 flex flex-col min-h-0"
          >
            {(activeTab === AppTab.CHAT || activeTab === AppTab.TRANSLATE) && (
              <header className="p-4 md:p-6 border-b border-white/5 flex flex-wrap justify-between items-center bg-[#0a0c10]/80 backdrop-blur-xl sticky top-0 z-30 gap-4">
                 <div className="flex items-center gap-3">
                   <div className="w-2 h-2 rounded-full bg-emerald-500 shadow-[0_0_10px_rgba(16,185,129,0.5)] animate-pulse"></div>
                   <h1 className="text-xl font-bold tracking-tight text-white/90 font-display capitalize">{t.interface} - {activeTab}</h1>
                </div>
                 <div className="flex items-center gap-4">
                   {activeTab === AppTab.CHAT && (
                     <button 
                      onClick={() => setShowChatSettings(!showChatSettings)}
                      className={`p-2.5 rounded-xl transition-all ${showChatSettings ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/30' : 'bg-white/5 text-gray-400 hover:text-white hover:bg-white/10'}`}
                     >
                       <i className="fas fa-sliders-simple"></i>
                     </button>
                   )}
                   <div className="relative" ref={modelMenuRef}>
                     <button onClick={() => setIsModelMenuOpen(!isModelMenuOpen)} className="flex items-center px-4 py-2 hover:bg-white/5 rounded-xl transition-all border border-white/5">
                        <span className="text-xs font-bold text-white/90 mr-2">{currentModelData?.name}</span>
                        <i className={`fas fa-chevron-down text-[10px] text-white/20 transition-transform ${isModelMenuOpen ? 'rotate-180' : ''}`}></i>
                     </button>
                     <AnimatePresence>
                       {isModelMenuOpen && (
                         <motion.div 
                           initial={{ opacity: 0, y: 5 }}
                           animate={{ opacity: 1, y: 0 }}
                           exit={{ opacity: 0, y: 5 }}
                           className="absolute top-full right-0 mt-2 w-64 bg-[#1a1d23] border border-white/10 rounded-2xl shadow-2xl overflow-hidden z-50 p-1"
                         >
                            {chatModelOptions.map(opt => (
                              <button key={opt.id} onClick={() => { if (activeTab === AppTab.CHAT) setChatModel(opt.id); else setTranslateModel(opt.id); setIsModelMenuOpen(false); }} className={`w-full text-left p-3 rounded-xl hover:bg-white/5 transition-colors ${currentDisplayModel === opt.id ? 'bg-white/5 border border-white/10' : ''}`}>
                                 <div className="flex items-center gap-2 mb-1">
                                   <i className={`fas ${opt.icon} ${opt.color} text-[10px]`}></i>
                                   <span className="text-xs font-bold text-white leading-none">{opt.name}</span>
                                 </div>
                                 <span className="block text-[9px] text-white/40 font-medium uppercase tracking-wider">{opt.desc}</span>
                              </button>
                            ))}
                         </motion.div>
                       )}
                     </AnimatePresence>
                   </div>
                 </div>
              </header>
            )}

            <div className="flex-1 flex overflow-hidden">
              {activeTab === AppTab.CHAT && (
            <div className="flex flex-1 h-full overflow-hidden">
                <div className="flex-1 flex flex-col relative h-full">
                    <div className="flex-1 overflow-y-auto p-6 md:p-10 custom-scrollbar">
                        <div className="max-w-3xl mx-auto space-y-8 pb-32">
                          {messages.length === 0 ? (
                              <div className="flex flex-col items-center justify-center h-[50vh] text-white/20">
                                  <i className="fas fa-comment-dots text-6xl mb-6"></i>
                                  <p className="font-bold uppercase tracking-widest text-sm">Start a conversation</p>
                              </div>
                          ) : (
                              messages.map((m, i) => (
                              <div key={i} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'} animate-in fade-in`}>
                                  <div className={`max-w-[85%] p-5 rounded-3xl ${m.role === 'user' ? 'bg-indigo-600 text-white' : 'bg-[#1a1d23] border border-white/5 text-gray-200 shadow-2xl'}`}>
                                  {m.image && <img src={m.image} className="w-full max-w-sm rounded-[24px] mb-4 border border-white/10" />}
                                  
                                  {m.thought && (
                                      <div className="mb-4 bg-black/40 rounded-2xl p-4 border border-white/5 overflow-hidden">
                                          <div className="flex items-center gap-2 mb-2">
                                              <div className="w-1.5 h-1.5 rounded-full bg-purple-500 animate-pulse"></div>
                                              <span className="text-[9px] font-black uppercase text-purple-400 tracking-[0.2em]">{language === 'en' ? 'Reasoning' : 'Tiến trình Tư duy'}</span>
                                          </div>
                                          <p className="text-xs text-gray-500 italic leading-relaxed whitespace-pre-wrap selection:bg-purple-500/30">{m.thought}</p>
                                      </div>
                                  )}

                                  <div className="leading-relaxed whitespace-pre-wrap">{m.text}</div>
                                  
                                  {m.urls && m.urls.length > 0 && (
                                      <div className="mt-6 pt-4 border-t border-white/5">
                                          <div className="text-[9px] font-black uppercase text-white/20 tracking-widest mb-3">{language === 'en' ? 'Sources' : 'Nguồn tham khảo'}</div>
                                          <div className="flex flex-wrap gap-2">
                                              {m.urls.map((u, ui) => (
                                                  <a key={ui} href={u.uri} target="_blank" rel="noopener noreferrer" className="px-3 py-1.5 bg-white/5 border border-white/5 rounded-full text-[10px] font-bold text-gray-400 hover:text-white transition flex items-center gap-2">
                                                      <i className="fas fa-link text-[8px] text-indigo-500"></i>
                                                      {u.title}
                                                  </a>
                                              ))}
                                          </div>
                                      </div>
                                  )}

                                  {m.role === 'model' && (
                                      <div className="flex items-center gap-4 mt-6 pt-4 border-t border-white/5">
                                          <button onClick={() => speakText(m.text, i)} className="flex items-center gap-2 text-[10px] font-black uppercase text-gray-500 hover:text-white transition">
                                              <i className="fas fa-volume-high"></i> {t.speak}
                                          </button>
                                          <button onClick={() => navigator.clipboard.writeText(m.text)} className="flex items-center gap-2 text-[10px] font-black uppercase text-gray-500 hover:text-white transition">
                                              <i className="fas fa-copy"></i> Copy
                                          </button>
                                      </div>
                                  )}
                                  </div>
                              </div>
                              ))
                          )}
                          <div ref={messagesEndRef} />
                        </div>
                    </div>
                    <div className="p-6 md:p-10 pt-0 absolute bottom-0 left-0 right-0 bg-gradient-to-t from-[#0a0c10] via-[#0a0c10]/80 to-transparent z-10">
                        <div className="max-w-3xl mx-auto">
                            {/* Pro Chat Toolbar */}
                            <div className="flex items-center gap-2 mb-3 px-2 overflow-x-auto no-scrollbar pb-1">
                                <button 
                                  onClick={() => setUseSearch(!useSearch)}
                                  className={`flex items-center gap-2 px-4 py-2 rounded-full text-xs font-bold transition-all border whitespace-nowrap ${
                                    useSearch 
                                    ? 'bg-blue-500/10 border-blue-500/50 text-blue-400 shadow-[0_0_10px_rgba(59,130,246,0.2)]' 
                                    : 'bg-[#1a1d23]/80 border-white/5 text-gray-500 hover:text-gray-300 hover:bg-white/5 backdrop-blur-xl'
                                  }`}
                                >
                                   <i className="fab fa-google"></i>
                                   <span>{t.googleSearch}</span>
                                </button>

                                <button 
                                  disabled={!isThinkingSupported}
                                  onClick={() => setUseThinking(!useThinking)}
                                  className={`flex items-center gap-2 px-4 py-2 rounded-full text-xs font-bold transition-all border whitespace-nowrap ${
                                    !isThinkingSupported 
                                    ? 'opacity-40 cursor-not-allowed bg-[#1a1d23]/80 border-white/5 text-gray-600'
                                    : useThinking
                                      ? 'bg-purple-500/10 border-purple-500/50 text-purple-400 shadow-[0_0_10px_rgba(168,85,247,0.2)]'
                                      : 'bg-[#1a1d23]/80 border-white/5 text-gray-500 hover:text-gray-300 hover:bg-white/5 backdrop-blur-xl'
                                  }`}
                                >
                                   <i className="fas fa-brain"></i>
                                   <span>{t.deepThinking}</span>
                                </button>

                                <button 
                                  onClick={() => setUseImageGen(!useImageGen)}
                                  className={`flex items-center gap-2 px-4 py-2 rounded-full text-xs font-bold transition-all border whitespace-nowrap ${
                                    useImageGen
                                    ? 'bg-pink-500/10 border-pink-500/50 text-pink-400 shadow-[0_0_10px_rgba(236,72,153,0.2)]'
                                    : 'bg-[#1a1d23]/80 border-white/5 text-gray-500 hover:text-gray-300 hover:bg-white/5 backdrop-blur-xl'
                                  }`}
                                >
                                   <i className="fas fa-image"></i>
                                   <span>{t.imageGen}</span>
                                </button>
                            </div>

                            <div className="bg-[#1a1d23]/80 backdrop-blur-2xl p-4 rounded-[32px] border border-white/10 flex items-end gap-3 shadow-2xl">
                                <button onClick={() => fileInputRef.current?.click()} className="p-4 bg-white/5 rounded-2xl hover:bg-white/10 text-gray-400"><i className="fas fa-paperclip"></i></button>
                                <input ref={fileInputRef} type="file" accept="image/*,video/*" onChange={handleFileUpload} className="hidden" />
                                <textarea 
                                    value={input} 
                                    onChange={e => setInput(e.target.value)} 
                                    placeholder={t.typeMessage} 
                                    className="flex-1 bg-transparent border-none focus:ring-0 text-lg resize-none py-3" 
                                    rows={1} 
                                    onKeyDown={(e) => { 
                                        if (e.key === 'Enter' && !e.shiftKey) { 
                                            e.preventDefault(); 
                                            handleChat(); 
                                        } 
                                    }} 
                                />
                                <button onClick={handleChat} disabled={isLoading} className="p-4 bg-indigo-600 rounded-2xl text-white hover:bg-indigo-500 shadow-xl"><i className="fas fa-arrow-up"></i></button>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Right Settings Panel (Pro & Refined) */}
                {showChatSettings && (
                    <div className="w-80 bg-[#0f1115] border-l border-white/5 p-6 overflow-y-auto hidden md:flex flex-col h-full shadow-2xl">
                        <div className="flex items-center justify-between mb-8">
                            <h3 className="font-bold text-white text-sm tracking-wide">{t.chatSettings}</h3>
                            <button onClick={() => setShowChatSettings(false)} className="text-white/40 hover:text-white transition"><i className="fas fa-times"></i></button>
                        </div>

                        <div className="space-y-8 flex-1">
                            {/* Assistant Selector */}
                            <div>
                                <label className="block text-[10px] font-black text-white/40 uppercase tracking-widest mb-3">{t.selectAssistant}</label>
                                <div className="grid grid-cols-2 gap-2">
                                    {ASSISTANTS.map((a) => (
                                        <button 
                                            key={a.id}
                                            onClick={() => handleAssistantChange(a.id)}
                                            className={`p-3 rounded-xl border flex flex-col items-center gap-2 transition-all active:scale-95 ${selectedAssistantId === a.id ? 'bg-indigo-600/20 border-indigo-500 text-indigo-400 shadow-lg shadow-indigo-500/10' : 'bg-[#1a1d23] border-white/5 text-gray-500 hover:border-white/20 hover:text-gray-300'}`}
                                        >
                                            <i className={`fas ${a.icon} text-lg`}></i>
                                            <span className="text-[10px] font-bold text-center">{a.name}</span>
                                        </button>
                                    ))}
                                </div>
                            </div>

                            {/* System Instructions */}
                            <div>
                                <label className="block text-[10px] font-black text-white/40 uppercase tracking-widest mb-3 flex items-center justify-between">
                                    {t.systemInstruction}
                                    <i className="fas fa-wand-magic-sparkles text-indigo-500/50"></i>
                                </label>
                                <textarea 
                                    value={systemInstruction}
                                    onChange={(e) => setSystemInstruction(e.target.value)}
                                    placeholder={t.systemPlaceholder}
                                    className="w-full bg-[#1a1d23] border border-white/10 rounded-xl p-4 text-xs text-white/90 placeholder:text-white/20 focus:border-indigo-500 outline-none resize-none h-32 leading-relaxed custom-scrollbar transition-all focus:ring-1 ring-indigo-500/20"
                                />
                            </div>

                            {/* Temperature */}
                            <div>
                                <div className="flex justify-between items-center mb-3">
                                    <label className="text-[10px] font-black text-white/40 uppercase tracking-widest">{t.temperature}</label>
                                    <span className="text-[10px] font-mono text-indigo-400 bg-indigo-500/10 px-2 py-0.5 rounded">{temperature}</span>
                                </div>
                                <div className="relative w-full h-1.5 bg-[#1a1d23] rounded-full overflow-hidden">
                                     <div className="absolute top-0 left-0 h-full bg-gradient-to-r from-blue-500 via-indigo-500 to-pink-500" style={{ width: `${(temperature / 2) * 100}%` }}></div>
                                     <input 
                                        type="range" min="0" max="2" step="0.1" 
                                        value={temperature}
                                        onChange={(e) => setTemperature(parseFloat(e.target.value))}
                                        className="absolute top-0 left-0 w-full h-full opacity-0 cursor-pointer"
                                    />
                                </div>
                                <div className="flex justify-between mt-2 text-[9px] text-white/20 font-bold uppercase tracking-wider">
                                    <span>{t.precise}</span>
                                    <span>{t.creative}</span>
                                </div>
                            </div>

                            {/* Thinking Level */}
                            {isThinkingSupported && (
                                <div>
                                    <label className="block text-[10px] font-black text-white/40 uppercase tracking-widest mb-3">{t.deepThinking} Level</label>
                                    <div className="grid grid-cols-3 gap-1 bg-[#1a1d23] p-1 rounded-xl border border-white/10">
                                        {[ThinkingLevel.MINIMAL, ThinkingLevel.LOW, ThinkingLevel.HIGH].map(lvl => (
                                            <button 
                                                key={lvl}
                                                onClick={() => setThinkingLevel(lvl)}
                                                className={`py-2 rounded-lg text-[9px] font-black uppercase tracking-wider transition-all ${thinkingLevel === lvl ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/20' : 'text-gray-500 hover:text-white'}`}
                                            >
                                                {lvl}
                                            </button>
                                        ))}
                                    </div>
                                </div>
                            )}

                            {/* Max Tokens */}
                            <div>
                                <label className="block text-[10px] font-black text-white/40 uppercase tracking-widest mb-3">{t.maxTokens}</label>
                                <div className="relative">
                                    <select 
                                        value={maxOutputTokens}
                                        onChange={(e) => setMaxOutputTokens(parseInt(e.target.value))}
                                        className="w-full bg-[#1a1d23] border border-white/10 rounded-xl px-4 py-3 text-xs font-bold text-white outline-none focus:border-indigo-500 appearance-none cursor-pointer hover:bg-[#1f2229] transition-colors"
                                    >
                                        <option value="2048">2,048 Tokens</option>
                                        <option value="4096">4,096 Tokens</option>
                                        <option value="8192">8,192 Tokens ({t.default})</option>
                                        <option value="16384">16,384 Tokens</option>
                                        <option value="32768">32,768 Tokens</option>
                                        <option value="65536">65,536 Tokens</option>
                                    </select>
                                    <div className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none text-white/30">
                                        <i className="fas fa-chevron-down text-xs"></i>
                                    </div>
                                </div>
                            </div>
                        </div>
                        
                        <div className="mt-8 pt-6 border-t border-white/5 text-center">
                             <p className="text-[10px] text-white/20 font-medium">Gemini Pro 3.0 Configuration</p>
                        </div>
                    </div>
                )}
            </div>
          )}

          {activeTab === AppTab.TRANSLATE && (
            <div className="max-w-6xl mx-auto flex flex-col h-full animate-in fade-in p-6 md:p-10 w-full">
              {/* Language Toolbar */}
              <div className="bg-[#1a1d23] p-4 rounded-3xl border border-white/5 shadow-xl mb-6 flex flex-col md:flex-row items-center gap-4 justify-between">
                <div className="flex items-center gap-4 flex-1 w-full">
                  <select 
                    value={sourceLang} 
                    onChange={(e) => setSourceLang(e.target.value)}
                    className="flex-1 bg-black/20 border border-white/10 text-white rounded-xl px-4 py-3 font-medium outline-none focus:border-indigo-500 cursor-pointer hover:bg-white/5 transition"
                  >
                    <option value="Detect Language">{t.detectLanguage}</option>
                    {languages.filter(l => l !== 'Detect Language').map(lang => <option key={lang} value={lang}>{lang}</option>)}
                  </select>
                  
                  <button onClick={() => {
                    if (sourceLang === 'Detect Language') return;
                    const temp = sourceLang; setSourceLang(targetLang); setTargetLang(temp);
                    const tempText = input; setInput(translationOutput); setTranslationOutput(tempText);
                  }} className="w-10 h-10 rounded-full bg-white/5 hover:bg-indigo-600 hover:text-white text-gray-400 flex items-center justify-center transition">
                    <i className="fas fa-arrow-right-arrow-left"></i>
                  </button>
                  
                  <select 
                    value={targetLang} 
                    onChange={(e) => setTargetLang(e.target.value)}
                    className="flex-1 bg-black/20 border border-white/10 text-white rounded-xl px-4 py-3 font-medium outline-none focus:border-indigo-500 cursor-pointer hover:bg-white/5 transition"
                  >
                    {languages.filter(l => l !== 'Detect Language').map(lang => <option key={lang} value={lang}>{lang}</option>)}
                  </select>
                </div>
              </div>

              {/* Translation Area */}
              <div className="flex-1 grid grid-cols-1 md:grid-cols-2 gap-6 min-h-0">
                {/* Input Column */}
                <div className="flex flex-col gap-4">
                  <div className="flex-1 bg-[#1a1d23] rounded-[32px] border border-white/5 p-6 flex flex-col relative group focus-within:border-indigo-500/50 transition">
                    <textarea 
                      value={input}
                      onChange={(e) => setInput(e.target.value)}
                      placeholder={t.enterTextTranslate}
                      className="flex-1 bg-transparent border-none outline-none text-lg text-white/90 resize-none placeholder:text-white/20 custom-scrollbar"
                    />
                    
                    {translationFile && (
                      <div className="mt-4 p-3 bg-indigo-600/10 border border-indigo-500/20 rounded-xl flex items-center justify-between">
                         <div className="flex items-center gap-3">
                           <i className={`fas ${translationFile.type === 'image' ? 'fa-image' : 'fa-file-lines'} text-indigo-400`}></i>
                           <span className="text-sm font-medium text-indigo-200 truncate max-w-[200px]">{translationFile.name}</span>
                         </div>
                         <button onClick={() => setTranslationFile(null)} className="text-white/40 hover:text-white transition"><i className="fas fa-times"></i></button>
                      </div>
                    )}

                    <div className="mt-4 pt-4 border-t border-white/5 flex items-center justify-between">
                      <div className="flex gap-2">
                        <button onClick={() => translateFileInputRef.current?.click()} className="w-10 h-10 rounded-xl bg-white/5 hover:bg-white/10 text-gray-400 hover:text-white transition flex items-center justify-center" title="Upload Document/Image">
                          <i className="fas fa-paperclip"></i>
                        </button>
                        <input ref={translateFileInputRef} type="file" accept="image/*,.pdf,.txt,.doc,.docx" onChange={handleTranslateFile} className="hidden" />
                      </div>
                      <button 
                        onClick={performTranslation}
                        disabled={isLoading || (!input && !translationFile)}
                        className={`px-8 py-3 rounded-xl font-bold uppercase text-xs tracking-wider transition shadow-lg ${isLoading ? 'bg-gray-700 text-gray-400' : 'bg-indigo-600 hover:bg-indigo-500 text-white shadow-indigo-600/20'}`}
                      >
                        {isLoading ? <i className="fas fa-circle-notch animate-spin"></i> : t.translate}
                      </button>
                    </div>
                  </div>
                </div>

                {/* Output Column */}
                <div className="flex flex-col gap-4 h-full">
                   <div className="flex-1 bg-[#0f1115] rounded-[32px] border border-white/10 p-6 flex flex-col relative">
                      {isLoading ? (
                        <div className="flex-1 flex flex-col items-center justify-center text-white/30 gap-4">
                           <i className="fas fa-language text-4xl animate-pulse"></i>
                           <p className="text-sm font-bold uppercase tracking-widest">{t.translating}</p>
                        </div>
                      ) : translationOutput ? (
                        <>
                          <div className="flex-1 overflow-y-auto custom-scrollbar">
                             <p className="text-lg text-white/90 leading-relaxed whitespace-pre-wrap">{translationOutput}</p>
                          </div>
                          <div className="mt-4 pt-4 border-t border-white/5 flex justify-end gap-2">
                             <button onClick={() => navigator.clipboard.writeText(translationOutput)} className="w-10 h-10 rounded-xl bg-white/5 hover:bg-white/10 text-gray-400 hover:text-white transition flex items-center justify-center">
                               <i className="fas fa-copy"></i>
                             </button>
                             <button onClick={() => speakText(translationOutput, 'tts_tab')} className="w-10 h-10 rounded-xl bg-white/5 hover:bg-white/10 text-gray-400 hover:text-white transition flex items-center justify-center">
                               <i className="fas fa-volume-high"></i>
                             </button>
                          </div>
                        </>
                      ) : (
                        <div className="flex-1 flex flex-col items-center justify-center text-white/10">
                           <i className="fas fa-globe text-6xl mb-4"></i>
                           <p className="font-bold uppercase tracking-widest text-sm">{t.translationOutput}</p>
                        </div>
                      )}
                   </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === AppTab.TTS && (
            <div className="max-w-5xl mx-auto py-10 animate-in fade-in p-6 md:p-10 w-full overflow-y-auto">
              <div className="grid grid-cols-12 gap-8">
                {/* TTS Settings Panel */}
                <div className="col-span-12 lg:col-span-4 space-y-6">
                  <div className="bg-[#1a1d23] p-8 rounded-[40px] border border-white/5 shadow-2xl">
                    <div className="flex items-center gap-3 mb-6">
                      <div className="w-10 h-10 rounded-xl bg-indigo-500/20 flex items-center justify-center text-indigo-400">
                        <i className="fas fa-id-card-clip"></i>
                      </div>
                      <h3 className="font-black uppercase tracking-widest text-xs">{t.voiceIdentity}</h3>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      {voiceOptions.map(v => (
                        <button 
                          key={v.id} 
                          onClick={() => setSelectedVoice(v.id as any)}
                          className={`flex flex-col items-center gap-2 p-4 rounded-2xl border transition-all active:scale-95 ${selectedVoice === v.id ? 'bg-indigo-600 border-indigo-400 text-white shadow-lg shadow-indigo-600/20' : 'bg-black/20 border-white/5 text-gray-500 hover:bg-white/5'}`}
                        >
                          <i className={`fas ${v.icon} text-xl`}></i>
                          <span className="text-[10px] font-black uppercase tracking-wider">{v.id}</span>
                          <span className="text-[8px] font-medium opacity-50 uppercase">{v.desc}</span>
                        </button>
                      ))}
                    </div>

                    <div className="mt-10">
                      <div className="flex justify-between items-center mb-4">
                        <div className="flex items-center gap-2">
                          <i className="fas fa-gauge-high text-indigo-400 text-[10px]"></i>
                          <label className="text-[10px] font-bold text-white/40 uppercase tracking-widest">{t.speechSpeed}</label>
                        </div>
                        <span className="text-[10px] font-mono text-indigo-400 bg-indigo-400/10 px-2 py-0.5 rounded border border-indigo-500/20">{speechSpeed.toFixed(1)}x</span>
                      </div>
                      <input 
                        type="range" min="0.5" max="2.0" step="0.1" value={speechSpeed}
                        onChange={(e) => setSpeechSpeed(parseFloat(e.target.value))}
                        className="w-full accent-indigo-500 bg-black/40 rounded-lg h-1.5 appearance-none cursor-pointer"
                      />
                      <div className="flex justify-between mt-2 px-1">
                        <span className="text-[8px] font-bold text-white/20">{t.slow}</span>
                        <span className="text-[8px] font-bold text-white/20">{t.fast}</span>
                      </div>
                    </div>
                    
                    <div className="mt-8 pt-6 border-t border-white/5">
                      <label className="text-[10px] font-bold text-white/40 uppercase tracking-widest mb-3 block">TTS Model</label>
                      <select value={ttsModel} onChange={(e) => setTtsModel(e.target.value)} className="w-full bg-black/40 border border-white/5 rounded-xl px-4 py-3 text-xs font-bold text-white outline-none focus:border-indigo-500 cursor-pointer hover:bg-white/5 transition">
                        <option value="gemini-3.1-flash-tts-preview">Gemini 3.1 Flash TTS</option>
                        <option value="gemini-2.5-flash">Gemini 2.5 Flash</option>
                        <option value="gemini-2.0-flash">Gemini 2.0 Flash</option>
                      </select>
                    </div>
                  </div>

                  <div className="bg-indigo-600/10 p-8 rounded-[40px] border border-indigo-500/20 group hover:border-indigo-500/40 transition-all">
                    <div className="flex items-center gap-3 mb-4">
                      <div className="w-8 h-8 rounded-lg bg-indigo-500 flex items-center justify-center text-white shadow-lg">
                        <i className="fas fa-file-audio text-xs"></i>
                      </div>
                      <h4 className="text-[10px] font-black uppercase tracking-widest text-indigo-300">{t.docFeed}</h4>
                    </div>
                    <p className="text-xs text-indigo-200/50 mb-6 leading-relaxed">{t.docFeedDesc}</p>
                    <input ref={docInputRef} type="file" className="hidden" onChange={handleDocUpload} accept=".pdf,.txt,.doc,.docx" />
                    <button 
                      onClick={() => docInputRef.current?.click()}
                      disabled={isTTSLoading}
                      className="w-full py-4 bg-indigo-600 hover:bg-indigo-500 text-white rounded-2xl font-black text-[10px] uppercase tracking-widest transition shadow-lg shadow-indigo-600/20 active:scale-95 disabled:opacity-50"
                    >
                      {isTTSLoading && docToSpeechText === '' ? (
                        <div className="flex items-center justify-center gap-2">
                           <i className="fas fa-circle-notch animate-spin"></i>
                           <span>{t.processing}</span>
                        </div>
                      ) : (
                        <div className="flex items-center justify-center gap-2">
                           <i className="fas fa-cloud-arrow-up"></i>
                           <span>{t.uploadDoc}</span>
                        </div>
                      )}
                    </button>
                  </div>
                </div>

                {/* Synthesis Area */}
                <div className="col-span-12 lg:col-span-8 flex flex-col gap-6">
                  <div className="bg-[#1a1d23] p-10 rounded-[50px] border border-white/10 shadow-2xl flex-1 flex flex-col relative overflow-hidden">
                    <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500 opacity-50"></div>
                    <div className="flex items-center justify-between mb-8">
                       <h2 className="text-3xl font-black tracking-tight flex items-center gap-4">
                        <div className="w-12 h-12 rounded-2xl bg-indigo-600 flex items-center justify-center shadow-lg shadow-indigo-600/20">
                          <i className="fas fa-waveform-lines text-white"></i>
                        </div>
                        {t.voiceIdentity}
                      </h2>
                      <div className="flex gap-2">
                        <div className="px-3 py-1 bg-white/5 rounded-full border border-white/10 text-[8px] font-black text-white/40 uppercase tracking-widest">Neural 2.5 TTS</div>
                      </div>
                    </div>
                    
                    <textarea 
                      value={input} 
                      onChange={e => setInput(e.target.value)} 
                      className="w-full flex-1 bg-black/40 border border-white/5 rounded-[32px] p-8 text-xl text-white placeholder:text-white/10 focus:ring-2 ring-indigo-500/30 transition resize-none mb-8 custom-scrollbar" 
                      placeholder={t.typeMessage}
                    />

                    {docToSpeechText && (
                      <div className="mb-8 p-8 bg-indigo-500/5 border border-indigo-500/20 rounded-[32px] animate-in slide-in-from-bottom-4">
                        <div className="flex items-center justify-between mb-4">
                          <div className="flex items-center gap-2">
                            <i className="fas fa-file-lines text-indigo-400"></i>
                            <span className="text-[10px] font-black uppercase text-white/50 tracking-widest">{t.extractedContent}</span>
                          </div>
                          <button onClick={() => setDocToSpeechText('')} className="w-6 h-6 rounded-lg bg-red-500/10 text-red-400 hover:bg-red-500 hover:text-white transition flex items-center justify-center text-[10px]"><i className="fas fa-times"></i></button>
                        </div>
                        <div className="max-h-40 overflow-y-auto text-sm text-gray-300 leading-relaxed custom-scrollbar bg-black/20 p-4 rounded-2xl border border-white/5 mb-6">
                          {docToSpeechText}
                        </div>
                        <button 
                          onClick={() => speakText(docToSpeechText, 'doc_tab')}
                          disabled={isTTSLoading}
                          className="w-full py-4 bg-emerald-600 hover:bg-emerald-500 text-white rounded-2xl text-[10px] font-black uppercase tracking-widest transition shadow-lg shadow-emerald-600/20 active:scale-95 flex items-center justify-center gap-2"
                        >
                          {speakingMsgIndex === 999 ? (
                            <>
                              <i className="fas fa-waveform-lines animate-pulse"></i>
                              <span>{t.reading}</span>
                            </>
                          ) : (
                            <>
                              <i className="fas fa-play"></i>
                              <span>{t.readText}</span>
                            </>
                          )}
                        </button>
                      </div>
                    )}

                    <div className="flex gap-4">
                      <button 
                        onClick={() => setInput('')}
                        className="p-6 bg-white/5 hover:bg-white/10 text-white/40 hover:text-white rounded-3xl transition active:scale-95"
                        title="Clear Input"
                      >
                        <i className="fas fa-trash-can"></i>
                      </button>
                      <button 
                        onClick={() => speakText(input, 'tts_tab')}
                        disabled={isTTSLoading || !input.trim()}
                        className={`flex-1 py-6 rounded-3xl font-black text-lg uppercase tracking-widest transition shadow-2xl active:scale-95 ${isTTSLoading ? 'bg-black/50 text-white/20' : 'bg-indigo-600 hover:bg-indigo-500 text-white shadow-indigo-600/20'}`}
                      >
                        {isTTSLoading ? (
                          <div className="flex items-center justify-center gap-3">
                            <i className="fas fa-brain animate-pulse"></i>
                            <span>{t.processingAudio}</span>
                          </div>
                        ) : (
                          <div className="flex items-center justify-center gap-3">
                            <i className="fas fa-microphone-lines"></i>
                            <span>{t.generateVoice}</span>
                          </div>
                        )}
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

           {activeTab === AppTab.IMAGE && (
            <div className="h-full grid grid-cols-12 gap-6 p-4 md:p-10 w-full overflow-y-auto">
              <div className="col-span-12 lg:col-span-4 flex flex-col gap-6 bg-[#13151a] p-6 rounded-3xl border border-white/5 overflow-y-auto">
                <div className="flex items-center gap-2 mb-2">
                   <i className="fas fa-sliders text-indigo-500"></i>
                   <h3 className="text-xs font-black text-white/60 uppercase tracking-widest">{t.editorTools}</h3>
                </div>
                <div className="flex-1 min-h-[100px] flex flex-col mb-2">
                   <label className="text-xs font-bold text-white/40 uppercase tracking-wider mb-3">{t.promptInstruction}</label>
                   <textarea value={input} onChange={e => setInput(e.target.value)} className="w-full flex-1 bg-black/40 border border-white/5 rounded-2xl p-4 text-sm text-white placeholder:text-white/20 focus:ring-1 ring-indigo-500/50 transition resize-none leading-relaxed" placeholder={t.promptPlaceholder} />
                </div>
                <div className="grid grid-cols-2 gap-3 mb-2">
                    <input ref={fileInputRef} type="file" accept="image/*" onChange={handleFileUpload} className="hidden" />
                    <input ref={secondFileInputRef} type="file" accept="image/*" onChange={handleSecondFileUpload} className="hidden" />
                    <div className="col-span-1">
                        {!selectedMedia ? (
                            <button onClick={() => fileInputRef.current?.click()} className="w-full h-32 rounded-xl border-2 border-dashed border-white/10 hover:border-indigo-500/50 hover:bg-white/5 transition flex flex-col items-center justify-center gap-2 group cursor-pointer">
                                <i className="fas fa-image text-white/30 group-hover:text-indigo-400 text-xl"></i>
                                <span className="text-[10px] font-bold text-white/60 uppercase tracking-wide">{t.mainRef}</span>
                            </button>
                        ) : (
                            <div className="relative h-32 rounded-xl overflow-hidden border border-white/10 group">
                                <img src={`data:${selectedMedia.mimeType};base64,${selectedMedia.data}`} className="w-full h-full object-cover" />
                                <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition flex items-center justify-center gap-2 backdrop-blur-sm">
                                    <button onClick={() => fileInputRef.current?.click()} className="p-2 bg-indigo-600 rounded-lg text-white hover:bg-indigo-500"><i className="fas fa-sync text-xs"></i></button>
                                    <button onClick={() => setSelectedMedia(null)} className="p-2 bg-red-500 rounded-lg text-white hover:bg-red-400"><i className="fas fa-trash text-xs"></i></button>
                                </div>
                            </div>
                        )}
                    </div>
                    <div className="col-span-1">
                        {!secondMedia ? (
                            <button onClick={() => secondFileInputRef.current?.click()} className="w-full h-32 rounded-xl border-2 border-dashed border-white/10 hover:border-purple-500/50 hover:bg-white/5 transition flex flex-col items-center justify-center gap-2 group cursor-pointer">
                                <i className="fas fa-layer-group text-white/30 group-hover:text-purple-400 text-xl"></i>
                                <span className="text-[10px] font-bold text-white/60 uppercase tracking-wide">{t.secRef}</span>
                            </button>
                        ) : (
                            <div className="relative h-32 rounded-xl overflow-hidden border border-white/10 group">
                                <img src={`data:${secondMedia.mimeType};base64,${secondMedia.data}`} className="w-full h-full object-cover" />
                                <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition flex items-center justify-center gap-2 backdrop-blur-sm">
                                    <button onClick={() => secondFileInputRef.current?.click()} className="p-2 bg-purple-600 rounded-lg text-white hover:bg-purple-500"><i className="fas fa-sync text-xs"></i></button>
                                    <button onClick={() => setSecondMedia(null)} className="p-2 bg-red-500 rounded-lg text-white hover:bg-red-400"><i className="fas fa-trash text-xs"></i></button>
                                </div>
                            </div>
                        )}
                    </div>
                </div>
                <div>
                   <label className="text-xs font-bold text-white/40 uppercase tracking-wider mb-3 block">{t.modelSettings}</label>
                   <div className="space-y-3">
                      <div className="grid grid-cols-2 gap-2 bg-black/40 p-1 rounded-xl border border-white/10">
                         <button onClick={() => setImageModel('imagen-3.0-fast-generate-001')} className={`py-2 rounded-lg text-[10px] font-bold uppercase tracking-wide transition-all ${imageModel === 'imagen-3.0-fast-generate-001' ? 'bg-indigo-600 text-white shadow-lg' : 'text-gray-500 hover:text-white'}`}><i className="fas fa-bolt mr-1"></i> Imagen Fast</button>
                         <button onClick={() => setImageModel('imagen-3.0-generate-002')} className={`py-2 rounded-lg text-[10px] font-bold uppercase tracking-wide transition-all ${imageModel === 'imagen-3.0-generate-002' ? 'bg-purple-600 text-white shadow-lg' : 'text-gray-500 hover:text-white'}`}><i className="fas fa-star mr-1"></i> Imagen 3.0 Pro</button>
                      </div>
                      <div className="flex flex-wrap gap-2">
                          <select value={aspectRatio} onChange={(e) => setAspectRatio(e.target.value as AspectRatio)} className="flex-1 bg-black/40 border border-white/10 rounded-xl px-3 py-2 text-xs font-bold text-white outline-none focus:border-indigo-500 min-w-[100px]">
                             {aspectRatios.map(ar => <option key={ar.value} value={ar.value}>{ar.label}</option>)}
                          </select>
                          {imageModel === 'imagen-3.0-generate-002' && (
                            <select value={imageSize} onChange={(e) => setImageSize(e.target.value as ImageSize)} className="flex-1 bg-black/40 border border-white/10 rounded-xl px-3 py-2 text-xs font-bold text-white outline-none focus:border-purple-500 min-w-[100px]">
                               <option value="1K">1K Res</option>
                               <option value="2K">2K Res</option>
                               <option value="4K">4K Pro</option>
                            </select>
                          )}
                       </div>
                   </div>
                </div>
                <div className="grid grid-cols-2 gap-3 mt-auto">
                    <button onClick={() => handleImageAction('generate')} disabled={isLoading} className={`py-4 rounded-xl font-black text-xs uppercase tracking-widest transition shadow-lg flex flex-col items-center justify-center gap-1 ${isLoading ? 'bg-gray-700 text-gray-400' : 'bg-indigo-600 hover:bg-indigo-500 text-white shadow-indigo-600/20'}`}><i className="fas fa-wand-magic-sparkles"></i> {t.generate}</button>
                    <button onClick={() => handleImageAction('edit')} disabled={isLoading || (!selectedMedia && !secondMedia)} className={`border border-white/10 bg-white/5 py-4 rounded-xl font-black text-xs uppercase tracking-widest transition flex flex-col items-center justify-center gap-1 ${(!selectedMedia && !secondMedia) ? 'opacity-30 cursor-not-allowed' : 'hover:bg-white/10'}`}><i className="fas fa-sliders"></i> {t.editRef}</button>
                </div>
              </div>
              <div className="col-span-12 lg:col-span-8 bg-[#0f1115] rounded-3xl border border-white/5 relative overflow-hidden flex flex-col">
                 <div className="absolute inset-0 opacity-10" style={{backgroundImage: 'radial-gradient(circle, #333 1px, transparent 1px)', backgroundSize: '20px 20px'}}></div>
                 <div className="absolute top-6 left-6 right-6 z-20 flex justify-between items-center">
                     <div className="flex gap-2">
                        <button onClick={handleUndo} disabled={historyIndex <= 0} className="w-10 h-10 rounded-xl bg-black/60 backdrop-blur border border-white/10 flex items-center justify-center text-white/70 hover:bg-white/10 hover:text-white disabled:opacity-30 disabled:cursor-not-allowed transition"><i className="fas fa-rotate-left"></i></button>
                        <button onClick={handleRedo} disabled={historyIndex >= imageHistory.length - 1} className="w-10 h-10 rounded-xl bg-black/60 backdrop-blur border border-white/10 flex items-center justify-center text-white/70 hover:bg-white/10 hover:text-white disabled:opacity-30 disabled:cursor-not-allowed transition"><i className="fas fa-rotate-right"></i></button>
                     </div>
                     <div className="flex items-center gap-2 px-4 py-2 bg-black/60 backdrop-blur border border-white/10 rounded-xl">
                        <i className="fas fa-history text-white/30 text-xs"></i>
                        <span className="text-[10px] font-black uppercase text-white/50 tracking-widest">{t.version} {historyIndex + 1}</span>
                     </div>
                 </div>
                 <div className="relative z-10 flex-1 flex flex-col items-center justify-center p-8">
                    {generatedImageUrl ? (
                      <div className="relative group max-w-full max-h-[70vh]">
                         <img src={generatedImageUrl} className="max-w-full max-h-[70vh] rounded-lg shadow-2xl border border-white/10 cursor-pointer object-contain" onClick={handleUseOutputAsInput} />
                         <div className="absolute top-4 right-4 flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                            <button onClick={handleUseOutputAsInput} className="bg-black/80 backdrop-blur text-white p-3 rounded-xl hover:bg-indigo-600 transition"><i className="fas fa-arrow-left"></i></button>
                            <button onClick={() => {const a=document.createElement('a'); a.href=generatedImageUrl!; a.download=`gemini-img-${Date.now()}.png`; a.click();}} className="bg-black/80 backdrop-blur text-white p-3 rounded-xl hover:bg-emerald-600 transition"><i className="fas fa-download"></i></button>
                         </div>
                      </div>
                    ) : (selectedMedia || secondMedia) ? (
                      <div className="flex flex-col items-center justify-center opacity-40 gap-4">
                         <div className="flex gap-4">
                            {selectedMedia && <img src={`data:${selectedMedia.mimeType};base64,${selectedMedia.data}`} className="max-w-[200px] max-h-[30vh] rounded-lg border border-white/20 grayscale" />}
                            {secondMedia && <img src={`data:${secondMedia.mimeType};base64,${secondMedia.data}`} className="max-w-[200px] max-h-[30vh] rounded-lg border border-white/20 grayscale" />}
                         </div>
                         <p className="text-xs font-bold uppercase tracking-widest">{t.referencesLoaded}</p>
                      </div>
                    ) : (
                      <div className="text-center opacity-20">
                         <i className="fas fa-layer-group text-8xl mb-6"></i>
                         <h2 className="text-3xl font-black uppercase tracking-tight">{t.studioCanvas}</h2>
                      </div>
                    )}
                 </div>
              </div>
            </div>
          )}

          {activeTab === AppTab.VIDEO && (
            <div className="max-w-4xl mx-auto space-y-10 py-10 p-6 md:p-10 w-full overflow-y-auto">
               <div className="bg-gradient-to-br from-[#1a1d23] to-[#13151a] p-10 rounded-[50px] border border-white/10 shadow-2xl text-center">
                 <h2 className="text-3xl font-black mb-6 tracking-tight">{t.cinemaEngine}</h2>
                 <div className="flex justify-center mb-6">
                    <select value={videoModel} onChange={(e) => setVideoModel(e.target.value)} className="bg-black/50 border border-white/10 rounded-xl px-4 py-2 text-sm font-bold text-white outline-none focus:border-pink-500 cursor-pointer">
                      <option value="veo-3.1-lite-generate-preview">Veo 3.1 Lite (Fast)</option>
                      <option value="veo-2.0-generate-001">Veo 2.0 (High Quality)</option>
                    </select>
                 </div>
                 <textarea value={videoPrompt} onChange={e => setVideoPrompt(e.target.value)} className="w-full bg-black/50 border border-white/5 rounded-3xl p-8 text-xl text-white outline-none focus:ring-2 ring-pink-500/30 transition min-h-[160px] mb-8" placeholder={t.videoPlaceholder} />
                 <div className="flex justify-center gap-4 mb-8">
                    {['16:9', '9:16'].map((r) => (
                      <button key={r} onClick={() => setAspectRatio(r as AspectRatio)} className={`px-8 py-4 rounded-2xl font-bold border-2 transition ${aspectRatio === r ? 'border-pink-500 bg-pink-500/20 text-pink-400' : 'border-white/5 bg-black/40 text-gray-500'}`}>{r}</button>
                    ))}
                 </div>
                 <button onClick={handleVideoAction} disabled={isLoading || !videoPrompt} className="bg-pink-600 px-16 py-6 rounded-3xl font-black text-lg uppercase tracking-widest hover:bg-pink-500 transition shadow-2xl shadow-pink-600/20">{isLoading ? t.cinemating : t.animateUniverse}</button>
               </div>
               {generatedVideoUrl && <video src={generatedVideoUrl} controls autoPlay loop className="w-full rounded-[40px] shadow-2xl border border-white/10" />}
            </div>
          )}

          {activeTab === AppTab.MUSIC && <MusicTab t={t} />}

          {activeTab === AppTab.LIVE && (
            <div className="max-w-5xl mx-auto flex flex-col h-[85vh] gap-6 p-6 md:p-10 w-full">
              {isLive && showLiveCaptions && currentTranscription && (
                <div className="fixed bottom-32 left-1/2 -translate-x-1/2 z-50 w-full max-w-2xl px-6 animate-in slide-in-from-bottom-4">
                  <div className="bg-black/80 backdrop-blur-xl border border-white/10 p-6 rounded-3xl shadow-2xl text-center">
                    <div className="flex items-center justify-center gap-2 mb-2">
                       <span className={`w-2 h-2 rounded-full ${isUserSpeaking ? 'bg-indigo-400' : 'bg-emerald-400'} animate-pulse`}></span>
                       <span className="text-[10px] font-black uppercase tracking-[0.2em] text-white/40">{isUserSpeaking ? t.userSpeaking : t.aiAssistant}</span>
                    </div>
                    <p className="text-xl font-medium text-white leading-relaxed italic">"{currentTranscription}"</p>
                  </div>
                </div>
              )}
              <div className="grid grid-cols-12 gap-6 flex-1 h-full">
                <div className="col-span-12 lg:col-span-4 bg-[#1a1d23] rounded-[40px] border border-white/5 p-8 flex flex-col gap-8 shadow-xl">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-emerald-500/20 flex items-center justify-center text-emerald-400">
                      <i className="fas fa-sliders"></i>
                    </div>
                    <h3 className="text-xs font-black uppercase tracking-widest">{t.liveEngine}</h3>
                  </div>
                  <div>
                    <div className="flex justify-between items-center mb-3">
                      <label className="text-[10px] font-bold text-white/40 uppercase tracking-widest">{t.inputLevel}</label>
                      <span className="text-[10px] font-mono text-emerald-500">{Math.round(micLevel)}%</span>
                    </div>
                    <div className="h-4 bg-black/40 rounded-full border border-white/5 overflow-hidden flex gap-0.5 p-0.5">
                      {Array.from({ length: 20 }).map((_, i) => (
                        <div key={i} className={`flex-1 rounded-full transition-all duration-75 ${micLevel > (i * 5) ? (i > 15 ? 'bg-red-500' : i > 10 ? 'bg-yellow-500' : 'bg-emerald-500') : 'bg-white/5'}`} />
                      ))}
                    </div>
                  </div>
                  <div className="space-y-6">
                    <div>
                       <label className="text-[10px] font-bold text-white/40 uppercase tracking-widest mb-2 block">{t.liveModel}</label>
                       <select value={liveModel} onChange={(e) => setLiveModel(e.target.value)} className="w-full bg-black/40 border border-white/5 rounded-xl px-4 py-3 text-xs font-bold text-white outline-none focus:border-indigo-500">
                          {liveModelOptions.map(m => (
                             <option key={m.id} value={m.id}>{m.name}</option>
                          ))}
                       </select>
                    </div>
                    <div>
                      <div className="flex justify-between items-center mb-4">
                        <label className="text-[10px] font-bold text-white/40 uppercase tracking-widest">{t.micSensitivity}</label>
                        <span className="text-[10px] font-mono text-indigo-400">x{liveSensitivity.toFixed(1)}</span>
                      </div>
                      <input type="range" min="0.5" max="3.0" step="0.1" value={liveSensitivity} onChange={(e) => setLiveSensitivity(parseFloat(e.target.value))} className="w-full accent-indigo-600 bg-black/40 rounded-lg h-1.5 appearance-none cursor-pointer" />
                    </div>
                    <div className="flex items-center justify-between p-4 bg-white/5 rounded-2xl border border-white/5">
                      <div className="flex items-center gap-3">
                        <i className={`fas fa-closed-captioning ${showLiveCaptions ? 'text-indigo-400' : 'text-white/20'}`}></i>
                        <span className="text-[10px] font-black uppercase tracking-widest">{t.liveCaptions}</span>
                      </div>
                      <button onClick={() => setShowLiveCaptions(!showLiveCaptions)} className={`w-12 h-6 rounded-full p-1 transition-colors ${showLiveCaptions ? 'bg-indigo-600' : 'bg-white/10'}`}>
                        <div className={`w-4 h-4 rounded-full bg-white transition-transform ${showLiveCaptions ? 'translate-x-6' : 'translate-x-0'}`} />
                      </button>
                    </div>
                  </div>
                  <div>
                    <label className="text-[10px] font-bold text-white/40 uppercase tracking-widest mb-4 block">{t.assistantVoice}</label>
                    <div className="grid grid-cols-2 gap-2">
                      {voiceOptions.map(v => (
                        <button key={v.id} onClick={() => setSelectedVoice(v.id as any)} className={`px-3 py-2.5 rounded-xl border text-[10px] font-bold transition-all flex items-center gap-2 ${selectedVoice === v.id ? 'bg-indigo-600/20 border-indigo-500/50 text-indigo-400' : 'bg-black/40 border-white/5 text-gray-500 hover:text-white'}`}>
                          <i className={`fas ${v.icon}`}></i> {v.id}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="mt-auto pt-6 border-t border-white/5">
                    <button onClick={toggleLive} className={`w-full py-5 rounded-2xl text-xs font-black uppercase tracking-[0.2em] transition-all flex items-center justify-center gap-3 ${isLive ? 'bg-red-500 hover:bg-red-600 text-white shadow-lg shadow-red-500/20' : 'bg-emerald-600 hover:bg-emerald-500 text-white shadow-lg shadow-emerald-600/20'}`}>
                      <i className={`fas ${isLive ? 'fa-stop-circle' : 'fa-play-circle'}`}></i>
                      {isLive ? t.endSession : t.startSession}
                    </button>
                  </div>
                </div>
                <div className="col-span-12 lg:col-span-8 bg-[#1a1d23] rounded-[40px] border border-white/5 p-10 flex flex-col shadow-inner overflow-hidden relative">
                  <div className="flex items-center justify-between mb-8">
                    <div className="flex items-center gap-3">
                      <div className={`w-3 h-3 rounded-full ${isLive ? 'bg-red-500 animate-pulse' : 'bg-white/10'}`}></div>
                      <h3 className="text-xs font-black uppercase tracking-widest">{t.interactionLog}</h3>
                    </div>
                  </div>
                  <div className="flex-1 overflow-y-auto pr-4 flex flex-col gap-6 custom-scrollbar">
                    {transcriptions.length === 0 && !currentTranscription && (
                      <div className="h-full flex flex-col items-center justify-center text-center opacity-20">
                        <i className="fas fa-microphone-lines text-6xl mb-6"></i>
                        <p className="text-sm font-bold uppercase tracking-widest">{t.standby}</p>
                      </div>
                    )}
                    {transcriptions.map((t, idx) => (
                      <div key={idx} className={`flex flex-col ${t.role === 'user' ? 'items-end' : 'items-start'} animate-in fade-in slide-in-from-bottom-2`}>
                        <div className="flex items-center gap-2 mb-1.5 px-2">
                          <span className="text-[9px] font-black uppercase text-white/30 tracking-widest">{t.role === 'user' ? 'Voice Signature' : 'Gemini 2.5 Native'}</span>
                        </div>
                        <div className={`max-w-[85%] px-6 py-4 rounded-[24px] text-sm leading-relaxed ${t.role === 'user' ? 'bg-indigo-600/10 text-indigo-100 border border-indigo-500/20' : 'bg-white/5 text-white/70 border border-white/5'}`}>
                          {t.text}
                        </div>
                      </div>
                    ))}
                    {currentTranscription && (
                      <div className={`flex flex-col ${isUserSpeaking ? 'items-end' : 'items-start'} animate-pulse`}>
                        <div className="flex items-center gap-2 mb-1.5 px-2">
                          <span className="text-[9px] font-black uppercase text-indigo-400 tracking-widest">Processing...</span>
                        </div>
                        <div className="max-w-[85%] px-6 py-4 rounded-[24px] text-sm italic bg-white/10 text-white/80 border border-white/10">
                          {currentTranscription}
                        </div>
                      </div>
                    )}
                    <div ref={transcriptEndRef} />
                  </div>
                </div>
              </div>
            </div>
          )}
            </div>
          </motion.div>
        </AnimatePresence>
      </main>
    </div>
  );
};

export default App;

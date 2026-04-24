
export enum AppTab {
  CHAT = 'chat',
  IMAGE = 'image',
  VIDEO = 'video',
  LIVE = 'live',
  TRANSLATE = 'translate',
  TTS = 'tts',
  MUSIC = 'music'
}

export type AppLanguage = 'en' | 'vi';

export interface Message {
  role: 'user' | 'model';
  text: string;
  thought?: string;
  image?: string;
  isThinking?: boolean;
  urls?: { title: string, uri: string }[];
}

export type AspectRatio = 'Auto' | '1:1' | '2:3' | '3:2' | '3:4' | '4:3' | '9:16' | '16:9' | '21:9';
export type ImageSize = '1K' | '2K' | '4K';
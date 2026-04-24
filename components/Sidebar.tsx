
import React from 'react';
import { AppTab, AppLanguage } from '../types';

interface SidebarProps {
  activeTab: AppTab;
  setActiveTab: (tab: AppTab) => void;
  language: AppLanguage;
  setLanguage: (lang: AppLanguage) => void;
}

const Sidebar: React.FC<SidebarProps> = ({ activeTab, setActiveTab, language, setLanguage }) => {
  const menuItems = [
    { id: AppTab.CHAT, icon: 'fa-comments', label: language === 'en' ? 'Pro Chat' : 'Trò chuyện Pro' },
    { id: AppTab.IMAGE, icon: 'fa-palette', label: language === 'en' ? 'Image AI Editor' : 'Chỉnh sửa Ảnh AI' },
    { id: AppTab.VIDEO, icon: 'fa-film', label: language === 'en' ? 'Veo Cinema' : 'Điện ảnh Veo' },
    { id: AppTab.MUSIC, icon: 'fa-music', label: language === 'en' ? 'Lyria Music' : 'Âm nhạc Lyria', badge: 'NEW' },
    { id: AppTab.TTS, icon: 'fa-waveform-lines', label: language === 'en' ? 'Text to Speech' : 'Đọc văn bản' },
    { id: AppTab.LIVE, icon: 'fa-microphone', label: language === 'en' ? 'Live Voice' : 'Thoại Trực tiếp' },
    { id: AppTab.TRANSLATE, icon: 'fa-language', label: language === 'en' ? 'Universal Translator' : 'Dịch thuật Đa năng' },
  ];

  return (
    <aside className="w-20 md:w-64 bg-[#1a1d23] border-r border-gray-800 flex flex-col h-screen sticky top-0">
      <div className="p-6 flex items-center gap-3">
        <div className="w-8 h-8 bg-indigo-600 rounded-lg flex items-center justify-center">
          <i className="fas fa-robot text-white"></i>
        </div>
        <span className="hidden md:block font-bold text-xl tracking-tight gradient-text font-display">Tanu AI Suite</span>
      </div>
      
      <nav className="flex-1 px-3 space-y-2 mt-4">
        {menuItems.map((item) => (
          <button
            key={item.id}
            onClick={() => setActiveTab(item.id)}
            className={`w-full flex items-center gap-4 px-4 py-3 rounded-xl transition-all ${
              activeTab === item.id 
                ? 'bg-indigo-600/10 text-indigo-400 border border-indigo-600/20' 
                : 'text-gray-400 hover:bg-gray-800 hover:text-gray-200'
            }`}
          >
            <i className={`fas ${item.icon} w-5 text-center`}></i>
            <span className="hidden md:block font-medium flex-1 text-left">{item.label}</span>
            {item.badge && (
              <span className="hidden md:block px-1.5 py-0.5 rounded-md bg-indigo-500 text-[8px] font-black text-white">{item.badge}</span>
            )}
          </button>
        ))}
      </nav>

      <div className="p-4 border-t border-gray-800 space-y-4">
        <button 
          onClick={() => setLanguage(language === 'en' ? 'vi' : 'en')}
          className="w-full flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-gray-800 hover:bg-gray-700 text-sm font-medium transition-colors border border-gray-700"
        >
          {language === 'en' ? (
            <>🇺🇸 <span>English</span></>
          ) : (
            <>🇻🇳 <span>Tiếng Việt</span></>
          )}
        </button>

        <div className="hidden md:block">
          <div className="text-xs text-gray-500 uppercase font-semibold mb-2 px-2">{language === 'en' ? 'Powered By' : 'Cung cấp bởi'}</div>
          <div className="flex items-center gap-2 px-2">
            <i className="fab fa-google text-indigo-500"></i>
            <span className="text-sm font-medium">Tuna Developer</span>
          </div>
        </div>
      </div>
    </aside>
  );
};

export default Sidebar;
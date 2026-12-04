import React from 'react';
import { Home, MessageSquare, PlusCircle, Receipt, User } from 'lucide-react';
import type { ActiveTab } from '../types/carpool';

interface BottomNavProps {
  activeTab: ActiveTab;
  unreadCount: number;
  onSelectTab: (tab: ActiveTab) => void;
  onOpenCreateModal: () => void;
}

export const BottomNav: React.FC<BottomNavProps> = ({
  activeTab,
  unreadCount,
  onSelectTab,
  onOpenCreateModal,
}) => {
  return (
    <nav
      aria-label="하단 내비게이션"
      className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-[430px] bg-white/95 backdrop-blur-md border-t border-[#EAECEF] z-40"
    >
      <div className="grid grid-cols-5 items-center h-16 px-1">
        <button
          type="button"
          onClick={() => onSelectTab('home')}
          className={`flex flex-col items-center justify-center gap-1 h-full transition-colors ${
            activeTab === 'home' ? 'text-[#4B45E5]' : 'text-[#6B7280] hover:text-[#111827]'
          }`}
        >
          <Home className={`w-5 h-5 ${activeTab === 'home' ? 'fill-[#4B45E5]/15' : ''}`} />
          <span className="text-[10.5px] font-bold whitespace-nowrap">홈</span>
        </button>

        <button
          type="button"
          onClick={onOpenCreateModal}
          className="flex flex-col items-center justify-center gap-1 h-full text-[#6B7280] hover:text-[#4B45E5] transition-colors"
        >
          <PlusCircle className="w-5 h-5" />
          <span className="text-[10.5px] font-semibold whitespace-nowrap">방 만들기</span>
        </button>

        <button
          type="button"
          onClick={() => onSelectTab('waiting_chat')}
          className={`flex flex-col items-center justify-center gap-1 h-full relative transition-colors ${
            activeTab === 'waiting_chat'
              ? 'text-[#4B45E5]'
              : 'text-[#6B7280] hover:text-[#111827]'
          }`}
        >
          <div className="relative">
            <MessageSquare
              className={`w-5 h-5 ${activeTab === 'waiting_chat' ? 'fill-[#4B45E5]/15' : ''}`}
            />
            {unreadCount > 0 && (
              <span className="absolute -top-1.5 -right-2 min-w-[16px] h-4 px-1 rounded-full bg-[#FF5733] text-white text-[10px] font-bold flex items-center justify-center tabular-nums">
                {unreadCount > 9 ? '9+' : unreadCount}
              </span>
            )}
          </div>
          <span className="text-[10.5px] font-bold whitespace-nowrap">대기실</span>
        </button>

        <button
          type="button"
          onClick={() => onSelectTab('settlement')}
          className={`flex flex-col items-center justify-center gap-1 h-full transition-colors ${
            activeTab === 'settlement'
              ? 'text-[#4B45E5]'
              : 'text-[#6B7280] hover:text-[#111827]'
          }`}
        >
          <Receipt className={`w-5 h-5 ${activeTab === 'settlement' ? 'fill-[#4B45E5]/15' : ''}`} />
          <span className="text-[10.5px] font-bold whitespace-nowrap">정산</span>
        </button>

        <button
          type="button"
          onClick={() => onSelectTab('profile')}
          className={`flex flex-col items-center justify-center gap-1 h-full transition-colors ${
            activeTab === 'profile' ? 'text-[#4B45E5]' : 'text-[#6B7280] hover:text-[#111827]'
          }`}
        >
          <User className={`w-5 h-5 ${activeTab === 'profile' ? 'fill-[#4B45E5]/15' : ''}`} />
          <span className="text-[10.5px] font-bold whitespace-nowrap">마이</span>
        </button>
      </div>
    </nav>
  );
};

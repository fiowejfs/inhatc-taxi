import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  Check,
  ImagePlus,
  LogOut,
  MapPin,
  Send,
  UserPlus,
} from 'lucide-react';
import { shortenDept } from '../lib/carpoolService';
import { uploadCarpoolImage } from '../lib/supabase';
import type { CarpoolRoom, ChatMessage, Profile, RoomStatus } from '../types/carpool';

interface WaitingChatScreenProps {
  room: CarpoolRoom | null;
  currentUser: Profile;
  messages: ChatMessage[];
  onBackToHome: () => void;
  onToggleEarlyClose: (roomId: string, nextStatus: RoomStatus) => Promise<void>;
  onToggleArrival: (roomId: string, nextArrived: boolean) => Promise<void>;
  onSendMessage: (
    roomId: string,
    content: string,
    type?: 'text' | 'image',
    imageUrl?: string | null
  ) => Promise<void>;
  onLeaveRoom: (roomId: string) => Promise<void>;
  onGoToSettlement: () => void;
  onShowToast: (msg: string) => void;
}

const QUICK_REPLIES = ['거의 다 왔어요', '택시 잡았습니다', '어디쯤 계세요?'];

export const WaitingChatScreen: React.FC<WaitingChatScreenProps> = ({
  room,
  currentUser,
  messages,
  onBackToHome,
  onToggleEarlyClose,
  onToggleArrival,
  onSendMessage,
  onLeaveRoom,
  onGoToSettlement,
  onShowToast,
}) => {
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const chatEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length]);

  if (!room) {
    return (
      <div className="px-4 pt-12 pb-28 text-center space-y-3">
        <div className="bg-white rounded-[20px] border border-[#EAECEF] p-8 space-y-3">
          <p className="text-[16px] font-extrabold text-[#111827]">참여 중인 합승 방이 없어요</p>
          <p className="text-[13px] text-[#6B7280]">
            홈 화면에서 원하는 합승 방을 선택하거나 새 방을 만들어 주세요.
          </p>
          <button
            type="button"
            onClick={onBackToHome}
            className="mt-2 inline-flex items-center justify-center bg-[#4B45E5] text-white font-bold text-[14px] px-5 py-2.5 rounded-xl"
          >
            합승 방 둘러보기
          </button>
        </div>
      </div>
    );
  }

  const participants = room.participants;
  const count = participants.length;
  const emptySlots = Math.max(0, room.max_capacity - count);
  const isClosed = room.status === 'closed';
  const isHost = room.host_id === currentUser.id;
  const myParticipant = participants.find((p) => p.user_id === currentUser.id);
  const isArrived = Boolean(myParticipant?.is_arrived);
  const minsLeft = Math.max(
    1,
    Math.round((new Date(room.departure_time).getTime() - Date.now()) / 60_000)
  );

  const handleSendText = async (msgText: string) => {
    const trimmed = msgText.trim();
    if (!trimmed || sending) return;
    setSending(true);
    try {
      await onSendMessage(room.id, trimmed, 'text', null);
      if (msgText === text) setText('');
    } finally {
      setSending(false);
    }
  };

  const handleImageAttach = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingImage(true);
    try {
      const url = await uploadCarpoolImage(file, 'chat');
      await onSendMessage(room.id, '현장 사진을 공유했어요', 'image', url);
    } catch {
      onShowToast('사진 업로드에 실패했습니다.');
    } finally {
      setUploadingImage(false);
      e.target.value = '';
    }
  };

  return (
    <div className="min-h-screen bg-[#F5F6FA] pb-24">
      {/* Top Sticky Header */}
      <header className="sticky top-0 z-20 bg-[#F5F6FA]/95 backdrop-blur-md px-4 pt-3.5 pb-2.5 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            type="button"
            onClick={onBackToHome}
            aria-label="뒤로 가기"
            className="w-9 h-9 rounded-full bg-white border border-[#EAECEF] flex items-center justify-center text-[#111827] shrink-0"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div className="min-w-0">
            <h1 className="text-[15.5px] font-extrabold text-[#111827] truncate">
              {room.departure} → {room.arrival}
            </h1>
            <p className="text-[12px] text-[#6B7280] font-medium tabular-nums truncate">
              {room.departure_label} 출발 ({minsLeft}분 뒤) · 실시간 {count}/{room.max_capacity}명
            </p>
          </div>
        </div>

        {/* Early Close Toggle */}
        <div className="flex flex-col items-end shrink-0 gap-1">
          <span className="text-[10.5px] font-semibold text-[#6B7280] whitespace-nowrap">
            모집 조기 마감
          </span>
          <button
            type="button"
            role="switch"
            aria-checked={isClosed}
            onClick={() => {
              if (!isHost) {
                onShowToast('모집 조기 마감은 방장만 설정할 수 있어요.');
                return;
              }
              onToggleEarlyClose(room.id, isClosed ? 'recruiting' : 'closed');
            }}
            className={`w-10 h-5.5 rounded-full p-0.5 transition-colors flex items-center ${
              isClosed ? 'bg-[#4B45E5] justify-end' : 'bg-[#D1D5DB] justify-start'
            }`}
          >
            <span className="w-4.5 h-4.5 rounded-full bg-white shadow-sm block" />
          </button>
        </div>
      </header>

      <div className="px-4 space-y-3 mt-1">
        {/* Card 1: Participant Status */}
        <section className="bg-white rounded-[20px] border border-[#EAECEF] p-4 shadow-[0_2px_10px_rgba(17,24,39,0.03)]">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-[14.5px] font-extrabold text-[#111827] tabular-nums">
              탑승자 현황 ({count}/{room.max_capacity}명)
            </h2>
            <span className="text-[12px] font-bold text-[#4B45E5]">방장 기준</span>
          </div>

          <div className="divide-y divide-[#F3F4F6]">
            {participants.map((p) => {
              const pName = p.profile?.name || '학우';
              const pDept = shortenDept(p.profile?.department || '컴퓨터정보공학과');
              const pTemp = (p.profile?.manner_temp ?? 36.5).toFixed(1);
              const isMe = p.user_id === currentUser.id;

              return (
                <div key={p.id} className="py-2.5 first:pt-0 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`w-9 h-9 rounded-full flex items-center justify-center text-[13.5px] font-extrabold shrink-0 ${
                        isMe
                          ? 'bg-[#4B45E5] text-white'
                          : p.is_host
                          ? 'bg-[#EEF0FF] text-[#4B45E5]'
                          : 'bg-[#F1F3F5] text-[#4B5563]'
                      }`}
                    >
                      {pName.slice(0, 1)}
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="text-[14px] font-bold text-[#111827] truncate">
                          {pName}
                        </span>
                        {p.is_host && (
                          <span className="bg-[#F1F3F5] text-[#4B5563] text-[10.5px] font-bold px-1.5 py-0.5 rounded-md">
                            방장
                          </span>
                        )}
                        {isMe && (
                          <span className="bg-[#EEF0FF] text-[#4B45E5] text-[10.5px] font-bold px-1.5 py-0.5 rounded-md">
                            나
                          </span>
                        )}
                      </div>
                      <p className="text-[12px] text-[#6B7280] tabular-nums">
                        {pDept} · {pTemp}°C
                      </p>
                    </div>
                  </div>

                  {p.is_arrived ? (
                    <span className="bg-[#E6F6EC] text-[#15803D] text-[11.5px] font-bold px-2.5 py-1 rounded-full whitespace-nowrap">
                      도착 완료
                    </span>
                  ) : (
                    <span className="bg-[#EEF0FF] text-[#4B45E5] text-[11.5px] font-bold px-2.5 py-1 rounded-full whitespace-nowrap">
                      이동 중
                    </span>
                  )}
                </div>
              );
            })}
          </div>

          {emptySlots > 0 && (
            <div className="mt-2.5 border border-dashed border-[#D1D5DB] rounded-xl py-2.5 flex items-center justify-center gap-1.5 text-[12.5px] font-semibold text-[#6B7280]">
              <UserPlus className="w-4 h-4" />
              {emptySlots}자리 모집 중
            </div>
          )}
        </section>

        {/* Arrival Toggle Button */}
        {myParticipant && (
          <button
            type="button"
            onClick={() => onToggleArrival(room.id, !isArrived)}
            className={`w-full h-11 rounded-2xl border-[1.5px] font-bold text-[14px] flex items-center justify-center gap-1.5 transition-all ${
              isArrived
                ? 'bg-[#E6F6EC] border-[#15803D]/30 text-[#15803D]'
                : 'bg-white border-[#4B45E5] text-[#4B45E5] hover:bg-[#F8F8FF]'
            }`}
          >
            {isArrived ? (
              <>
                <Check className="w-4 h-4" /> 출발지 도착 완료됨
              </>
            ) : (
              <>
                <MapPin className="w-4 h-4" /> 출발지 도착 완료!
              </>
            )}
          </button>
        )}

        {/* Card 2: Real-time Chat */}
        <section className="bg-white rounded-[20px] border border-[#EAECEF] p-4 shadow-[0_2px_10px_rgba(17,24,39,0.03)] space-y-3">
          <div className="max-h-[230px] min-h-[150px] overflow-y-auto space-y-2.5 pr-0.5">
            {messages.map((msg) => {
              if (msg.message_type === 'system') {
                return (
                  <div key={msg.id} className="flex justify-center">
                    <span className="bg-[#F1F3F5] text-[#4B5563] text-[11.5px] font-medium px-3 py-1 rounded-full">
                      {msg.content}
                    </span>
                  </div>
                );
              }

              const isMine = msg.sender_id === currentUser.id;
              const senderIsHost = msg.sender_id === room.host_id;

              if (isMine) {
                return (
                  <div key={msg.id} className="flex justify-end">
                    <div className="max-w-[78%] bg-[#4B45E5] text-white rounded-2xl rounded-tr-sm px-3.5 py-2.5 text-[13.5px] leading-snug space-y-1.5">
                      {msg.image_url && (
                        <img
                          src={msg.image_url}
                          alt="공유 이미지"
                          referrerPolicy="no-referrer"
                          className="rounded-xl max-h-40 object-cover w-full"
                        />
                      )}
                      <p>{msg.content}</p>
                    </div>
                  </div>
                );
              }

              return (
                <div key={msg.id} className="flex items-start gap-2">
                  <div className="w-7 h-7 rounded-full bg-[#EEF0FF] text-[#4B45E5] flex items-center justify-center text-[11.5px] font-extrabold shrink-0 mt-0.5">
                    {msg.sender_name.slice(0, 1)}
                  </div>
                  <div className="max-w-[78%]">
                    <p className="text-[11.5px] font-semibold text-[#6B7280] mb-1">
                      {msg.sender_name} {senderIsHost ? '(방장)' : ''}
                    </p>
                    <div className="bg-[#F1F3F5] text-[#111827] rounded-2xl rounded-tl-sm px-3.5 py-2.5 text-[13.5px] leading-snug space-y-1.5">
                      {msg.image_url && (
                        <img
                          src={msg.image_url}
                          alt="공유 이미지"
                          referrerPolicy="no-referrer"
                          className="rounded-xl max-h-40 object-cover w-full"
                        />
                      )}
                      <p>{msg.content}</p>
                    </div>
                  </div>
                </div>
              );
            })}
            <div ref={chatEndRef} />
          </div>

          {/* Quick Reply Chips */}
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
            {QUICK_REPLIES.map((reply) => (
              <button
                key={reply}
                type="button"
                onClick={() => handleSendText(reply)}
                className="bg-[#F1F3F5] hover:bg-[#E5E7EB] text-[#374151] text-[12px] font-semibold px-3 py-1.5 rounded-full whitespace-nowrap shrink-0 transition-colors"
              >
                {reply}
              </button>
            ))}
          </div>

          {/* Input Row */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSendText(text);
            }}
            className="flex items-center gap-2"
          >
            <div className="flex-1 flex items-center bg-[#F9FAFB] border border-[#E5E7EB] focus-within:border-[#4B45E5] rounded-full px-3.5 h-10.5 gap-2">
              <label
                title="사진 첨부"
                className="text-[#6B7280] hover:text-[#4B45E5] cursor-pointer shrink-0"
              >
                <ImagePlus className="w-4 h-4" />
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleImageAttach}
                  disabled={uploadingImage}
                  className="hidden"
                />
              </label>
              <input
                type="text"
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder={uploadingImage ? '사진 업로드 중...' : '메시지를 입력하세요'}
                className="w-full bg-transparent text-[13.5px] text-[#111827] placeholder:text-[#9CA3AF] outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={!text.trim() || sending}
              aria-label="메시지 전송"
              className="w-10.5 h-10.5 rounded-full bg-[#4B45E5] hover:bg-[#403AC9] disabled:opacity-60 text-white flex items-center justify-center shrink-0 transition-colors"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </section>

        {/* Bottom CTA: Taxi Fare Settlement + Leave Option */}
        <div className="space-y-2 pt-1">
          <button
            type="button"
            onClick={onGoToSettlement}
            className="w-full h-12 rounded-2xl bg-[#4B45E5] hover:bg-[#403AC9] active:scale-[0.99] text-white font-bold text-[15px] shadow-[0_6px_18px_rgba(75,69,229,0.26)] transition-all"
          >
            택시비 정산하기
          </button>

          {myParticipant && (
            <button
              type="button"
              onClick={() => onLeaveRoom(room.id)}
              className="w-full py-1.5 text-[12px] font-semibold text-[#6B7280] hover:text-[#DC2626] flex items-center justify-center gap-1 transition-colors"
            >
              <LogOut className="w-3.5 h-3.5" />합승 대기실 나가기
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

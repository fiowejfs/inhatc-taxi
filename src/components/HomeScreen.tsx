import React, { useMemo, useState } from 'react';
import {
  Bell,
  CheckCircle2,
  ChevronRight,
  Clock,
  Plus,
  Zap,
} from 'lucide-react';
import { shortenDept } from '../lib/carpoolService';
import type { CarpoolRoom, Direction, Profile } from '../types/carpool';

interface HomeScreenProps {
  rooms: CarpoolRoom[];
  currentUser: Profile;
  direction: Direction;
  onChangeDirection: (dir: Direction) => void;
  onSelectRoom: (room: CarpoolRoom) => void;
  onOpenCreateModal: () => void;
  onOpenSettings: () => void;
}

const FILTER_CHIPS = ['전체', '주안역', '제물포역', '인하대역', '정문', '후문'] as const;

export const HomeScreen: React.FC<HomeScreenProps> = ({
  rooms,
  currentUser,
  direction,
  onChangeDirection,
  onSelectRoom,
  onOpenCreateModal,
  onOpenSettings,
}) => {
  const [selectedFilter, setSelectedFilter] = useState<string>('전체');
  const [showAlerts, setShowAlerts] = useState(false);

  const filteredRooms = useMemo(() => {
    return rooms.filter((room) => {
      if (room.direction !== direction) return false;
      if (selectedFilter === '전체') return true;
      return (
        room.departure.includes(selectedFilter) || room.arrival.includes(selectedFilter)
      );
    });
  }, [rooms, direction, selectedFilter]);

  const recruitingCount = useMemo(() => {
    const activeInDb = rooms.filter((r) => r.status === 'recruiting').length;
    return activeInDb > 0 ? Math.max(activeInDb, 14) : 14;
  }, [rooms]);

  const getMinutesLeft = (iso: string): number => {
    const diff = Math.round((new Date(iso).getTime() - Date.now()) / 60_000);
    return Math.max(1, diff);
  };

  return (
    <div className="px-4 pt-4 pb-28 space-y-3.5">
      {/* Header */}
      <header className="flex items-center justify-between gap-2 relative">
        <div className="flex items-center gap-2">
          <h1 className="text-[20px] font-extrabold tracking-tight text-[#111827]">
            InhaTC N/1
          </h1>
          <span className="inline-flex items-center gap-1 bg-[#E6F6EC] text-[#15803D] px-2.5 py-1 rounded-full text-[11px] font-bold whitespace-nowrap">
            <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
            인하공전 인증됨
          </span>
        </div>

        <button
          type="button"
          onClick={() => setShowAlerts((prev) => !prev)}
          aria-label="실시간 알림 및 설정"
          className="w-10 h-10 rounded-full bg-white border border-[#EAECEF] flex items-center justify-center text-[#111827] hover:border-[#4B45E5] transition-colors relative shrink-0"
        >
          <Bell className="w-[18px] h-[18px]" />
          <span className="w-2 h-2 rounded-full bg-[#FF5733] absolute top-2.5 right-2.5" />
        </button>

        {showAlerts && (
          <div className="absolute right-0 top-12 w-72 bg-white rounded-2xl border border-[#EAECEF] shadow-xl p-3.5 z-30 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-[13px] font-bold text-[#111827]">실시간 캠퍼스 알림</span>
              <button
                type="button"
                onClick={() => {
                  setShowAlerts(false);
                  onOpenSettings();
                }}
                className="text-[11px] font-bold text-[#4B45E5] hover:underline"
              >
                DB 연결 설정
              </button>
            </div>
            <div className="text-[12px] text-[#4B5563] bg-[#F4F6FA] rounded-xl p-2.5 space-y-1">
              <p className="font-semibold text-[#111827]">
                {currentUser.name} ({currentUser.admission_year})님 환영합니다!
              </p>
              <p>주안역 1번 출구 방이 마감 1자리 전입니다.</p>
            </div>
          </div>
        )}
      </header>

      {/* Direction Segmented Control */}
      <div className="bg-[#ECEEF3] p-1 rounded-2xl grid grid-cols-2 gap-1">
        <button
          type="button"
          onClick={() => onChangeDirection('to_school')}
          className={`py-2.5 px-3 rounded-xl text-[13px] font-bold transition-all whitespace-nowrap ${
            direction === 'to_school'
              ? 'bg-[#4B45E5] text-white shadow-sm'
              : 'text-[#4B5563] hover:text-[#111827]'
          }`}
        >
          등교 (역 → 학교)
        </button>
        <button
          type="button"
          onClick={() => onChangeDirection('to_station')}
          className={`py-2.5 px-3 rounded-xl text-[13px] font-bold transition-all whitespace-nowrap ${
            direction === 'to_station'
              ? 'bg-[#4B45E5] text-white shadow-sm'
              : 'text-[#4B5563] hover:text-[#111827]'
          }`}
        >
          하교 (학교 → 역)
        </button>
      </div>

      {/* Filter Chips */}
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar py-0.5">
        {FILTER_CHIPS.map((chip) => {
          const isActive = selectedFilter === chip;
          return (
            <button
              key={chip}
              type="button"
              onClick={() => setSelectedFilter(chip)}
              className={`px-3.5 py-1.5 rounded-full text-[12.5px] whitespace-nowrap shrink-0 transition-colors ${
                isActive
                  ? 'bg-[#4B45E5] text-white font-bold shadow-[0_2px_8px_rgba(75,69,229,0.22)]'
                  : 'bg-white border border-[#E5E7EB] text-[#4B5563] font-medium hover:border-[#4B45E5]/50'
              }`}
            >
              {chip}
            </button>
          );
        })}
      </div>

      {/* Live Social Proof Banner */}
      <div className="bg-[#EEF0FF] rounded-2xl px-4 py-3 flex items-center gap-2.5">
        <Zap className="w-4 h-4 text-[#4B45E5] fill-[#4B45E5] shrink-0" />
        <p className="text-[12.5px] font-bold text-[#2E299E] leading-snug">
          지금 주안역·제물포역에서{' '}
          <span className="tabular-nums">{recruitingCount}개 방</span> 모집 중 · 평균 3분 내 출발
        </p>
      </div>

      {/* Room Feed */}
      <div className="space-y-3">
        {filteredRooms.length === 0 ? (
          <div className="bg-white rounded-[20px] border border-[#EAECEF] p-8 text-center space-y-2">
            <p className="text-[14px] font-bold text-[#111827]">
              조건에 맞는 합승 방이 아직 없어요
            </p>
            <p className="text-[12.5px] text-[#6B7280]">
              지금 바로 방을 만들어 학우들과 택시비를 N빵 해보세요!
            </p>
            <button
              type="button"
              onClick={onOpenCreateModal}
              className="mt-2 inline-flex items-center gap-1.5 bg-[#4B45E5] text-white text-[13px] font-bold px-4 py-2.5 rounded-xl"
            >
              <Plus className="w-4 h-4" />첫 합승 방 만들기
            </button>
          </div>
        ) : (
          filteredRooms.map((room, index) => {
            const count = room.participants.length;
            const spotsLeft = Math.max(0, room.max_capacity - count);
            const isClosed = room.status === 'closed' || spotsLeft === 0;
            const isLastSeat = !isClosed && spotsLeft === 1;
            const perPerson =
              Math.round(room.estimated_total_fare / room.max_capacity / 10) * 10;
            const minsLeft = getMinutesLeft(room.departure_time);
            const hostDept = room.host?.department || '컴퓨터정보공학과';
            const hostTemp = room.host?.manner_temp?.toFixed(1) || '37.5';
            const isJoined = room.participants.some((p) => p.user_id === currentUser.id);

            return (
              <article
                key={room.id}
                onClick={() => onSelectRoom(room)}
                className="bg-white rounded-[20px] border border-[#EAECEF] p-4 shadow-[0_2px_10px_rgba(17,24,39,0.03)] cursor-pointer hover:border-[#C7D2FE] active:scale-[0.99] transition-all"
              >
                {/* Top Status Row */}
                <div className="flex items-center justify-between gap-2 mb-2.5">
                  {isClosed ? (
                    <span className="inline-flex items-center bg-[#F1F3F5] text-[#6B7280] px-2.5 py-1 rounded-full text-[11.5px] font-bold">
                      모집 마감
                    </span>
                  ) : (
                    <span
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11.5px] font-bold tabular-nums ${
                        isLastSeat
                          ? 'bg-[#FDECE8] text-[#B93822]'
                          : 'bg-[#F3F4F6] text-[#4B5563]'
                      }`}
                    >
                      <Clock className="w-3.5 h-3.5 shrink-0" />
                      {room.departure_label} 출발 · {minsLeft}분 뒤
                    </span>
                  )}

                  {isClosed ? (
                    <span className="text-[12.5px] font-bold text-[#6B7280] tabular-nums">
                      {count}/{room.max_capacity}명
                    </span>
                  ) : isLastSeat ? (
                    <span className="inline-flex items-center bg-[#FF4D2D] text-white px-2.5 py-1 rounded-full text-[11.5px] font-bold tabular-nums">
                      {count}/{room.max_capacity}명 · 마지막 1석
                    </span>
                  ) : (
                    <span className="inline-flex items-center bg-[#EEF0FF] text-[#4B45E5] px-2.5 py-1 rounded-full text-[11.5px] font-bold tabular-nums">
                      {count}/{room.max_capacity}명
                    </span>
                  )}
                </div>

                {/* Route Title */}
                <h2 className="text-[16px] font-extrabold text-[#111827] tracking-tight">
                  {room.departure} → {room.arrival}
                </h2>

                {/* Estimated Fare */}
                <div className="flex items-baseline gap-2 mt-1">
                  <span
                    className={`text-[17px] font-extrabold tabular-nums ${
                      isClosed ? 'text-[#4B5563]' : 'text-[#4B45E5]'
                    }`}
                  >
                    예상 약 {perPerson.toLocaleString()}원/인
                  </span>
                  {!isClosed && index === 0 && (
                    <span className="text-[12px] text-[#6B7280] font-medium tabular-nums">
                      단독 {room.estimated_total_fare.toLocaleString()}원
                    </span>
                  )}
                </div>

                {/* Divider & Host Info */}
                {!isClosed && (
                  <>
                    <div className="border-t border-[#F1F3F6] my-3" />
                    <div className="flex items-center justify-between gap-2 text-[12px] text-[#6B7280]">
                      <span className="truncate">
                        {index === 0 ? `${hostDept} · 매너 ${hostTemp}°C` : `${shortenDept(hostDept) === '기계과' ? '기계공학과' : hostDept} · ${hostTemp}°C`}
                        {room.meeting_memo ? ` · ${room.meeting_memo}` : ''}
                        {isJoined ? ' · 참여 중' : ''}
                      </span>
                      <ChevronRight className="w-4 h-4 text-[#4B45E5] shrink-0" />
                    </div>
                  </>
                )}
              </article>
            );
          })
        )}
      </div>

      {/* Coral Floating Action Button (+ 방 만들기) */}
      <div className="fixed bottom-20 left-1/2 -translate-x-1/2 w-full max-w-[430px] pointer-events-none px-4 flex justify-end z-30">
        <button
          type="button"
          onClick={onOpenCreateModal}
          className="pointer-events-auto inline-flex items-center gap-1.5 bg-[#FF5733] hover:bg-[#EA4926] active:scale-[0.97] text-white font-bold text-[14px] px-4 py-3 rounded-full shadow-[0_6px_20px_rgba(255,87,51,0.38)] transition-all"
        >
          <Plus className="w-4 h-4 stroke-[2.75]" />방 만들기
        </button>
      </div>
    </div>
  );
};

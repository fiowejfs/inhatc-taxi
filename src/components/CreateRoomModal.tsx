import React, { useMemo, useState } from 'react';
import { Banknote, Clock, X } from 'lucide-react';
import { estimateTotalFare, formatTimeLabel } from '../lib/carpoolService';
import type { Direction } from '../types/carpool';

interface CreateRoomModalProps {
  isOpen: boolean;
  initialDirection: Direction;
  onClose: () => void;
  onCreateRoom: (payload: {
    direction: Direction;
    departure: string;
    arrival: string;
    departureTimeIso: string;
    departureLabel: string;
    maxCapacity: number;
    estimatedTotalFare: number;
    meetingMemo: string;
  }) => Promise<void>;
}

const TO_SCHOOL_DEPARTURES = [
  '주안역 1번 출구',
  '제물포역 2번 출구',
  '인하대역 5번 출구',
  '정문',
  '후문',
];
const TO_SCHOOL_ARRIVALS = ['인하공전 정문', '인하공전 후문', '본관 앞'];

const TO_STATION_DEPARTURES = [
  '인하공전 정문',
  '인하공전 후문',
  '본관 앞',
  '주안역 1번 출구',
  '제물포역 2번 출구',
];
const TO_STATION_ARRIVALS = ['주안역 1번 출구', '제물포역 2번 출구', '인하대역 5번 출구'];

const TIME_PRESETS = [
  { label: '지금 바로', minutes: 2 },
  { label: '5분 뒤', minutes: 5 },
  { label: '10분 뒤', minutes: 10 },
  { label: '15분 뒤', minutes: 15 },
];

const MEMO_PRESETS = ['올리브영 앞', '택시승강장', '투썸 앞'];

export const CreateRoomModal: React.FC<CreateRoomModalProps> = ({
  isOpen,
  initialDirection,
  onClose,
  onCreateRoom,
}) => {
  const [direction, setDirection] = useState<Direction>(initialDirection);
  const [departure, setDeparture] = useState(
    initialDirection === 'to_school' ? '주안역 1번 출구' : '인하공전 정문'
  );
  const [arrival, setArrival] = useState(
    initialDirection === 'to_school' ? '인하공전 정문' : '주안역 1번 출구'
  );
  const [selectedMinutes, setSelectedMinutes] = useState<number>(5);
  const [useCustomTime, setUseCustomTime] = useState(false);
  const [customTime, setCustomTime] = useState(() => {
    const d = new Date(Date.now() + 5 * 60_000);
    return formatTimeLabel(d);
  });
  const [maxCapacity, setMaxCapacity] = useState<number>(4);
  const [meetingMemo, setMeetingMemo] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const departureOptions =
    direction === 'to_school' ? TO_SCHOOL_DEPARTURES : TO_STATION_DEPARTURES;
  const arrivalOptions =
    direction === 'to_school' ? TO_SCHOOL_ARRIVALS : TO_STATION_ARRIVALS;

  const estimatedTotal = useMemo(
    () => estimateTotalFare(departure, arrival),
    [departure, arrival]
  );
  const perPerson = Math.round(estimatedTotal / maxCapacity / 10) * 10;

  if (!isOpen) return null;

  const handleDirectionSwitch = (nextDir: Direction) => {
    setDirection(nextDir);
    if (nextDir === 'to_school') {
      setDeparture('주안역 1번 출구');
      setArrival('인하공전 정문');
    } else {
      setDeparture('인하공전 정문');
      setArrival('주안역 1번 출구');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      let targetDate = new Date(Date.now() + selectedMinutes * 60_000);
      let label = formatTimeLabel(targetDate);

      if (useCustomTime && customTime) {
        const [hh, mm] = customTime.split(':').map(Number);
        const now = new Date();
        targetDate = new Date(now.getFullYear(), now.getMonth(), now.getDate(), hh, mm, 0);
        if (targetDate.getTime() < now.getTime()) {
          targetDate = new Date(targetDate.getTime() + 24 * 60 * 60_000);
        }
        label = customTime;
      }

      await onCreateRoom({
        direction,
        departure,
        arrival,
        departureTimeIso: targetDate.toISOString(),
        departureLabel: label,
        maxCapacity,
        estimatedTotalFare: estimatedTotal,
        meetingMemo: meetingMemo.trim(),
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/45 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-[430px] bg-white rounded-t-[28px] pt-2.5 pb-6 px-4 max-h-[92vh] overflow-y-auto shadow-2xl"
      >
        {/* Drag Handle */}
        <div className="w-10 h-1 bg-[#E5E7EB] rounded-full mx-auto mb-3" />

        {/* Header */}
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-[18px] font-extrabold text-[#111827]">합승 방 만들기</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="닫기"
            className="w-8 h-8 rounded-full bg-[#F3F4F6] hover:bg-[#E5E7EB] flex items-center justify-center text-[#374151] transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Direction Segmented Tabs */}
          <div className="bg-[#F3F4F6] p-1 rounded-2xl grid grid-cols-2 gap-1">
            <button
              type="button"
              onClick={() => handleDirectionSwitch('to_school')}
              className={`py-2.5 px-2 rounded-xl text-[13px] font-bold transition-all whitespace-nowrap ${
                direction === 'to_school'
                  ? 'bg-[#4B45E5] text-white shadow-sm'
                  : 'text-[#4B5563]'
              }`}
            >
              등교 (역 → 학교)
            </button>
            <button
              type="button"
              onClick={() => handleDirectionSwitch('to_station')}
              className={`py-2.5 px-2 rounded-xl text-[13px] font-bold transition-all whitespace-nowrap ${
                direction === 'to_station'
                  ? 'bg-[#4B45E5] text-white shadow-sm'
                  : 'text-[#4B5563]'
              }`}
            >
              하교 (학교 → 역)
            </button>
          </div>

          {/* 출발지 */}
          <div>
            <label className="block text-[12.5px] font-bold text-[#111827] mb-2">출발지</label>
            <div className="flex flex-wrap gap-2">
              {departureOptions.map((item) => {
                const active = departure === item;
                return (
                  <button
                    key={item}
                    type="button"
                    onClick={() => setDeparture(item)}
                    className={`px-3.5 py-2 rounded-full text-[12.5px] font-semibold transition-all whitespace-nowrap ${
                      active
                        ? 'bg-[#4B45E5] text-white font-bold shadow-[0_2px_8px_rgba(75,69,229,0.22)]'
                        : 'bg-white border border-[#E5E7EB] text-[#4B5563] hover:border-[#4B45E5]/50'
                    }`}
                  >
                    {item}
                  </button>
                );
              })}
            </div>
          </div>

          {/* 도착지 */}
          <div>
            <label className="block text-[12.5px] font-bold text-[#111827] mb-2">도착지</label>
            <div className="flex flex-wrap gap-2">
              {arrivalOptions.map((item) => {
                const active = arrival === item;
                return (
                  <button
                    key={item}
                    type="button"
                    onClick={() => setArrival(item)}
                    className={`px-3.5 py-2 rounded-full text-[12.5px] font-semibold transition-all whitespace-nowrap ${
                      active
                        ? 'bg-[#4B45E5] text-white font-bold shadow-[0_2px_8px_rgba(75,69,229,0.22)]'
                        : 'bg-white border border-[#E5E7EB] text-[#4B5563] hover:border-[#4B45E5]/50'
                    }`}
                  >
                    {item}
                  </button>
                );
              })}
            </div>
          </div>

          {/* 출발 시간 */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="text-[12.5px] font-bold text-[#111827]">출발 시간</label>
              <button
                type="button"
                onClick={() => setUseCustomTime((v) => !v)}
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11.5px] font-semibold border transition-colors ${
                  useCustomTime
                    ? 'bg-[#EEF0FF] border-[#4B45E5] text-[#4B45E5]'
                    : 'bg-white border-[#E5E7EB] text-[#4B5563]'
                }`}
              >
                <Clock className="w-3.5 h-3.5" />
                직접 시간 설정
              </button>
            </div>

            {useCustomTime ? (
              <input
                type="time"
                value={customTime}
                onChange={(e) => setCustomTime(e.target.value)}
                className="w-full h-11 bg-[#F9FAFB] border border-[#4B45E5] rounded-xl px-3.5 text-[14px] font-bold text-[#111827] tabular-nums outline-none"
              />
            ) : (
              <div className="grid grid-cols-4 gap-2">
                {TIME_PRESETS.map((preset) => {
                  const active = selectedMinutes === preset.minutes;
                  return (
                    <button
                      key={preset.label}
                      type="button"
                      onClick={() => setSelectedMinutes(preset.minutes)}
                      className={`py-2.5 rounded-xl text-[12.5px] font-bold transition-all whitespace-nowrap ${
                        active
                          ? 'bg-[#4B45E5] text-white shadow-sm'
                          : 'bg-white border border-[#E5E7EB] text-[#4B5563]'
                      }`}
                    >
                      {preset.label}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* 모집 인원 */}
          <div>
            <label className="block text-[12.5px] font-bold text-[#111827] mb-2">모집 인원</label>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setMaxCapacity(4)}
                className={`text-left rounded-2xl p-3.5 border transition-all ${
                  maxCapacity === 4
                    ? 'border-[1.5px] border-[#4B45E5] bg-[#F6F6FF]'
                    : 'border-[#E5E7EB] bg-white'
                }`}
              >
                <p
                  className={`text-[15px] font-extrabold ${
                    maxCapacity === 4 ? 'text-[#4B45E5]' : 'text-[#111827]'
                  }`}
                >
                  4명
                </p>
                <p
                  className={`text-[11.5px] mt-0.5 font-medium ${
                    maxCapacity === 4 ? 'text-[#4B45E5]' : 'text-[#6B7280]'
                  }`}
                >
                  방장 포함 · 가장 저렴
                </p>
              </button>

              <button
                type="button"
                onClick={() => setMaxCapacity(3)}
                className={`text-left rounded-2xl p-3.5 border transition-all ${
                  maxCapacity === 3
                    ? 'border-[1.5px] border-[#4B45E5] bg-[#F6F6FF]'
                    : 'border-[#E5E7EB] bg-white'
                }`}
              >
                <p
                  className={`text-[15px] font-extrabold ${
                    maxCapacity === 3 ? 'text-[#4B45E5]' : 'text-[#111827]'
                  }`}
                >
                  3명
                </p>
                <p
                  className={`text-[11.5px] mt-0.5 font-medium ${
                    maxCapacity === 3 ? 'text-[#4B45E5]' : 'text-[#6B7280]'
                  }`}
                >
                  여유 탑승
                </p>
              </button>
            </div>
          </div>

          {/* Estimated Fare Banner */}
          <div className="bg-[#EEF0FF] rounded-xl px-3.5 py-2.5 flex items-center gap-2 text-[12.5px]">
            <Banknote className="w-4 h-4 text-[#4B45E5] shrink-0" />
            <p className="font-semibold text-[#111827] tabular-nums">
              예상 총 요금 {estimatedTotal.toLocaleString()}원 ÷ {maxCapacity}명 →{' '}
              <span className="text-[#4B45E5] font-extrabold">
                1인당 약 {perPerson.toLocaleString()}원
              </span>
            </p>
          </div>

          {/* 집결 메모 */}
          <div>
            <label className="block text-[12.5px] font-bold text-[#111827] mb-1.5">집결 메모</label>
            <input
              type="text"
              value={meetingMemo}
              onChange={(e) => setMeetingMemo(e.target.value)}
              placeholder="예: 1번 출구 앞 올리브영 옆, 베이지색 코트"
              className="w-full h-11 bg-[#F9FAFB] border border-[#E5E7EB] focus:border-[#4B45E5] rounded-xl px-3.5 text-[13px] text-[#111827] placeholder:text-[#9CA3AF] outline-none"
            />
            <div className="flex flex-wrap gap-2 mt-2">
              {MEMO_PRESETS.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() =>
                    setMeetingMemo((prev) =>
                      prev.trim() ? (prev.includes(preset) ? prev : `${prev}, ${preset}`) : preset
                    )
                  }
                  className="bg-[#F3F4F6] hover:bg-[#E5E7EB] text-[#4B5563] text-[11.5px] font-semibold px-3 py-1.5 rounded-full transition-colors"
                >
                  {preset}
                </button>
              ))}
            </div>
          </div>

          {/* Submit CTA */}
          <button
            type="submit"
            disabled={submitting}
            className="w-full h-12 rounded-2xl bg-[#4B45E5] hover:bg-[#403AC9] active:scale-[0.99] text-white font-bold text-[15px] shadow-[0_6px_18px_rgba(75,69,229,0.26)] transition-all disabled:opacity-60"
          >
            {submitting ? '합승 방 개설 중...' : '합승 방 개설하기'}
          </button>
        </form>
      </div>
    </div>
  );
};

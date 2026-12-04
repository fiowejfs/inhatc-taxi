import React, { useState } from 'react';
import { CheckCircle2, Settings, ShieldCheck, User, X } from 'lucide-react';
import type { Profile, RideHistoryItem } from '../types/carpool';

interface ProfileScreenProps {
  currentUser: Profile;
  history: RideHistoryItem[];
  onUpdateBank: (bankName: string, accountNumber: string) => Promise<void>;
  onOpenSettings: () => void;
  onShowToast: (msg: string) => void;
}

const BANKS = ['카카오뱅크', '토스뱅크', '국민은행', '신한은행', '우리은행', '하나은행', '농협'];

export const ProfileScreen: React.FC<ProfileScreenProps> = ({
  currentUser,
  history,
  onUpdateBank,
  onOpenSettings,
  onShowToast,
}) => {
  const [editingBank, setEditingBank] = useState(false);
  const [bankName, setBankName] = useState(currentUser.bank_name || '카카오뱅크');
  const [accountNumber, setAccountNumber] = useState(
    currentUser.account_number || '3333-01-2345678'
  );
  const [savingBank, setSavingBank] = useState(false);

  const [reportTarget, setReportTarget] = useState<RideHistoryItem | null>(null);
  const [reportText, setReportText] = useState('');

  const delta = Number((currentUser.manner_temp - 36.5).toFixed(1));
  const progressPercent = Math.min(100, Math.max(10, ((currentUser.manner_temp - 30) / 12) * 100));

  const handleSaveBank = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!accountNumber.trim()) {
      onShowToast('계좌번호를 입력해 주세요.');
      return;
    }
    setSavingBank(true);
    try {
      await onUpdateBank(bankName, accountNumber.trim());
      setEditingBank(false);
    } finally {
      setSavingBank(false);
    }
  };

  const handleSubmitReport = (e: React.FormEvent) => {
    e.preventDefault();
    if (!reportText.trim()) {
      onShowToast('신고 또는 문의 내용을 입력해 주세요.');
      return;
    }
    setReportTarget(null);
    setReportText('');
    onShowToast('신고/문의가 정상 접수되었습니다. 24시간 내 확인 후 안내드릴게요.');
  };

  return (
    <div className="px-4 pt-4 pb-24 space-y-3.5">
      {/* Header */}
      <header className="flex items-center justify-between">
        <h1 className="text-[20px] font-extrabold tracking-tight text-[#111827]">마이페이지</h1>
        <button
          type="button"
          onClick={onOpenSettings}
          aria-label="설정 및 Supabase 연결"
          className="w-10 h-10 rounded-full bg-white border border-[#EAECEF] flex items-center justify-center text-[#111827] hover:border-[#4B45E5] transition-colors"
        >
          <Settings className="w-[18px] h-[18px]" />
        </button>
      </header>

      {/* Card 1: Profile Info */}
      <section className="bg-white rounded-[20px] border border-[#EAECEF] p-4 shadow-[0_2px_10px_rgba(17,24,39,0.03)] flex items-center justify-between gap-3">
        <div className="flex items-center gap-3.5 min-w-0">
          <div className="w-13 h-13 rounded-full bg-[#EEF0FF] text-[#4B45E5] flex items-center justify-center shrink-0">
            <User className="w-6 h-6 fill-[#4B45E5]" />
          </div>
          <div className="min-w-0">
            <h2 className="text-[18px] font-extrabold text-[#111827] truncate">
              {currentUser.name}
            </h2>
            <p className="text-[13px] text-[#6B7280] font-medium truncate">
              {currentUser.department} {currentUser.admission_year}
            </p>
          </div>
        </div>

        <span className="inline-flex items-center gap-1 bg-[#E6F6EC] text-[#15803D] text-[11.5px] font-bold px-2.5 py-1.5 rounded-full whitespace-nowrap shrink-0">
          <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
          @itc.ac.kr 인증됨
        </span>
      </section>

      {/* Card 2: Manner Temperature */}
      <section className="bg-white rounded-[20px] border border-[#EAECEF] p-4 shadow-[0_2px_10px_rgba(17,24,39,0.03)] space-y-3">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[13.5px] font-bold text-[#4B5563]">내 매너 온도</span>
          <span className="bg-[#EEF0FF] text-[#4B45E5] text-[11.5px] font-bold px-2.5 py-1 rounded-full whitespace-nowrap">
            상위 12% 우수 학우
          </span>
        </div>

        <p className="text-[32px] font-extrabold text-[#4B45E5] tabular-nums leading-none">
          {currentUser.manner_temp.toFixed(1)}°C
        </p>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-[12px] font-semibold tabular-nums">
            <span className="text-[#6B7280]">첫 온도 36.5°C</span>
            <span className="text-[#4B45E5] font-bold">
              {delta >= 0 ? `+${delta.toFixed(1)}°C` : `${delta.toFixed(1)}°C`}
            </span>
          </div>
          <div className="w-full h-2.5 bg-[#EEF0FF] rounded-full overflow-hidden">
            <div
              className="h-full bg-[#4B45E5] rounded-full transition-all duration-300"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
        </div>

        <div className="bg-[#F4F6FA] rounded-xl p-3.5 space-y-2">
          <p className="text-[12px] text-[#4B5563] leading-relaxed font-medium">
            정상 탑승 · 빠른 정산 시 상승 / 노쇼(No-Show) 시 하락 및 이용 제한
          </p>
          <span className="inline-flex items-center gap-1 bg-[#E6F6EC] text-[#15803D] text-[11.5px] font-bold px-2.5 py-1 rounded-full">
            <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
            {currentUser.no_show_count === 0
              ? '노쇼 페널티 없음 · 정상 이용 가능'
              : `노쇼 경고 ${currentUser.no_show_count}회`}
          </span>
        </div>
      </section>

      {/* Card 3: Primary Bank Account */}
      <section className="bg-white rounded-[20px] border border-[#EAECEF] p-4 shadow-[0_2px_10px_rgba(17,24,39,0.03)]">
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-[13.5px] font-extrabold text-[#111827] truncate tabular-nums">
              주거래 정산 계좌: {currentUser.bank_name} {currentUser.account_number}
            </p>
            <p className="text-[12px] text-[#6B7280] mt-0.5">
              방장 개설 시 정산 화면에 자동 입력됩니다
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setBankName(currentUser.bank_name || '카카오뱅크');
              setAccountNumber(currentUser.account_number || '');
              setEditingBank((v) => !v);
            }}
            className="bg-[#F3F4F6] hover:bg-[#E5E7EB] text-[#374151] text-[12.5px] font-bold px-3.5 py-2 rounded-xl whitespace-nowrap shrink-0 transition-colors"
          >
            {editingBank ? '취소' : '수정'}
          </button>
        </div>

        {editingBank && (
          <form onSubmit={handleSaveBank} className="mt-3 pt-3 border-t border-[#F3F4F6] space-y-2.5">
            <div className="grid grid-cols-3 gap-2">
              <select
                value={bankName}
                onChange={(e) => setBankName(e.target.value)}
                className="h-10 bg-[#F9FAFB] border border-[#E5E7EB] rounded-xl px-2 text-[12.5px] font-semibold outline-none focus:border-[#4B45E5]"
              >
                {BANKS.map((b) => (
                  <option key={b} value={b}>
                    {b}
                  </option>
                ))}
              </select>
              <input
                type="text"
                value={accountNumber}
                onChange={(e) => setAccountNumber(e.target.value)}
                placeholder="계좌번호 입력"
                className="col-span-2 h-10 bg-[#F9FAFB] border border-[#E5E7EB] rounded-xl px-3 text-[13px] font-semibold outline-none focus:border-[#4B45E5] tabular-nums"
              />
            </div>
            <button
              type="submit"
              disabled={savingBank}
              className="w-full h-10 rounded-xl bg-[#4B45E5] text-white text-[13px] font-bold"
            >
              {savingBank ? '저장 중...' : '정산 계좌 저장하기'}
            </button>
          </form>
        )}
      </section>

      {/* Card 4: Recent Ride History */}
      <section className="bg-white rounded-[20px] border border-[#EAECEF] p-4 shadow-[0_2px_10px_rgba(17,24,39,0.03)]">
        <h2 className="text-[15px] font-extrabold text-[#111827] mb-2">최근 합승 이용 내역</h2>

        <div className="divide-y divide-[#F3F4F6]">
          {history.map((item) => (
            <div key={item.id} className="py-3 first:pt-1 last:pb-1 space-y-1.5">
              <p className="text-[13.5px] font-medium text-[#111827] leading-snug tabular-nums">
                {item.dateLabel} · {item.route} · {item.perPersonFare.toLocaleString()}원 (
                {item.statusText})
              </p>
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => setReportTarget(item)}
                  className="text-[12px] font-semibold text-[#6B7280] hover:text-[#4B45E5] transition-colors"
                >
                  신고/문의하기
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Report / Inquiry Modal */}
      {reportTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 px-4"
          onClick={() => setReportTarget(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[390px] bg-white rounded-3xl p-5 space-y-3.5 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-[16px] font-extrabold text-[#111827]">신고 및 문의하기</h3>
              <button
                type="button"
                onClick={() => setReportTarget(null)}
                className="w-8 h-8 rounded-full bg-[#F3F4F6] flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-[12px] text-[#6B7280] bg-[#F4F6FA] rounded-xl p-2.5">
              대상 탑승: {reportTarget.dateLabel} · {reportTarget.route}
            </p>
            <form onSubmit={handleSubmitReport} className="space-y-3">
              <textarea
                rows={3}
                value={reportText}
                onChange={(e) => setReportText(e.target.value)}
                placeholder="분실물 문의, 정산 누락 또는 노쇼 신고 내용을 입력해 주세요."
                className="w-full bg-[#F9FAFB] border border-[#E5E7EB] focus:border-[#4B45E5] rounded-xl p-3 text-[13px] outline-none resize-none"
              />
              <button
                type="submit"
                className="w-full h-11 rounded-xl bg-[#4B45E5] text-white text-[14px] font-bold"
              >
                접수하기
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

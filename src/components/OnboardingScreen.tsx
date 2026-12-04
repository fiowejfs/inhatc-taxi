import React, { useEffect, useState } from 'react';
import {
  CarFront,
  CheckCircle2,
  Database,
  Hash,
  Lock,
  ShieldCheck,
  Upload,
  Users,
} from 'lucide-react';
import { uploadCarpoolImage } from '../lib/supabase';
import type { DbConnectionMode } from '../types/carpool';

interface OnboardingScreenProps {
  dbMode: DbConnectionMode;
  onOpenSettings: () => void;
  onCompleteAuth: (payload: {
    studentId: string;
    name: string;
    department: string;
    authMethod: 'webmail' | 'student_card';
    studentCardUrl?: string | null;
  }) => Promise<void>;
  onShowToast: (msg: string) => void;
}

const DEPARTMENTS = [
  '컴퓨터정보공학과',
  '항공기계과',
  '기계공학과',
  '항공운항과',
  '컴퓨터시스템과',
  '건축학과',
  '산업디자인학과',
];

export const OnboardingScreen: React.FC<OnboardingScreenProps> = ({
  dbMode,
  onOpenSettings,
  onCompleteAuth,
  onShowToast,
}) => {
  const [authTab, setAuthTab] = useState<'webmail' | 'student_card'>('webmail');
  const [studentId, setStudentId] = useState('202445012');
  const [name, setName] = useState('김인하');
  const [department, setDepartment] = useState('컴퓨터정보공학과');
  const [codeSent, setCodeSent] = useState(true);
  const [secondsLeft, setSecondsLeft] = useState(168); // 02:48
  const [otpCode, setOtpCode] = useState('482910');
  const [studentCardPreview, setStudentCardPreview] = useState<string | null>(null);
  const [uploadingCard, setUploadingCard] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [showProfileFields, setShowProfileFields] = useState(false);

  useEffect(() => {
    if (!codeSent || secondsLeft <= 0) return;
    const timer = window.setInterval(() => {
      setSecondsLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [codeSent, secondsLeft]);

  const formatTimer = (sec: number) => {
    const m = String(Math.floor(sec / 60)).padStart(2, '0');
    const s = String(sec % 60).padStart(2, '0');
    return `${m}:${s}`;
  };

  const handleSendCode = () => {
    if (!/^\d{6,10}$/.test(studentId.trim())) {
      onShowToast('올바른 인하공전 학번(숫자 8~9자리)을 입력해 주세요.');
      return;
    }
    setCodeSent(true);
    setSecondsLeft(180);
    setOtpCode('482910');
    onShowToast(`${studentId}@itc.ac.kr 로 인증번호(482910)를 발송했어요.`);
  };

  const handleCardUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingCard(true);
    try {
      const url = await uploadCarpoolImage(file, 'student-cards');
      setStudentCardPreview(url);
      onShowToast('모바일 학생증 이미지가 확인되었습니다.');
    } catch {
      onShowToast('이미지 업로드 중 오류가 발생했습니다.');
    } finally {
      setUploadingCard(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!/^\d{6,10}$/.test(studentId.trim())) {
      onShowToast('학번을 확인해 주세요.');
      return;
    }
    if (authTab === 'webmail') {
      if (!codeSent) {
        onShowToast('먼저 인증번호 받기를 눌러 주세요.');
        return;
      }
      if (otpCode.trim() !== '482910') {
        onShowToast('인증번호가 일치하지 않습니다. (테스트 번호: 482910)');
        return;
      }
    } else if (!studentCardPreview) {
      onShowToast('모바일 학생증 캡처 이미지를 첨부해 주세요.');
      return;
    }

    setSubmitting(true);
    try {
      await onCompleteAuth({
        studentId: studentId.trim(),
        name: name.trim() || '김인하',
        department,
        authMethod: authTab,
        studentCardUrl: studentCardPreview,
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F5F6FA] flex flex-col justify-between px-4 pt-5 pb-6">
      <div className="space-y-4">
        {/* Top Brand Row */}
        <header className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#4B45E5] flex items-center justify-center shadow-[0_4px_12px_rgba(75,69,229,0.28)] shrink-0">
              <CarFront className="w-5 h-5 text-white" />
            </div>
            <span className="text-[20px] font-extrabold tracking-tight text-[#111827] whitespace-nowrap">
              InhaTC N/1
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            <span className="inline-flex items-center gap-1 bg-[#EEF0FF] text-[#4B45E5] px-2.5 py-1.5 rounded-full text-[11px] font-bold whitespace-nowrap">
              <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
              인하공전 재학생 전용 카풀
            </span>
            <button
              type="button"
              onClick={onOpenSettings}
              title="Supabase DB 연결 설정"
              className="w-8 h-8 rounded-full bg-white border border-[#EAECEF] flex items-center justify-center text-[#6B7280] hover:text-[#4B45E5] transition-colors shrink-0"
            >
              <Database className="w-3.5 h-3.5" />
            </button>
          </div>
        </header>

        {/* Value Prop & Social Proof Card */}
        <section className="bg-white rounded-[20px] border border-[#EAECEF] p-4 shadow-[0_2px_10px_rgba(17,24,39,0.03)]">
          <div className="flex items-center justify-between gap-2 mb-3">
            <span className="text-[14px] font-bold text-[#374151]">주안역 → 인하공전</span>
            <span className="bg-[#E6F6EC] text-[#15803D] text-[11px] font-bold px-2.5 py-1 rounded-full whitespace-nowrap">
              4인 N/1 기준 75% 절약
            </span>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div className="bg-[#F2F4F8] rounded-xl p-3.5">
              <p className="text-[11px] font-semibold text-[#6B7280]">혼자 타면</p>
              <p className="text-[20px] font-extrabold text-[#4B5563] line-through tabular-nums mt-0.5">
                6,800원
              </p>
            </div>
            <div className="bg-white border-[1.5px] border-[#4B45E5] rounded-xl p-3.5">
              <p className="text-[11px] font-bold text-[#4B45E5]">같이 타면</p>
              <p className="text-[20px] font-extrabold text-[#4B45E5] tabular-nums mt-0.5">
                1,700원
              </p>
            </div>
          </div>

          <div className="mt-3 bg-[#F4F6FA] rounded-xl px-3.5 py-2.5 flex items-start gap-2.5">
            <Users className="w-4 h-4 text-[#4B45E5] shrink-0 mt-0.5" />
            <p className="text-[12px] text-[#374151] leading-snug font-medium">
              오늘 등교길 <span className="text-[#4B45E5] font-bold tabular-nums">128명</span>의
              인하공전 학우가 평균{' '}
              <span className="text-[#4B45E5] font-bold tabular-nums">4,900원</span>을 절약했어요
            </p>
          </div>
        </section>

        {/* Auth Method Tabs */}
        <div className="bg-[#ECEEF3] p-1 rounded-2xl grid grid-cols-2 gap-1">
          <button
            type="button"
            onClick={() => setAuthTab('webmail')}
            className={`py-2.5 px-2 rounded-xl text-[12.5px] font-bold transition-all whitespace-nowrap ${
              authTab === 'webmail'
                ? 'bg-[#4B45E5] text-white shadow-sm'
                : 'text-[#4B5563] hover:text-[#111827]'
            }`}
          >
            웹메일(@itc.ac.kr) 1분 인증
          </button>
          <button
            type="button"
            onClick={() => setAuthTab('student_card')}
            className={`py-2.5 px-2 rounded-xl text-[12.5px] font-bold transition-all whitespace-nowrap ${
              authTab === 'student_card'
                ? 'bg-[#4B45E5] text-white shadow-sm'
                : 'text-[#4B5563] hover:text-[#111827]'
            }`}
          >
            모바일 학생증 인증
          </button>
        </div>

        {/* Auth Form Card */}
        <form
          id="onboarding-auth-form"
          onSubmit={handleSubmit}
          className="bg-white rounded-[20px] border border-[#EAECEF] p-4 space-y-3.5 shadow-[0_2px_10px_rgba(17,24,39,0.03)]"
        >
          {authTab === 'webmail' ? (
            <>
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-[13px] font-bold text-[#111827]">인하공전 웹메일</label>
                  <button
                    type="button"
                    onClick={() => setShowProfileFields((v) => !v)}
                    className="text-[11px] font-semibold text-[#4B45E5] hover:underline"
                  >
                    {showProfileFields ? '학과/이름 접기' : '이름·학과 변경'}
                  </button>
                </div>
                <div className="flex items-center gap-2">
                  <div className="flex-1 flex items-center bg-[#F9FAFB] border border-[#E5E7EB] focus-within:border-[#4B45E5] rounded-xl px-3 h-11 transition-colors">
                    <input
                      type="text"
                      inputMode="numeric"
                      value={studentId}
                      onChange={(e) => setStudentId(e.target.value.replace(/[^0-9]/g, ''))}
                      placeholder="202445012"
                      className="w-full bg-transparent text-[14px] font-semibold text-[#111827] outline-none tabular-nums"
                    />
                    <span className="text-[13px] text-[#6B7280] font-medium shrink-0 select-none">
                      @itc.ac.kr
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={handleSendCode}
                    className="bg-[#EEF0FF] hover:bg-[#E2E5FF] text-[#4B45E5] font-bold text-[12.5px] px-3.5 h-11 rounded-xl whitespace-nowrap shrink-0 transition-colors"
                  >
                    인증번호 받기
                  </button>
                </div>
              </div>

              {showProfileFields && (
                <div className="grid grid-cols-2 gap-2 pt-0.5">
                  <div>
                    <label className="block text-[11px] font-semibold text-[#6B7280] mb-1">
                      이름
                    </label>
                    <input
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      className="w-full h-10 bg-[#F9FAFB] border border-[#E5E7EB] rounded-xl px-3 text-[13px] font-medium outline-none focus:border-[#4B45E5]"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-[#6B7280] mb-1">
                      학과
                    </label>
                    <select
                      value={department}
                      onChange={(e) => setDepartment(e.target.value)}
                      className="w-full h-10 bg-[#F9FAFB] border border-[#E5E7EB] rounded-xl px-2 text-[13px] font-medium outline-none focus:border-[#4B45E5]"
                    >
                      {DEPARTMENTS.map((dept) => (
                        <option key={dept} value={dept}>
                          {dept}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              )}

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-[13px] font-bold text-[#111827]">인증번호 6자리</label>
                  <span className="text-[13px] font-bold font-mono tabular-nums text-[#991B1B]">
                    {codeSent ? formatTimer(secondsLeft) : '03:00'}
                  </span>
                </div>
                <div className="flex items-center bg-[#F9FAFB] border border-[#E5E7EB] focus-within:border-[#4B45E5] rounded-xl px-3 h-11 gap-2 transition-colors">
                  <Hash className="w-4 h-4 text-[#6B7280] shrink-0" />
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    value={otpCode}
                    onChange={(e) => setOtpCode(e.target.value.replace(/[^0-9]/g, ''))}
                    placeholder="482910"
                    className="w-full bg-transparent text-[15px] font-bold tracking-[0.22em] text-[#111827] outline-none font-mono tabular-nums"
                  />
                  <button
                    type="button"
                    onClick={() => setOtpCode('482910')}
                    className="text-[11px] font-semibold text-[#4B45E5] bg-[#EEF0FF] px-2 py-0.5 rounded-md whitespace-nowrap shrink-0"
                  >
                    자동입력
                  </button>
                </div>
              </div>
            </>
          ) : (
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[12px] font-bold text-[#111827] mb-1">학번</label>
                  <input
                    type="text"
                    inputMode="numeric"
                    value={studentId}
                    onChange={(e) => setStudentId(e.target.value.replace(/[^0-9]/g, ''))}
                    className="w-full h-10 bg-[#F9FAFB] border border-[#E5E7EB] rounded-xl px-3 text-[13px] font-semibold outline-none focus:border-[#4B45E5] tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-[12px] font-bold text-[#111827] mb-1">이름</label>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full h-10 bg-[#F9FAFB] border border-[#E5E7EB] rounded-xl px-3 text-[13px] font-semibold outline-none focus:border-[#4B45E5]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[12px] font-bold text-[#111827] mb-1">학과</label>
                <select
                  value={department}
                  onChange={(e) => setDepartment(e.target.value)}
                  className="w-full h-10 bg-[#F9FAFB] border border-[#E5E7EB] rounded-xl px-3 text-[13px] font-medium outline-none focus:border-[#4B45E5]"
                >
                  {DEPARTMENTS.map((dept) => (
                    <option key={dept} value={dept}>
                      {dept}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[12px] font-bold text-[#111827] mb-1.5">
                  모바일 학생증 캡처 업로드
                </label>
                <label className="flex flex-col items-center justify-center border border-dashed border-[#C7D2FE] bg-[#F8F9FF] rounded-xl py-4 px-3 cursor-pointer hover:bg-[#EEF0FF] transition-colors">
                  {studentCardPreview ? (
                    <div className="flex items-center gap-2 text-[#15803D] font-bold text-[13px]">
                      <CheckCircle2 className="w-4 h-4" />
                      모바일 학생증 업로드 완료 (다시 선택)
                    </div>
                  ) : (
                    <>
                      <Upload className="w-5 h-5 text-[#4B45E5] mb-1" />
                      <span className="text-[12.5px] font-bold text-[#4B45E5]">
                        {uploadingCard ? '업로드 중...' : '학생증 이미지 선택하기'}
                      </span>
                      <span className="text-[11px] text-[#6B7280] mt-0.5">
                        인하공전 스마트캠퍼스 앱 캡처 권장
                      </span>
                    </>
                  )}
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleCardUpload}
                    className="hidden"
                  />
                </label>
              </div>
            </div>
          )}

          {/* Security notice */}
          <div className="bg-[#F4F6FA] rounded-xl p-3 flex items-start gap-2.5">
            <Lock className="w-4 h-4 text-[#6B7280] shrink-0 mt-0.5" />
            <p className="text-[12px] text-[#4B5563] leading-relaxed">
              학교 비밀번호는 수집하지 않으며, 인하공전 재학생 외 외부인은 절대 가입할 수 없습니다.
            </p>
          </div>
        </form>
      </div>

      {/* Bottom Sticky Primary CTA */}
      <div className="pt-4 space-y-2">
        <button
          type="submit"
          form="onboarding-auth-form"
          disabled={submitting}
          className="w-full h-[52px] rounded-2xl bg-[#4B45E5] hover:bg-[#403AC9] active:scale-[0.99] text-white font-bold text-[15px] shadow-[0_6px_18px_rgba(75,69,229,0.28)] transition-all disabled:opacity-60"
        >
          {submitting ? '재학생 인증 확인 중...' : '인증하고 카풀 시작하기'}
        </button>
        {dbMode !== 'live' && (
          <p className="text-center text-[11px] text-[#6B7280]">
            상단 DB 아이콘에서 Supabase 연결 상태를 확인하거나 테이블 SQL을 복사할 수 있습니다.
          </p>
        )}
      </div>
    </div>
  );
};

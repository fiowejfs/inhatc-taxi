import React, { useEffect, useState } from 'react';
import { Calculator, Copy, CreditCard, Wallet } from 'lucide-react';
import type { CarpoolRoom, Profile, Settlement, SettlementStatus } from '../types/carpool';

interface SettlementScreenProps {
  room: CarpoolRoom | null;
  currentUser: Profile;
  settlements: Settlement[];
  onUpdateFare: (roomId: string, totalFare: number, passengerCount: number) => Promise<void>;
  onUpdateSettlementStatus: (
    roomId: string,
    settlementId: string,
    nextStatus: SettlementStatus
  ) => Promise<void>;
  onOpenReviewModal: () => void;
  onGoToHome: () => void;
  onShowToast: (msg: string) => void;
}

export const SettlementScreen: React.FC<SettlementScreenProps> = ({
  room,
  currentUser,
  settlements,
  onUpdateFare,
  onUpdateSettlementStatus,
  onOpenReviewModal,
  onGoToHome,
  onShowToast,
}) => {
  const [fareInput, setFareInput] = useState<string>(
    String(room?.estimated_total_fare || 6800)
  );

  useEffect(() => {
    if (room) {
      setFareInput(String(room.estimated_total_fare));
    }
  }, [room?.id, room?.estimated_total_fare]);

  if (!room) {
    return (
      <div className="px-4 pt-12 pb-28 text-center">
        <div className="bg-white rounded-[20px] border border-[#EAECEF] p-8 space-y-3">
          <p className="text-[16px] font-extrabold text-[#111827]">정산할 합승 내역이 없어요</p>
          <p className="text-[13px] text-[#6B7280]">
            합승 대기실에서 탑승을 완료한 뒤 택시비 N빵 정산을 진행할 수 있습니다.
          </p>
          <button
            type="button"
            onClick={onGoToHome}
            className="mt-2 inline-flex items-center justify-center bg-[#4B45E5] text-white font-bold text-[14px] px-5 py-2.5 rounded-xl"
          >
            홈으로 이동
          </button>
        </div>
      </div>
    );
  }

  const numericFare = Math.max(0, Number(fareInput.replace(/[^0-9]/g, '')) || 0);
  // In the mockup, 4 riders (host + 3 passengers) or actual participants count
  const passengerCount = Math.max(room.participants.length, settlements.length + 1, 1);
  const perPerson = Math.round(numericFare / passengerCount / 10) * 10;

  const hostProfile = room.host || room.participants.find((p) => p.is_host)?.profile;
  const hostName = hostProfile?.name || '김인하';
  const hostBank = hostProfile?.bank_name || '카카오뱅크';
  const hostAccount = hostProfile?.account_number || '3333-01-2345678';
  const isHost = room.host_id === currentUser.id;

  const shortDeparture = room.departure
    .replace(' 1번 출구', '')
    .replace(' 2번 출구', '')
    .replace(' 5번 출구', '');

  const handleFareCommit = async () => {
    await onUpdateFare(room.id, numericFare, passengerCount);
  };

  const handleCopyAccount = async () => {
    const textToCopy = `${hostBank} ${hostAccount} (${hostName})`;
    try {
      await navigator.clipboard.writeText(textToCopy);
      onShowToast(`계좌번호가 복사되었어요 (${textToCopy})`);
    } catch {
      onShowToast(`계좌: ${textToCopy}`);
    }
  };

  const handleQuickPay = async (provider: '토스' | '카카오페이') => {
    try {
      await navigator.clipboard.writeText(hostAccount);
    } catch {
      // ignore clipboard fallback
    }
    const mySettlement = settlements.find((s) => s.payer_id === currentUser.id);
    if (mySettlement && mySettlement.status === 'pending') {
      await onUpdateSettlementStatus(room.id, mySettlement.id, 'requested');
    }
    onShowToast(
      `${provider} 송금 안내: ${hostBank} ${hostAccount}로 ${perPerson.toLocaleString()}원 송금 후 확인 요청되었어요.`
    );
  };

  return (
    <div className="px-4 pt-4 pb-24 space-y-3.5">
      {/* Header */}
      <header className="flex items-center justify-between gap-2">
        <h1 className="text-[20px] font-extrabold tracking-tight text-[#111827] whitespace-nowrap">
          택시비 N빵 정산
        </h1>
        <span className="bg-[#EEF0FF] text-[#4B45E5] text-[11.5px] font-bold px-2.5 py-1 rounded-full whitespace-nowrap truncate max-w-[205px]">
          {shortDeparture} → {room.arrival} · {passengerCount}명 탑승
        </span>
      </header>

      {/* Card 1: Total Taxi Fare Input */}
      <section className="bg-white rounded-[20px] border border-[#EAECEF] p-4 shadow-[0_2px_10px_rgba(17,24,39,0.03)]">
        <label className="block text-[12.5px] font-bold text-[#4B5563] mb-2">
          미터기에 찍힌 총 택시비
        </label>
        <div className="flex items-center bg-[#F9FAFB] border border-[#E5E7EB] focus-within:border-[#4B45E5] rounded-2xl px-4 h-14 transition-colors">
          <input
            type="text"
            inputMode="numeric"
            value={numericFare.toLocaleString()}
            onChange={(e) => setFareInput(e.target.value.replace(/[^0-9]/g, ''))}
            onBlur={handleFareCommit}
            className="w-full bg-transparent text-[26px] font-extrabold text-[#111827] outline-none tabular-nums"
          />
          <span className="text-[16px] font-bold text-[#4B5563] shrink-0">원</span>
        </div>
      </section>

      {/* Card 2: Per Person Calculation Highlight */}
      <section className="bg-[#EEF0FF] border-[1.5px] border-[#4B45E5] rounded-[20px] p-4 flex items-center justify-between gap-3">
        <div>
          <p className="text-[12.5px] font-bold text-[#312E81] tabular-nums">
            총 {numericFare.toLocaleString()}원 ÷ 실제 탑승 {passengerCount}명
          </p>
          <p className="text-[26px] font-extrabold text-[#4B45E5] tabular-nums mt-0.5">
            1인당 {perPerson.toLocaleString()}원
          </p>
        </div>
        <button
          type="button"
          onClick={async () => {
            await handleFareCommit();
            onShowToast(`1인당 ${perPerson.toLocaleString()}원으로 정산 금액을 계산했어요.`);
          }}
          aria-label="N빵 재계산"
          className="w-10 h-10 rounded-xl bg-[#4B45E5] text-white flex items-center justify-center shrink-0 shadow-sm hover:bg-[#403AC9] transition-colors"
        >
          <Calculator className="w-5 h-5" />
        </button>
      </section>

      {/* Card 3: Host Settlement Account */}
      <section className="bg-white rounded-[20px] border border-[#EAECEF] p-4 shadow-[0_2px_10px_rgba(17,24,39,0.03)] space-y-3">
        <div className="flex items-start justify-between gap-2">
          <div>
            <p className="text-[12px] font-semibold text-[#6B7280]">방장 정산 계좌</p>
            <p className="text-[14.5px] font-extrabold text-[#111827] mt-1 leading-snug tabular-nums">
              {hostBank} · {hostAccount} · 예금주 {hostName}
            </p>
          </div>
          <button
            type="button"
            onClick={handleCopyAccount}
            className="inline-flex items-center gap-1 bg-[#F3F4F6] hover:bg-[#E5E7EB] border border-[#E5E7EB] text-[#374151] text-[12px] font-bold px-2.5 py-1.5 rounded-xl whitespace-nowrap shrink-0 transition-colors"
          >
            <Copy className="w-3.5 h-3.5" />
            계좌번호 복사
          </button>
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={() => handleQuickPay('토스')}
            className="h-11 rounded-xl bg-white border border-[#E5E7EB] hover:border-[#4B45E5] text-[13px] font-bold text-[#111827] flex items-center justify-center gap-1.5 transition-colors"
          >
            <Wallet className="w-4 h-4 text-[#4B45E5]" />
            토스 송금
          </button>
          <button
            type="button"
            onClick={() => handleQuickPay('카카오페이')}
            className="h-11 rounded-xl bg-white border border-[#E5E7EB] hover:border-[#4B45E5] text-[13px] font-bold text-[#111827] flex items-center justify-center gap-1.5 transition-colors"
          >
            <CreditCard className="w-4 h-4 text-[#4B45E5]" />
            카카오페이 송금
          </button>
        </div>
      </section>

      {/* Card 4: Settlement Checklist */}
      <section className="bg-white rounded-[20px] border border-[#EAECEF] p-4 shadow-[0_2px_10px_rgba(17,24,39,0.03)]">
        <h2 className="text-[14.5px] font-extrabold text-[#111827] mb-3">정산 완료 체크리스트</h2>

        {settlements.length === 0 ? (
          <p className="text-[13px] text-[#6B7280] py-2">
            아직 추가 탑승자가 없어요. 탑승자가 참여하면 정산 체크리스트가 자동으로 생성됩니다.
          </p>
        ) : (
          <div className="divide-y divide-[#F3F4F6]">
            {settlements.map((item) => {
              const payerName = item.payer?.name || '학우';
              const isMe = item.payer_id === currentUser.id;

              return (
                <div
                  key={item.id}
                  className="py-3 first:pt-1 last:pb-1 flex items-center justify-between gap-2"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="text-[14px] font-bold text-[#111827] whitespace-nowrap">
                      {payerName}
                    </span>
                    {item.status === 'requested' && (
                      <span className="text-[12px] text-[#6B7280] font-medium truncate">
                        송금 완료 요청됨
                      </span>
                    )}
                  </div>

                  {item.status === 'confirmed' && (
                    <span className="bg-[#E6F6EC] text-[#15803D] text-[12px] font-bold px-3 py-1 rounded-full whitespace-nowrap">
                      송금 완료 확인됨
                    </span>
                  )}

                  {item.status === 'pending' && (
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() =>
                          onUpdateSettlementStatus(room.id, item.id, 'requested')
                        }
                        className="bg-[#EEF0FF] hover:bg-[#E0E4FF] text-[#4B45E5] text-[12px] font-bold px-2.5 py-1.5 rounded-full whitespace-nowrap transition-colors"
                      >
                        송금 완료 요청
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          if (!isHost && !isMe) {
                            onShowToast('방장이 입금을 확인하면 완료 처리됩니다.');
                          }
                          onUpdateSettlementStatus(room.id, item.id, 'confirmed');
                        }}
                        className="bg-[#F1F3F5] hover:bg-[#E5E7EB] text-[#4B5563] text-[12px] font-bold px-2.5 py-1.5 rounded-full whitespace-nowrap transition-colors"
                      >
                        입금 확인
                      </button>
                    </div>
                  )}

                  {item.status === 'requested' && (
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateSettlementStatus(room.id, item.id, 'confirmed')
                      }
                      className="bg-[#4B45E5] hover:bg-[#403AC9] text-white text-[12px] font-bold px-3.5 py-1.5 rounded-full whitespace-nowrap transition-colors"
                    >
                      확인하기
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Bottom Primary CTA */}
      <button
        type="button"
        onClick={onOpenReviewModal}
        className="w-full h-12 rounded-2xl bg-[#4B45E5] hover:bg-[#403AC9] active:scale-[0.99] text-white font-bold text-[15px] shadow-[0_6px_18px_rgba(75,69,229,0.26)] transition-all"
      >
        탑승 종료 및 매너 평가하기
      </button>
    </div>
  );
};

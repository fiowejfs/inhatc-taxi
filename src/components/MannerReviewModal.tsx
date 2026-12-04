import React, { useState } from 'react';
import { Star, X } from 'lucide-react';
import type { CarpoolRoom, Profile } from '../types/carpool';

interface MannerReviewModalProps {
  isOpen: boolean;
  room: CarpoolRoom | null;
  currentUser: Profile;
  onClose: () => void;
  onSubmitReviews: (
    ratings: Array<{ targetId: string; rating: number; comment: string }>
  ) => Promise<void>;
}

export const MannerReviewModal: React.FC<MannerReviewModalProps> = ({
  isOpen,
  room,
  currentUser,
  onClose,
  onSubmitReviews,
}) => {
  const peers = (room?.participants || []).filter((p) => p.user_id !== currentUser.id);
  const [scores, setScores] = useState<Record<string, number>>({});
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (!isOpen || !room) return null;

  const handleConfirm = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const payload = peers.map((p) => ({
        targetId: p.user_id,
        rating: scores[p.user_id] ?? 5,
        comment: comment.trim() || '시간 약속과 정산이 빨라서 좋았어요!',
      }));
      await onSubmitReviews(payload);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/45 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-[430px] bg-white rounded-t-[28px] sm:rounded-[28px] p-5 space-y-4 shadow-2xl"
      >
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-[18px] font-extrabold text-[#111827]">탑승 매너 평가하기</h2>
            <p className="text-[12px] text-[#6B7280] mt-0.5">
              {room.departure} → {room.arrival}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-[#F3F4F6] flex items-center justify-center"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleConfirm} className="space-y-4">
          {peers.length === 0 ? (
            <p className="text-[13px] text-[#6B7280] bg-[#F4F6FA] rounded-xl p-3">
              동승 학우 없이 단독 종료됩니다.
            </p>
          ) : (
            <div className="space-y-2.5">
              {peers.map((peer) => {
                const name = peer.profile?.name || '학우';
                const currentScore = scores[peer.user_id] ?? 5;
                return (
                  <div
                    key={peer.id}
                    className="flex items-center justify-between bg-[#F9FAFB] border border-[#EAECEF] rounded-2xl px-3.5 py-2.5"
                  >
                    <div>
                      <p className="text-[14px] font-bold text-[#111827]">{name}</p>
                      <p className="text-[11.5px] text-[#6B7280]">
                        {peer.profile?.department || '인하공전'}
                      </p>
                    </div>
                    <div className="flex items-center gap-1">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <button
                          key={star}
                          type="button"
                          onClick={() =>
                            setScores((prev) => ({ ...prev, [peer.user_id]: star }))
                          }
                          className="p-0.5"
                        >
                          <Star
                            className={`w-5 h-5 ${
                              star <= currentScore
                                ? 'text-[#4B45E5] fill-[#4B45E5]'
                                : 'text-[#D1D5DB]'
                            }`}
                          />
                        </button>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          <div>
            <label className="block text-[12px] font-bold text-[#374151] mb-1.5">
              한줄 매너 코멘트 (선택)
            </label>
            <input
              type="text"
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="예: 정산도 빠르고 시간 약속을 잘 지켜주셨어요!"
              className="w-full h-11 bg-[#F9FAFB] border border-[#E5E7EB] focus:border-[#4B45E5] rounded-xl px-3.5 text-[13px] outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full h-12 rounded-2xl bg-[#4B45E5] hover:bg-[#403AC9] text-white font-bold text-[15px] shadow-[0_6px_18px_rgba(75,69,229,0.26)] transition-all disabled:opacity-60"
          >
            {submitting ? '평가 반영 중...' : '매너 온도 반영하고 탑승 완료'}
          </button>
        </form>
      </div>
    </div>
  );
};

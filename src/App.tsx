/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { BottomNav } from './components/BottomNav';
import { CreateRoomModal } from './components/CreateRoomModal';
import { HomeScreen } from './components/HomeScreen';
import { MannerReviewModal } from './components/MannerReviewModal';
import { OnboardingScreen } from './components/OnboardingScreen';
import { ProfileScreen } from './components/ProfileScreen';
import { SettlementScreen } from './components/SettlementScreen';
import { SupabaseSettingsModal } from './components/SupabaseSettingsModal';
import { WaitingChatScreen } from './components/WaitingChatScreen';
import {
  authenticateOrCreateProfile,
  createCarpoolRoom,
  fetchAllProfiles,
  fetchMessages,
  fetchOrInitSettlements,
  fetchProfileById,
  fetchRideHistory,
  fetchRooms,
  getSavedCurrentUserId,
  joinCarpoolRoom,
  leaveCarpoolRoom,
  resetLocalDemoStore,
  saveCurrentUserId,
  sendChatMessage,
  submitMannerReviewsAndCompleteRoom,
  subscribeToCarpoolUpdates,
  toggleArrivalStatus,
  toggleRoomClosedStatus,
  updateProfileBankAccount,
  updateSettlementFare,
  updateSettlementStatus,
} from './lib/carpoolService';
import { probeSupabaseConnection } from './lib/supabase';
import type {
  ActiveTab,
  CarpoolRoom,
  ChatMessage,
  DbConnectionMode,
  Direction,
  Profile,
  RideHistoryItem,
  RoomStatus,
  Settlement,
  SettlementStatus,
} from './types/carpool';

export default function App() {
  const [dbMode, setDbMode] = useState<DbConnectionMode>('checking');
  const [dbMessage, setDbMessage] = useState('연결 상태 확인 중...');
  const [missingTables, setMissingTables] = useState<string[]>([]);

  const [currentUser, setCurrentUser] = useState<Profile | null>(null);
  const [allProfiles, setAllProfiles] = useState<Profile[]>([]);
  const [rooms, setRooms] = useState<CarpoolRoom[]>([]);
  const [activeRoomId, setActiveRoomId] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [settlements, setSettlements] = useState<Settlement[]>([]);
  const [history, setHistory] = useState<RideHistoryItem[]>(() => fetchRideHistory());

  const [activeTab, setActiveTab] = useState<ActiveTab>('home');
  const [direction, setDirection] = useState<Direction>('to_school');
  const [unreadCount, setUnreadCount] = useState(0);

  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isReviewOpen, setIsReviewOpen] = useState(false);

  const [toast, setToast] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const prevMessageCountRef = useRef<number>(0);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
    }, 3000);
  }, []);

  const activeRoom = useMemo(() => {
    if (activeRoomId) {
      const found = rooms.find((r) => r.id === activeRoomId);
      if (found) return found;
    }
    if (currentUser) {
      const joined = rooms.find((r) =>
        r.participants.some((p) => p.user_id === currentUser.id)
      );
      if (joined) return joined;
    }
    return rooms[0] || null;
  }, [rooms, activeRoomId, currentUser]);

  const loadAllData = useCallback(
    async (mode: DbConnectionMode, userId?: string | null, roomIdToLoad?: string | null) => {
      const [fetchedRooms, fetchedProfiles] = await Promise.all([
        fetchRooms(mode),
        fetchAllProfiles(mode),
      ]);
      setRooms(fetchedRooms);
      setAllProfiles(fetchedProfiles);
      setHistory(fetchRideHistory());

      const targetUserId = userId ?? currentUser?.id ?? getSavedCurrentUserId();
      if (targetUserId) {
        const refreshedUser = await fetchProfileById(mode, targetUserId);
        if (refreshedUser) {
          setCurrentUser(refreshedUser);
        }
      }

      const resolvedRoomId =
        roomIdToLoad ||
        fetchedRooms.find((r) =>
          targetUserId ? r.participants.some((p) => p.user_id === targetUserId) : false
        )?.id ||
        fetchedRooms[0]?.id ||
        null;

      if (resolvedRoomId) {
        const msgs = await fetchMessages(mode, resolvedRoomId);
        setMessages((prev) => {
          if (
            prevMessageCountRef.current > 0 &&
            msgs.length > prevMessageCountRef.current &&
            activeTab !== 'waiting_chat'
          ) {
            setUnreadCount((u) => u + (msgs.length - prevMessageCountRef.current));
          }
          prevMessageCountRef.current = msgs.length;
          return msgs;
        });

        const targetRoom = fetchedRooms.find((r) => r.id === resolvedRoomId);
        if (targetRoom) {
          const stmts = await fetchOrInitSettlements(mode, targetRoom);
          setSettlements(stmts);
        }
      }
    },
    [activeTab, currentUser?.id]
  );

  const checkAndInit = useCallback(async () => {
    const probe = await probeSupabaseConnection();
    setDbMode(probe.mode);
    setDbMessage(probe.message);
    setMissingTables(probe.missingTables);

    const savedId = getSavedCurrentUserId();
    await loadAllData(probe.mode, savedId, activeRoomId);
  }, [activeRoomId, loadAllData]);

  useEffect(() => {
    checkAndInit();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (dbMode === 'checking') return;
    const unsubscribe = subscribeToCarpoolUpdates(dbMode, activeRoom?.id || null, () => {
      loadAllData(dbMode, currentUser?.id, activeRoom?.id);
    });
    return unsubscribe;
  }, [dbMode, activeRoom?.id, currentUser?.id, loadAllData]);

  useEffect(() => {
    if (!activeRoom || dbMode === 'checking') return;
    (async () => {
      const [msgs, stmts] = await Promise.all([
        fetchMessages(dbMode, activeRoom.id),
        fetchOrInitSettlements(dbMode, activeRoom),
      ]);
      prevMessageCountRef.current = msgs.length;
      setMessages(msgs);
      setSettlements(stmts);
    })();
  }, [activeRoom?.id, dbMode]);

  const handleCompleteAuth = async (payload: {
    studentId: string;
    name: string;
    department: string;
    authMethod: 'webmail' | 'student_card';
    studentCardUrl?: string | null;
  }) => {
    const profile = await authenticateOrCreateProfile(dbMode, payload);
    saveCurrentUserId(profile.id);
    setCurrentUser(profile);
    await loadAllData(dbMode, profile.id, null);
    setActiveTab('home');
    showToast(`${profile.name}님, 인하공전 재학생 인증이 완료되었어요!`);
  };

  const handleSelectRoom = async (room: CarpoolRoom) => {
    if (!currentUser) return;
    const alreadyIn = room.participants.some((p) => p.user_id === currentUser.id);
    const isClosed = room.status === 'closed' || room.participants.length >= room.max_capacity;

    if (!alreadyIn && isClosed) {
      showToast('이미 정원이 마감된 합승 방이에요.');
      return;
    }

    if (!alreadyIn) {
      await joinCarpoolRoom(dbMode, room, currentUser);
      showToast('합승 대기실에 참여했어요!');
    }

    setActiveRoomId(room.id);
    setUnreadCount(0);
    setActiveTab('waiting_chat');
    await loadAllData(dbMode, currentUser.id, room.id);
  };

  const handleCreateRoom = async (payload: {
    direction: Direction;
    departure: string;
    arrival: string;
    departureTimeIso: string;
    departureLabel: string;
    maxCapacity: number;
    estimatedTotalFare: number;
    meetingMemo: string;
  }) => {
    if (!currentUser) return;
    const created = await createCarpoolRoom(dbMode, currentUser, payload);
    setIsCreateOpen(false);
    setDirection(payload.direction);
    setActiveRoomId(created.id);
    setActiveTab('waiting_chat');
    await loadAllData(dbMode, currentUser.id, created.id);
    showToast('새로운 합승 방이 개설되었어요!');
  };

  const handleToggleEarlyClose = async (roomId: string, nextStatus: RoomStatus) => {
    await toggleRoomClosedStatus(dbMode, roomId, nextStatus);
    await loadAllData(dbMode, currentUser?.id, roomId);
    showToast(
      nextStatus === 'closed' ? '모집을 조기 마감했어요.' : '모집 상태를 다시 열었어요.'
    );
  };

  const handleToggleArrival = async (roomId: string, nextArrived: boolean) => {
    if (!currentUser) return;
    await toggleArrivalStatus(dbMode, roomId, currentUser, nextArrived);
    await loadAllData(dbMode, currentUser.id, roomId);
    if (nextArrived) {
      showToast('출발지 도착 완료! 동승 학우들에게 알림이 전송되었어요.');
    }
  };

  const handleSendMessage = async (
    roomId: string,
    content: string,
    type: 'text' | 'image' = 'text',
    imageUrl?: string | null
  ) => {
    if (!currentUser) return;
    await sendChatMessage(dbMode, roomId, currentUser, content, type, imageUrl);
    await loadAllData(dbMode, currentUser.id, roomId);
  };

  const handleLeaveRoom = async (roomId: string) => {
    if (!currentUser) return;
    await leaveCarpoolRoom(dbMode, roomId, currentUser);
    setActiveRoomId(null);
    setActiveTab('home');
    await loadAllData(dbMode, currentUser.id, null);
    showToast('합승 대기실에서 나왔습니다.');
  };

  const handleUpdateFare = async (roomId: string, totalFare: number, passengerCount: number) => {
    await updateSettlementFare(dbMode, roomId, totalFare, passengerCount);
    await loadAllData(dbMode, currentUser?.id, roomId);
  };

  const handleUpdateSettlementStatus = async (
    roomId: string,
    settlementId: string,
    nextStatus: SettlementStatus
  ) => {
    await updateSettlementStatus(dbMode, roomId, settlementId, nextStatus);
    await loadAllData(dbMode, currentUser?.id, roomId);
    if (nextStatus === 'requested') {
      showToast('방장에게 송금 확인을 요청했어요.');
    } else if (nextStatus === 'confirmed') {
      showToast('송금 완료가 확인되었어요!');
    }
  };

  const handleUpdateBank = async (bankName: string, accountNumber: string) => {
    if (!currentUser) return;
    const updated = await updateProfileBankAccount(
      dbMode,
      currentUser.id,
      bankName,
      accountNumber
    );
    if (updated) setCurrentUser(updated);
    await loadAllData(dbMode, currentUser.id, activeRoom?.id);
    showToast('주거래 정산 계좌가 저장되었어요.');
  };

  const handleSubmitReviews = async (
    ratings: Array<{ targetId: string; rating: number; comment: string }>
  ) => {
    if (!currentUser || !activeRoom) return;
    await submitMannerReviewsAndCompleteRoom(dbMode, activeRoom, currentUser.id, ratings);
    setIsReviewOpen(false);
    setActiveRoomId(null);
    setActiveTab('profile');
    await loadAllData(dbMode, currentUser.id, null);
    showToast('탑승 종료 및 매너 평가가 완료되었어요! (+0.2°C)');
  };

  const handleSwitchProfile = async (profile: Profile) => {
    saveCurrentUserId(profile.id);
    setCurrentUser(profile);
    await loadAllData(dbMode, profile.id, activeRoom?.id);
    showToast(`${profile.name} (${profile.department}) 계정으로 전환했어요.`);
  };

  const handleResetDemo = async () => {
    resetLocalDemoStore();
    await loadAllData(dbMode, currentUser?.id, null);
    showToast('초기 카풀 방 데이터를 복원했어요.');
  };

  const handleLogout = () => {
    saveCurrentUserId(null);
    setCurrentUser(null);
    setActiveRoomId(null);
    setActiveTab('home');
    showToast('로그아웃되었습니다.');
  };

  return (
    <div className="min-h-screen bg-[#E5E8EF]">
      <div className="max-w-[430px] mx-auto min-h-screen bg-[#F5F6FA] shadow-[0_0_40px_rgba(17,24,39,0.08)] relative">
        {!currentUser ? (
          <OnboardingScreen
            dbMode={dbMode}
            onOpenSettings={() => setIsSettingsOpen(true)}
            onCompleteAuth={handleCompleteAuth}
            onShowToast={showToast}
          />
        ) : (
          <>
            {activeTab === 'home' && (
              <HomeScreen
                rooms={rooms}
                currentUser={currentUser}
                direction={direction}
                onChangeDirection={setDirection}
                onSelectRoom={handleSelectRoom}
                onOpenCreateModal={() => setIsCreateOpen(true)}
                onOpenSettings={() => setIsSettingsOpen(true)}
              />
            )}

            {activeTab === 'waiting_chat' && (
              <WaitingChatScreen
                room={activeRoom}
                currentUser={currentUser}
                messages={messages}
                onBackToHome={() => setActiveTab('home')}
                onToggleEarlyClose={handleToggleEarlyClose}
                onToggleArrival={handleToggleArrival}
                onSendMessage={handleSendMessage}
                onLeaveRoom={handleLeaveRoom}
                onGoToSettlement={() => setActiveTab('settlement')}
                onShowToast={showToast}
              />
            )}

            {activeTab === 'settlement' && (
              <SettlementScreen
                room={activeRoom}
                currentUser={currentUser}
                settlements={settlements}
                onUpdateFare={handleUpdateFare}
                onUpdateSettlementStatus={handleUpdateSettlementStatus}
                onOpenReviewModal={() => setIsReviewOpen(true)}
                onGoToHome={() => setActiveTab('home')}
                onShowToast={showToast}
              />
            )}

            {activeTab === 'profile' && (
              <ProfileScreen
                currentUser={currentUser}
                history={history}
                onUpdateBank={handleUpdateBank}
                onOpenSettings={() => setIsSettingsOpen(true)}
                onShowToast={showToast}
              />
            )}

            <BottomNav
              activeTab={activeTab}
              unreadCount={unreadCount}
              onSelectTab={(tab) => {
                if (tab === 'waiting_chat') setUnreadCount(0);
                setActiveTab(tab);
              }}
              onOpenCreateModal={() => setIsCreateOpen(true)}
            />
          </>
        )}

        {/* Modals */}
        <CreateRoomModal
          isOpen={isCreateOpen}
          initialDirection={direction}
          onClose={() => setIsCreateOpen(false)}
          onCreateRoom={handleCreateRoom}
        />

        <SupabaseSettingsModal
          isOpen={isSettingsOpen}
          dbMode={dbMode}
          dbMessage={dbMessage}
          missingTables={missingTables}
          profiles={allProfiles}
          currentUser={currentUser}
          onClose={() => setIsSettingsOpen(false)}
          onConfigSavedAndRetry={checkAndInit}
          onSwitchProfile={handleSwitchProfile}
          onResetDemoData={handleResetDemo}
          onLogout={handleLogout}
          onShowToast={showToast}
        />

        {currentUser && (
          <MannerReviewModal
            isOpen={isReviewOpen}
            room={activeRoom}
            currentUser={currentUser}
            onClose={() => setIsReviewOpen(false)}
            onSubmitReviews={handleSubmitReviews}
          />
        )}

        {/* Toast Notification */}
        {toast && (
          <div className="fixed top-4 left-1/2 -translate-x-1/2 z-[60] max-w-[390px] w-[calc(100%-32px)] pointer-events-none flex justify-center">
            <div className="bg-[#111827]/92 backdrop-blur-md text-white text-[12.5px] font-semibold px-4 py-2.5 rounded-full shadow-lg text-center">
              {toast}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

import { getSupabaseClient } from './supabase';
import type {
  CarpoolRoom,
  ChatMessage,
  DbConnectionMode,
  Direction,
  Profile,
  Review,
  RideHistoryItem,
  RoomParticipant,
  RoomStatus,
  Settlement,
  SettlementStatus,
} from '../types/carpool';

const LOCAL_STORE_KEY = 'inhatc_carpool_store_v1';
const CURRENT_USER_KEY = 'inhatc_current_user_id_v1';
const CHANNEL_NAME = 'inhatc-carpool-realtime-sync';

export interface LocalStoreState {
  profiles: Profile[];
  rooms: CarpoolRoom[];
  messages: Record<string, ChatMessage[]>;
  settlements: Record<string, Settlement[]>;
  reviews: Review[];
  history: RideHistoryItem[];
}

function minutesFromNowIso(minutes: number): string {
  return new Date(Date.now() + minutes * 60_000).toISOString();
}

export function formatTimeLabel(date: Date): string {
  const hh = String(date.getHours()).padStart(2, '0');
  const mm = String(date.getMinutes()).padStart(2, '0');
  return `${hh}:${mm}`;
}

export function createSeedState(): LocalStoreState {
  const now = new Date();
  const p1: Profile = {
    id: '11111111-1111-1111-1111-111111111101',
    student_id: '202445012',
    email: '202445012@itc.ac.kr',
    name: '김인하',
    department: '컴퓨터정보공학과',
    admission_year: '24학번',
    manner_temp: 38.4,
    is_verified: true,
    auth_method: 'webmail',
    bank_name: '카카오뱅크',
    account_number: '3333-01-2345678',
    no_show_count: 0,
    created_at: now.toISOString(),
  };
  const p2: Profile = {
    id: '11111111-1111-1111-1111-111111111102',
    student_id: '202411008',
    email: '202411008@itc.ac.kr',
    name: '박공전',
    department: '항공기계과',
    admission_year: '24학번',
    manner_temp: 37.4,
    is_verified: true,
    auth_method: 'webmail',
    bank_name: '토스뱅크',
    account_number: '1000-2910-4829',
    no_show_count: 0,
    created_at: now.toISOString(),
  };
  const p3: Profile = {
    id: '11111111-1111-1111-1111-111111111103',
    student_id: '202322041',
    email: '202322041@itc.ac.kr',
    name: '이인하',
    department: '기계공학과',
    admission_year: '23학번',
    manner_temp: 36.9,
    is_verified: true,
    auth_method: 'webmail',
    bank_name: '국민은행',
    account_number: '412002-01-981234',
    no_show_count: 0,
    created_at: now.toISOString(),
  };
  const p4: Profile = {
    id: '11111111-1111-1111-1111-111111111104',
    student_id: '202433019',
    email: '202433019@itc.ac.kr',
    name: '최미추',
    department: '항공운항과',
    admission_year: '24학번',
    manner_temp: 37.8,
    is_verified: true,
    auth_method: 'webmail',
    bank_name: '신한은행',
    account_number: '110-482-910234',
    no_show_count: 0,
    created_at: now.toISOString(),
  };

  const room1Id = '22222222-2222-2222-2222-222222222201';
  const room2Id = '22222222-2222-2222-2222-222222222202';
  const room3Id = '22222222-2222-2222-2222-222222222203';
  const room4Id = '22222222-2222-2222-2222-222222222204';

  const rooms: CarpoolRoom[] = [
    {
      id: room1Id,
      host_id: p1.id,
      direction: 'to_school',
      departure: '주안역 1번 출구',
      arrival: '인하공전 정문',
      departure_time: minutesFromNowIso(7),
      departure_label: '08:40',
      max_capacity: 4,
      estimated_total_fare: 6800,
      meeting_memo: '올리브영 앞',
      status: 'recruiting',
      created_at: now.toISOString(),
      host: p1,
      participants: [
        {
          id: 'rp-101',
          room_id: room1Id,
          user_id: p1.id,
          is_host: true,
          is_arrived: true,
          joined_at: now.toISOString(),
          profile: p1,
        },
        {
          id: 'rp-102',
          room_id: room1Id,
          user_id: p2.id,
          is_host: false,
          is_arrived: true,
          joined_at: now.toISOString(),
          profile: p2,
        },
        {
          id: 'rp-103',
          room_id: room1Id,
          user_id: p3.id,
          is_host: false,
          is_arrived: false,
          joined_at: now.toISOString(),
          profile: p3,
        },
      ],
    },
    {
      id: room2Id,
      host_id: p3.id,
      direction: 'to_school',
      departure: '제물포역 2번 출구',
      arrival: '인하공전 후문',
      departure_time: minutesFromNowIso(12),
      departure_label: '08:45',
      max_capacity: 4,
      estimated_total_fare: 5600,
      meeting_memo: '역 앞 횡단보도',
      status: 'recruiting',
      created_at: now.toISOString(),
      host: { ...p3, manner_temp: 37.5 },
      participants: [
        {
          id: 'rp-201',
          room_id: room2Id,
          user_id: p3.id,
          is_host: true,
          is_arrived: true,
          joined_at: now.toISOString(),
          profile: { ...p3, manner_temp: 37.5 },
        },
        {
          id: 'rp-202',
          room_id: room2Id,
          user_id: p4.id,
          is_host: false,
          is_arrived: false,
          joined_at: now.toISOString(),
          profile: p4,
        },
      ],
    },
    {
      id: room3Id,
      host_id: p2.id,
      direction: 'to_school',
      departure: '인하대역 5번 출구',
      arrival: '인하공전 정문',
      departure_time: minutesFromNowIso(18),
      departure_label: '08:50',
      max_capacity: 4,
      estimated_total_fare: 4800,
      meeting_memo: 'GS25 앞',
      status: 'closed',
      created_at: now.toISOString(),
      host: p2,
      participants: [
        {
          id: 'rp-301',
          room_id: room3Id,
          user_id: p2.id,
          is_host: true,
          is_arrived: true,
          joined_at: now.toISOString(),
          profile: p2,
        },
        {
          id: 'rp-302',
          room_id: room3Id,
          user_id: p1.id,
          is_host: false,
          is_arrived: true,
          joined_at: now.toISOString(),
          profile: p1,
        },
        {
          id: 'rp-303',
          room_id: room3Id,
          user_id: p3.id,
          is_host: false,
          is_arrived: true,
          joined_at: now.toISOString(),
          profile: p3,
        },
        {
          id: 'rp-304',
          room_id: room3Id,
          user_id: p4.id,
          is_host: false,
          is_arrived: true,
          joined_at: now.toISOString(),
          profile: p4,
        },
      ],
    },
    {
      id: room4Id,
      host_id: p4.id,
      direction: 'to_station',
      departure: '인하공전 정문',
      arrival: '주안역 1번 출구',
      departure_time: minutesFromNowIso(9),
      departure_label: '18:10',
      max_capacity: 4,
      estimated_total_fare: 6800,
      meeting_memo: '정문 CU 편의점 앞',
      status: 'recruiting',
      created_at: now.toISOString(),
      host: p4,
      participants: [
        {
          id: 'rp-401',
          room_id: room4Id,
          user_id: p4.id,
          is_host: true,
          is_arrived: true,
          joined_at: now.toISOString(),
          profile: p4,
        },
        {
          id: 'rp-402',
          room_id: room4Id,
          user_id: p2.id,
          is_host: false,
          is_arrived: false,
          joined_at: now.toISOString(),
          profile: p2,
        },
      ],
    },
  ];

  const messages: Record<string, ChatMessage[]> = {
    [room1Id]: [
      {
        id: 'msg-101',
        room_id: room1Id,
        sender_id: null,
        sender_name: '시스템',
        message_type: 'system',
        content: '박공전 님이 출발지에 도착했어요',
        created_at: new Date(Date.now() - 120_000).toISOString(),
      },
      {
        id: 'msg-102',
        room_id: room1Id,
        sender_id: p1.id,
        sender_name: p1.name,
        message_type: 'text',
        content: '올리브영 앞 검정 패딩입니다!',
        created_at: new Date(Date.now() - 60_000).toISOString(),
      },
    ],
    [room2Id]: [
      {
        id: 'msg-201',
        room_id: room2Id,
        sender_id: p3.id,
        sender_name: p3.name,
        message_type: 'text',
        content: '제물포역 2번 출구 나오셔서 횡단보도 쪽에 서 있어요!',
        created_at: new Date(Date.now() - 90_000).toISOString(),
      },
    ],
    [room4Id]: [
      {
        id: 'msg-401',
        room_id: room4Id,
        sender_id: p4.id,
        sender_name: p4.name,
        message_type: 'text',
        content: '정문 CU 앞에서 출발 3분 전에 택시 잡겠습니다.',
        created_at: new Date(Date.now() - 80_000).toISOString(),
      },
    ],
  };

  const settlements: Record<string, Settlement[]> = {
    [room1Id]: [
      {
        id: 'st-101',
        room_id: room1Id,
        payer_id: p2.id,
        total_fare: 6800,
        per_person_fare: 1700,
        status: 'confirmed',
        updated_at: now.toISOString(),
        payer: p2,
      },
      {
        id: 'st-102',
        room_id: room1Id,
        payer_id: p3.id,
        total_fare: 6800,
        per_person_fare: 1700,
        status: 'pending',
        updated_at: now.toISOString(),
        payer: p3,
      },
      {
        id: 'st-103',
        room_id: room1Id,
        payer_id: p4.id,
        total_fare: 6800,
        per_person_fare: 1700,
        status: 'requested',
        updated_at: now.toISOString(),
        payer: p4,
      },
    ],
  };

  const history: RideHistoryItem[] = [
    {
      id: 'hist-1',
      dateLabel: '12.04 (금) 08:40',
      route: '주안역 → 인하공전 정문',
      perPersonFare: 1700,
      statusText: '정산 완료',
    },
    {
      id: 'hist-2',
      dateLabel: '12.03 (목) 18:10',
      route: '인하공전 후문 → 인하대역',
      perPersonFare: 1500,
      statusText: '정산 완료',
    },
  ];

  return {
    profiles: [p1, p2, p3, p4],
    rooms,
    messages,
    settlements,
    reviews: [],
    history,
  };
}

function loadLocalStore(): LocalStoreState {
  try {
    const raw = localStorage.getItem(LOCAL_STORE_KEY);
    if (raw) {
      return JSON.parse(raw) as LocalStoreState;
    }
  } catch {
    // ignore
  }
  const seed = createSeedState();
  saveLocalStore(seed);
  return seed;
}

function saveLocalStore(state: LocalStoreState): void {
  try {
    localStorage.setItem(LOCAL_STORE_KEY, JSON.stringify(state));
  } catch {
    // ignore
  }
  broadcastLocalUpdate();
}

function broadcastLocalUpdate() {
  try {
    if (typeof BroadcastChannel !== 'undefined') {
      const ch = new BroadcastChannel(CHANNEL_NAME);
      ch.postMessage({ type: 'SYNC', timestamp: Date.now() });
      ch.close();
    }
  } catch {
    // ignore
  }
}

export function getSavedCurrentUserId(): string | null {
  try {
    return localStorage.getItem(CURRENT_USER_KEY);
  } catch {
    return null;
  }
}

export function saveCurrentUserId(userId: string | null): void {
  try {
    if (userId) {
      localStorage.setItem(CURRENT_USER_KEY, userId);
    } else {
      localStorage.removeItem(CURRENT_USER_KEY);
    }
  } catch {
    // ignore
  }
}

export function resetLocalDemoStore(): LocalStoreState {
  const seed = createSeedState();
  saveLocalStore(seed);
  return seed;
}

export function estimateTotalFare(departure: string, arrival: string): number {
  const pair = `${departure} ${arrival}`;
  if (pair.includes('주안역')) return 6800;
  if (pair.includes('제물포역')) return 5600;
  if (pair.includes('인하대역')) return 4800;
  return 6000;
}

export function shortenDept(dept: string): string {
  if (dept.includes('컴퓨터정보')) return '컴정과';
  if (dept.includes('항공기계')) return '항공과';
  if (dept.includes('기계공학')) return '기계과';
  if (dept.includes('항공운항')) return '항공운항';
  return dept.replace('학과', '');
}

// ===================================================================
// Unified Supabase + Local Realtime Data Operations
// ===================================================================

export async function authenticateOrCreateProfile(
  mode: DbConnectionMode,
  input: {
    studentId: string;
    name: string;
    department: string;
    authMethod: 'webmail' | 'student_card';
    studentCardUrl?: string | null;
  }
): Promise<Profile> {
  const studentId = input.studentId.trim();
  const email = `${studentId}@itc.ac.kr`;
  const admissionYear = studentId.length >= 4 ? `${studentId.slice(2, 4)}학번` : '24학번';

  if (mode === 'live') {
    const supabase = getSupabaseClient();
    const { data: existing } = await supabase
      .from('profiles')
      .select('*')
      .eq('student_id', studentId)
      .maybeSingle();

    if (existing) {
      return existing as Profile;
    }

    const { data: created, error } = await supabase
      .from('profiles')
      .insert({
        student_id: studentId,
        email,
        name: input.name.trim() || '김인하',
        department: input.department || '컴퓨터정보공학과',
        admission_year: admissionYear,
        manner_temp: 36.5,
        is_verified: true,
        auth_method: input.authMethod,
        student_card_url: input.studentCardUrl || null,
        bank_name: '카카오뱅크',
        account_number: '3333-01-2345678',
      })
      .select('*')
      .single();

    if (!error && created) {
      return created as Profile;
    }
  }

  // Fallback / synchronized local store
  const store = loadLocalStore();
  const existing = store.profiles.find((p) => p.student_id === studentId);
  if (existing) {
    saveCurrentUserId(existing.id);
    return existing;
  }

  const newProfile: Profile = {
    id: crypto.randomUUID ? crypto.randomUUID() : `user-${Date.now()}`,
    student_id: studentId,
    email,
    name: input.name.trim() || '김인하',
    department: input.department || '컴퓨터정보공학과',
    admission_year: admissionYear,
    manner_temp: 38.4,
    is_verified: true,
    auth_method: input.authMethod,
    student_card_url: input.studentCardUrl || null,
    bank_name: '카카오뱅크',
    account_number: '3333-01-2345678',
    no_show_count: 0,
    created_at: new Date().toISOString(),
  };

  store.profiles.push(newProfile);
  saveLocalStore(store);
  saveCurrentUserId(newProfile.id);
  return newProfile;
}

export async function fetchProfileById(mode: DbConnectionMode, userId: string): Promise<Profile | null> {
  if (mode === 'live') {
    const supabase = getSupabaseClient();
    const { data } = await supabase.from('profiles').select('*').eq('id', userId).maybeSingle();
    if (data) return data as Profile;
  }
  const store = loadLocalStore();
  return store.profiles.find((p) => p.id === userId) || null;
}

export async function fetchAllProfiles(mode: DbConnectionMode): Promise<Profile[]> {
  if (mode === 'live') {
    const supabase = getSupabaseClient();
    const { data } = await supabase.from('profiles').select('*').order('created_at', { ascending: true });
    if (data && data.length > 0) return data as Profile[];
  }
  return loadLocalStore().profiles;
}

export async function fetchRooms(mode: DbConnectionMode): Promise<CarpoolRoom[]> {
  if (mode === 'live') {
    const supabase = getSupabaseClient();
    const { data: roomsData, error } = await supabase
      .from('carpool_rooms')
      .select(`
        *,
        host:profiles!carpool_rooms_host_id_fkey(*),
        participants:room_participants(
          *,
          profile:profiles(*)
        )
      `)
      .neq('status', 'completed')
      .order('created_at', { ascending: false });

    if (!error && roomsData) {
      return roomsData.map((r: Record<string, unknown>) => ({
        ...(r as unknown as CarpoolRoom),
        participants: Array.isArray(r.participants) ? (r.participants as RoomParticipant[]) : [],
      }));
    }
  }

  const store = loadLocalStore();
  return store.rooms.filter((r) => r.status !== 'completed');
}

export async function createCarpoolRoom(
  mode: DbConnectionMode,
  host: Profile,
  payload: {
    direction: Direction;
    departure: string;
    arrival: string;
    departureTimeIso: string;
    departureLabel: string;
    maxCapacity: number;
    estimatedTotalFare: number;
    meetingMemo: string;
  }
): Promise<CarpoolRoom> {
  if (mode === 'live') {
    const supabase = getSupabaseClient();
    const { data: roomRow, error } = await supabase
      .from('carpool_rooms')
      .insert({
        host_id: host.id,
        direction: payload.direction,
        departure: payload.departure,
        arrival: payload.arrival,
        departure_time: payload.departureTimeIso,
        departure_label: payload.departureLabel,
        max_capacity: payload.maxCapacity,
        estimated_total_fare: payload.estimatedTotalFare,
        meeting_memo: payload.meetingMemo,
        status: 'recruiting',
      })
      .select('*')
      .single();

    if (!error && roomRow) {
      await supabase.from('room_participants').insert({
        room_id: roomRow.id,
        user_id: host.id,
        is_host: true,
        is_arrived: false,
      });

      await supabase.from('chat_messages').insert({
        room_id: roomRow.id,
        sender_id: null,
        sender_name: '시스템',
        message_type: 'system',
        content: `${host.name} 님이 합승 방을 개설했어요`,
      });

      const rooms = await fetchRooms('live');
      const created = rooms.find((r) => r.id === roomRow.id);
      if (created) return created;
    }
  }

  const store = loadLocalStore();
  const roomId = crypto.randomUUID ? crypto.randomUUID() : `room-${Date.now()}`;
  const nowIso = new Date().toISOString();

  const newRoom: CarpoolRoom = {
    id: roomId,
    host_id: host.id,
    direction: payload.direction,
    departure: payload.departure,
    arrival: payload.arrival,
    departure_time: payload.departureTimeIso,
    departure_label: payload.departureLabel,
    max_capacity: payload.maxCapacity,
    estimated_total_fare: payload.estimatedTotalFare,
    meeting_memo: payload.meetingMemo,
    status: 'recruiting',
    created_at: nowIso,
    host,
    participants: [
      {
        id: `rp-${Date.now()}`,
        room_id: roomId,
        user_id: host.id,
        is_host: true,
        is_arrived: false,
        joined_at: nowIso,
        profile: host,
      },
    ],
  };

  store.rooms.unshift(newRoom);
  store.messages[roomId] = [
    {
      id: `msg-${Date.now()}`,
      room_id: roomId,
      sender_id: null,
      sender_name: '시스템',
      message_type: 'system',
      content: `${host.name} 님이 합승 방을 개설했어요`,
      created_at: nowIso,
    },
  ];
  saveLocalStore(store);
  return newRoom;
}

export async function joinCarpoolRoom(
  mode: DbConnectionMode,
  room: CarpoolRoom,
  user: Profile
): Promise<CarpoolRoom> {
  const alreadyJoined = room.participants.some((p) => p.user_id === user.id);
  if (alreadyJoined) return room;

  if (mode === 'live') {
    const supabase = getSupabaseClient();
    const { error } = await supabase.from('room_participants').insert({
      room_id: room.id,
      user_id: user.id,
      is_host: false,
      is_arrived: false,
    });
    if (!error) {
      if (room.participants.length + 1 >= room.max_capacity) {
        await supabase.from('carpool_rooms').update({ status: 'closed' }).eq('id', room.id);
      }
      await supabase.from('chat_messages').insert({
        room_id: room.id,
        sender_id: null,
        sender_name: '시스템',
        message_type: 'system',
        content: `${user.name} 님이 합승 대기실에 입장했어요`,
      });
      const updatedRooms = await fetchRooms('live');
      const found = updatedRooms.find((r) => r.id === room.id);
      if (found) return found;
    }
  }

  const store = loadLocalStore();
  const target = store.rooms.find((r) => r.id === room.id);
  if (target && !target.participants.some((p) => p.user_id === user.id)) {
    target.participants.push({
      id: `rp-${Date.now()}`,
      room_id: room.id,
      user_id: user.id,
      is_host: false,
      is_arrived: false,
      joined_at: new Date().toISOString(),
      profile: user,
    });
    if (target.participants.length >= target.max_capacity) {
      target.status = 'closed';
    }
    store.messages[room.id] = store.messages[room.id] || [];
    store.messages[room.id].push({
      id: `msg-${Date.now()}`,
      room_id: room.id,
      sender_id: null,
      sender_name: '시스템',
      message_type: 'system',
      content: `${user.name} 님이 합승 대기실에 입장했어요`,
      created_at: new Date().toISOString(),
    });
    saveLocalStore(store);
    return target;
  }
  return room;
}

export async function leaveCarpoolRoom(
  mode: DbConnectionMode,
  roomId: string,
  user: Profile
): Promise<void> {
  if (mode === 'live') {
    const supabase = getSupabaseClient();
    await supabase.from('room_participants').delete().eq('room_id', roomId).eq('user_id', user.id);
    await supabase.from('carpool_rooms').update({ status: 'recruiting' }).eq('id', roomId);
    await supabase.from('chat_messages').insert({
      room_id: roomId,
      sender_id: null,
      sender_name: '시스템',
      message_type: 'system',
      content: `${user.name} 님이 합승 방에서 나갔어요`,
    });
    return;
  }

  const store = loadLocalStore();
  const target = store.rooms.find((r) => r.id === roomId);
  if (target) {
    target.participants = target.participants.filter((p) => p.user_id !== user.id);
    if (target.participants.length === 0) {
      store.rooms = store.rooms.filter((r) => r.id !== roomId);
    } else if (target.status === 'closed' && target.participants.length < target.max_capacity) {
      target.status = 'recruiting';
    }
    store.messages[roomId] = store.messages[roomId] || [];
    store.messages[roomId].push({
      id: `msg-${Date.now()}`,
      room_id: roomId,
      sender_id: null,
      sender_name: '시스템',
      message_type: 'system',
      content: `${user.name} 님이 합승 방에서 나갔어요`,
      created_at: new Date().toISOString(),
    });
    saveLocalStore(store);
  }
}

export async function toggleRoomClosedStatus(
  mode: DbConnectionMode,
  roomId: string,
  nextStatus: RoomStatus
): Promise<void> {
  if (mode === 'live') {
    const supabase = getSupabaseClient();
    await supabase.from('carpool_rooms').update({ status: nextStatus }).eq('id', roomId);
    return;
  }
  const store = loadLocalStore();
  const target = store.rooms.find((r) => r.id === roomId);
  if (target) {
    target.status = nextStatus;
    saveLocalStore(store);
  }
}

export async function toggleArrivalStatus(
  mode: DbConnectionMode,
  roomId: string,
  user: Profile,
  isArrived: boolean
): Promise<void> {
  if (mode === 'live') {
    const supabase = getSupabaseClient();
    await supabase
      .from('room_participants')
      .update({ is_arrived: isArrived })
      .eq('room_id', roomId)
      .eq('user_id', user.id);

    if (isArrived) {
      await supabase.from('chat_messages').insert({
        room_id: roomId,
        sender_id: null,
        sender_name: '시스템',
        message_type: 'system',
        content: `${user.name} 님이 출발지에 도착했어요`,
      });
    }
    return;
  }

  const store = loadLocalStore();
  const room = store.rooms.find((r) => r.id === roomId);
  if (room) {
    const part = room.participants.find((p) => p.user_id === user.id);
    if (part) {
      part.is_arrived = isArrived;
    }
    if (isArrived) {
      store.messages[roomId] = store.messages[roomId] || [];
      store.messages[roomId].push({
        id: `msg-${Date.now()}`,
        room_id: roomId,
        sender_id: null,
        sender_name: '시스템',
        message_type: 'system',
        content: `${user.name} 님이 출발지에 도착했어요`,
        created_at: new Date().toISOString(),
      });
    }
    saveLocalStore(store);
  }
}

export async function fetchMessages(mode: DbConnectionMode, roomId: string): Promise<ChatMessage[]> {
  if (mode === 'live') {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase
      .from('chat_messages')
      .select('*')
      .eq('room_id', roomId)
      .order('created_at', { ascending: true });
    if (!error && data) return data as ChatMessage[];
  }
  const store = loadLocalStore();
  return store.messages[roomId] || [];
}

export async function sendChatMessage(
  mode: DbConnectionMode,
  roomId: string,
  sender: Profile,
  content: string,
  messageType: 'text' | 'image' = 'text',
  imageUrl?: string | null
): Promise<ChatMessage> {
  if (mode === 'live') {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase
      .from('chat_messages')
      .insert({
        room_id: roomId,
        sender_id: sender.id,
        sender_name: sender.name,
        message_type: messageType,
        content,
        image_url: imageUrl || null,
      })
      .select('*')
      .single();
    if (!error && data) return data as ChatMessage;
  }

  const store = loadLocalStore();
  const msg: ChatMessage = {
    id: `msg-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    room_id: roomId,
    sender_id: sender.id,
    sender_name: sender.name,
    message_type: messageType,
    content,
    image_url: imageUrl || null,
    created_at: new Date().toISOString(),
  };
  store.messages[roomId] = store.messages[roomId] || [];
  store.messages[roomId].push(msg);
  saveLocalStore(store);
  return msg;
}

export async function fetchOrInitSettlements(
  mode: DbConnectionMode,
  room: CarpoolRoom
): Promise<Settlement[]> {
  const nonHostParticipants = room.participants.filter((p) => !p.is_host);
  const passengerCount = Math.max(room.participants.length, 1);
  const perPerson = Math.round(room.estimated_total_fare / passengerCount / 10) * 10;

  if (mode === 'live') {
    const supabase = getSupabaseClient();
    const { data } = await supabase
      .from('settlements')
      .select('*, payer:profiles(*)')
      .eq('room_id', room.id)
      .order('updated_at', { ascending: true });

    if (data && data.length > 0) {
      return data as Settlement[];
    }

    if (nonHostParticipants.length > 0) {
      const inserts = nonHostParticipants.map((p) => ({
        room_id: room.id,
        payer_id: p.user_id,
        total_fare: room.estimated_total_fare,
        per_person_fare: perPerson,
        status: 'pending' as SettlementStatus,
      }));
      const { data: created } = await supabase
        .from('settlements')
        .upsert(inserts, { onConflict: 'room_id,payer_id' })
        .select('*, payer:profiles(*)');
      if (created) return created as Settlement[];
    }
    return [];
  }

  const store = loadLocalStore();
  if (!store.settlements[room.id] || store.settlements[room.id].length === 0) {
    store.settlements[room.id] = nonHostParticipants.map((p) => ({
      id: `st-${room.id}-${p.user_id}`,
      room_id: room.id,
      payer_id: p.user_id,
      total_fare: room.estimated_total_fare,
      per_person_fare: perPerson,
      status: 'pending',
      updated_at: new Date().toISOString(),
      payer: p.profile,
    }));
    saveLocalStore(store);
  }
  return store.settlements[room.id];
}

export async function updateSettlementFare(
  mode: DbConnectionMode,
  roomId: string,
  totalFare: number,
  passengerCount: number
): Promise<void> {
  const perPerson = Math.round(totalFare / Math.max(passengerCount, 1) / 10) * 10;
  if (mode === 'live') {
    const supabase = getSupabaseClient();
    await supabase
      .from('settlements')
      .update({
        total_fare: totalFare,
        per_person_fare: perPerson,
        updated_at: new Date().toISOString(),
      })
      .eq('room_id', roomId);
    await supabase
      .from('carpool_rooms')
      .update({ estimated_total_fare: totalFare })
      .eq('id', roomId);
    return;
  }

  const store = loadLocalStore();
  const room = store.rooms.find((r) => r.id === roomId);
  if (room) room.estimated_total_fare = totalFare;
  if (store.settlements[roomId]) {
    store.settlements[roomId] = store.settlements[roomId].map((s) => ({
      ...s,
      total_fare: totalFare,
      per_person_fare: perPerson,
      updated_at: new Date().toISOString(),
    }));
  }
  saveLocalStore(store);
}

export async function updateSettlementStatus(
  mode: DbConnectionMode,
  roomId: string,
  settlementId: string,
  nextStatus: SettlementStatus
): Promise<void> {
  if (mode === 'live') {
    const supabase = getSupabaseClient();
    await supabase
      .from('settlements')
      .update({ status: nextStatus, updated_at: new Date().toISOString() })
      .eq('id', settlementId);
    return;
  }

  const store = loadLocalStore();
  if (store.settlements[roomId]) {
    store.settlements[roomId] = store.settlements[roomId].map((s) =>
      s.id === settlementId ? { ...s, status: nextStatus, updated_at: new Date().toISOString() } : s
    );
    saveLocalStore(store);
  }
}

export async function updateProfileBankAccount(
  mode: DbConnectionMode,
  userId: string,
  bankName: string,
  accountNumber: string
): Promise<Profile | null> {
  if (mode === 'live') {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase
      .from('profiles')
      .update({ bank_name: bankName, account_number: accountNumber })
      .eq('id', userId)
      .select('*')
      .single();
    if (!error && data) return data as Profile;
  }

  const store = loadLocalStore();
  const prof = store.profiles.find((p) => p.id === userId);
  if (prof) {
    prof.bank_name = bankName;
    prof.account_number = accountNumber;
    // Update embedded profile snapshots in rooms
    store.rooms.forEach((r) => {
      if (r.host_id === userId && r.host) {
        r.host.bank_name = bankName;
        r.host.account_number = accountNumber;
      }
      r.participants.forEach((part) => {
        if (part.user_id === userId && part.profile) {
          part.profile.bank_name = bankName;
          part.profile.account_number = accountNumber;
        }
      });
    });
    saveLocalStore(store);
    return prof;
  }
  return null;
}

export async function submitMannerReviewsAndCompleteRoom(
  mode: DbConnectionMode,
  room: CarpoolRoom,
  reviewerId: string,
  ratings: Array<{ targetId: string; rating: number; comment: string }>
): Promise<void> {
  const passengerCount = Math.max(room.participants.length, 1);
  const perPerson = Math.round(room.estimated_total_fare / passengerCount / 10) * 10;

  if (mode === 'live') {
    const supabase = getSupabaseClient();
    for (const item of ratings) {
      const delta = item.rating >= 4 ? 0.2 : item.rating === 3 ? 0.1 : -0.2;
      await supabase.from('reviews').insert({
        room_id: room.id,
        reviewer_id: reviewerId,
        target_id: item.targetId,
        rating: item.rating,
        temp_delta: delta,
        comment: item.comment,
      });

      const { data: targetProfile } = await supabase
        .from('profiles')
        .select('manner_temp')
        .eq('id', item.targetId)
        .maybeSingle();

      if (targetProfile) {
        const nextTemp = Math.min(99, Math.max(30, Number(targetProfile.manner_temp) + delta));
        await supabase
          .from('profiles')
          .update({ manner_temp: Number(nextTemp.toFixed(1)) })
          .eq('id', item.targetId);
      }
    }
    await supabase.from('carpool_rooms').update({ status: 'completed' }).eq('id', room.id);
    return;
  }

  const store = loadLocalStore();
  for (const item of ratings) {
    const delta = item.rating >= 4 ? 0.2 : item.rating === 3 ? 0.1 : -0.2;
    store.reviews.push({
      id: `rev-${Date.now()}-${item.targetId}`,
      room_id: room.id,
      reviewer_id: reviewerId,
      target_id: item.targetId,
      rating: item.rating,
      temp_delta: delta,
      comment: item.comment,
      created_at: new Date().toISOString(),
    });
    const prof = store.profiles.find((p) => p.id === item.targetId);
    if (prof) {
      prof.manner_temp = Number(Math.min(99, Math.max(30, prof.manner_temp + delta)).toFixed(1));
    }
  }
  const targetRoom = store.rooms.find((r) => r.id === room.id);
  if (targetRoom) {
    targetRoom.status = 'completed';
  }
  const depDate = new Date(room.departure_time);
  const days = ['일', '월', '화', '수', '목', '금', '토'];
  const mm = String(depDate.getMonth() + 1).padStart(2, '0');
  const dd = String(depDate.getDate()).padStart(2, '0');
  store.history.unshift({
    id: `hist-${Date.now()}`,
    dateLabel: `${mm}.${dd} (${days[depDate.getDay()]}) ${room.departure_label}`,
    route: `${room.departure.replace(' 1번 출구', '').replace(' 2번 출구', '').replace(' 5번 출구', '')} → ${room.arrival}`,
    perPersonFare: perPerson,
    statusText: '정산 완료',
  });
  saveLocalStore(store);
}

export function fetchRideHistory(): RideHistoryItem[] {
  return loadLocalStore().history;
}

export function subscribeToCarpoolUpdates(
  mode: DbConnectionMode,
  activeRoomId: string | null,
  onSyncNeeded: () => void
): () => void {
  const cleanups: Array<() => void> = [];

  // Cross-tab BroadcastChannel sync (works in all modes!)
  if (typeof BroadcastChannel !== 'undefined') {
    const bc = new BroadcastChannel(CHANNEL_NAME);
    bc.onmessage = () => onSyncNeeded();
    cleanups.push(() => bc.close());
  }

  // Real Supabase Realtime Postgres Changes subscription
  if (mode === 'live') {
    const supabase = getSupabaseClient();
    const channel = supabase
      .channel(`inhatc-carpool-${activeRoomId || 'global'}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'carpool_rooms' }, () => {
        onSyncNeeded();
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'room_participants' }, () => {
        onSyncNeeded();
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'chat_messages' }, () => {
        onSyncNeeded();
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'settlements' }, () => {
        onSyncNeeded();
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'profiles' }, () => {
        onSyncNeeded();
      })
      .subscribe();

    cleanups.push(() => {
      supabase.removeChannel(channel);
    });
  }

  return () => {
    cleanups.forEach((fn) => fn());
  };
}

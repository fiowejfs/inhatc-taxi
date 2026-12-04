export type Direction = 'to_school' | 'to_station';

export type RoomStatus = 'recruiting' | 'closed' | 'completed';

export type SettlementStatus = 'pending' | 'requested' | 'confirmed';

export type ActiveTab = 'home' | 'waiting_chat' | 'settlement' | 'profile';

export interface Profile {
  id: string;
  student_id: string;
  email?: string;
  name: string;
  department: string;
  admission_year: string;
  manner_temp: number;
  is_verified: boolean;
  auth_method?: 'webmail' | 'student_card';
  student_card_url?: string | null;
  bank_name: string;
  account_number: string;
  no_show_count: number;
  created_at: string;
}

export interface RoomParticipant {
  id: string;
  room_id: string;
  user_id: string;
  is_host: boolean;
  is_arrived: boolean;
  joined_at: string;
  profile?: Profile;
}

export interface CarpoolRoom {
  id: string;
  host_id: string;
  direction: Direction;
  departure: string;
  arrival: string;
  departure_time: string;
  departure_label: string;
  max_capacity: number;
  estimated_total_fare: number;
  meeting_memo: string;
  status: RoomStatus;
  created_at: string;
  host?: Profile;
  participants: RoomParticipant[];
}

export interface ChatMessage {
  id: string;
  room_id: string;
  sender_id: string | null;
  sender_name: string;
  message_type: 'text' | 'system' | 'image';
  content: string;
  image_url?: string | null;
  created_at: string;
}

export interface Settlement {
  id: string;
  room_id: string;
  payer_id: string;
  total_fare: number;
  per_person_fare: number;
  status: SettlementStatus;
  receipt_url?: string | null;
  updated_at: string;
  payer?: Profile;
}

export interface Review {
  id: string;
  room_id: string;
  reviewer_id: string;
  target_id: string;
  rating: number;
  temp_delta: number;
  comment: string;
  created_at: string;
}

export interface RideHistoryItem {
  id: string;
  dateLabel: string;
  route: string;
  perPersonFare: number;
  statusText: string;
}

export interface SupabaseConfig {
  url: string;
  anonKey: string;
}

export type DbConnectionMode = 'checking' | 'live' | 'needs_schema' | 'offline';

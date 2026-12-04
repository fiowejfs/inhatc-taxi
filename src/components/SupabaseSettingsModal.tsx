import React, { useState } from 'react';
import { Check, Copy, Database, LogOut, RefreshCw, RotateCcw, Users, X } from 'lucide-react';
import {
  getSavedSupabaseConfig,
  resetSupabaseConfig,
  saveSupabaseConfig,
} from '../lib/supabase';
import type { DbConnectionMode, Profile } from '../types/carpool';

interface SupabaseSettingsModalProps {
  isOpen: boolean;
  dbMode: DbConnectionMode;
  dbMessage: string;
  missingTables: string[];
  profiles: Profile[];
  currentUser: Profile | null;
  onClose: () => void;
  onConfigSavedAndRetry: () => Promise<void>;
  onSwitchProfile: (profile: Profile) => void;
  onResetDemoData: () => void;
  onLogout: () => void;
  onShowToast: (msg: string) => void;
}

const QUICK_SCHEMA_SQL = `-- 인하공전 카풀 (InhaTC N/1) 전체 테이블 & Realtime SQL
-- 전체 내용(supabase_schema.sql)을 Supabase SQL Editor에 붙여넣고 Run 하세요.
create extension if not exists "pgcrypto";
create table if not exists public.profiles (
  id uuid primary key default gen_random_uuid(),
  student_id text unique not null,
  email text unique,
  name text not null,
  department text not null default '컴퓨터정보공학과',
  admission_year text not null default '24학번',
  manner_temp numeric(4,1) not null default 36.5,
  is_verified boolean not null default true,
  auth_method text not null default 'webmail',
  student_card_url text,
  bank_name text default '카카오뱅크',
  account_number text default '3333-01-2345678',
  no_show_count integer not null default 0,
  created_at timestamptz not null default now()
);
create table if not exists public.carpool_rooms (
  id uuid primary key default gen_random_uuid(),
  host_id uuid references public.profiles(id) on delete set null,
  direction text not null check (direction in ('to_school', 'to_station')),
  departure text not null,
  arrival text not null,
  departure_time timestamptz not null,
  departure_label text not null,
  max_capacity integer not null default 4 check (max_capacity in (3, 4)),
  estimated_total_fare integer not null default 6800,
  meeting_memo text default '',
  status text not null default 'recruiting' check (status in ('recruiting', 'closed', 'completed')),
  created_at timestamptz not null default now()
);
create table if not exists public.room_participants (
  id uuid primary key default gen_random_uuid(),
  room_id uuid not null references public.carpool_rooms(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  is_host boolean not null default false,
  is_arrived boolean not null default false,
  joined_at timestamptz not null default now(),
  unique(room_id, user_id)
);
create table if not exists public.chat_messages (
  id uuid primary key default gen_random_uuid(),
  room_id uuid not null references public.carpool_rooms(id) on delete cascade,
  sender_id uuid references public.profiles(id) on delete set null,
  sender_name text not null default '알림',
  message_type text not null default 'text' check (message_type in ('text', 'system', 'image')),
  content text not null,
  image_url text,
  created_at timestamptz not null default now()
);
create table if not exists public.settlements (
  id uuid primary key default gen_random_uuid(),
  room_id uuid not null references public.carpool_rooms(id) on delete cascade,
  payer_id uuid not null references public.profiles(id) on delete cascade,
  total_fare integer not null default 6800,
  per_person_fare integer not null default 1700,
  status text not null default 'pending' check (status in ('pending', 'requested', 'confirmed')),
  receipt_url text,
  updated_at timestamptz not null default now(),
  unique(room_id, payer_id)
);
create table if not exists public.reviews (
  id uuid primary key default gen_random_uuid(),
  room_id uuid references public.carpool_rooms(id) on delete cascade,
  reviewer_id uuid references public.profiles(id) on delete set null,
  target_id uuid references public.profiles(id) on delete cascade,
  rating integer not null default 5 check (rating between 1 and 5),
  temp_delta numeric(3,1) not null default 0.2,
  comment text default '',
  created_at timestamptz not null default now()
);
grant usage on schema public to anon, authenticated;
grant all on all tables in schema public to anon, authenticated;
grant all on all sequences in schema public to anon, authenticated;
alter table public.profiles enable row level security;
alter table public.carpool_rooms enable row level security;
alter table public.room_participants enable row level security;
alter table public.chat_messages enable row level security;
alter table public.settlements enable row level security;
alter table public.reviews enable row level security;
do $$
declare tbl text;
begin
  for tbl in select unnest(array['profiles','carpool_rooms','room_participants','chat_messages','settlements','reviews'])
  loop
    execute format('drop policy if exists "Allow public access on %I" on public.%I', tbl, tbl);
    execute format('create policy "Allow public access on %I" on public.%I for all to anon, authenticated using (true) with check (true)', tbl, tbl);
  end loop;
end $$;
alter publication supabase_realtime add table public.carpool_rooms;
alter publication supabase_realtime add table public.room_participants;
alter publication supabase_realtime add table public.chat_messages;
alter publication supabase_realtime add table public.settlements;
alter publication supabase_realtime add table public.profiles;
insert into storage.buckets (id, name, public) values ('carpool-images', 'carpool-images', true) on conflict (id) do update set public = true;
drop policy if exists "Public Read carpool-images" on storage.objects;
create policy "Public Read carpool-images" on storage.objects for select to anon, authenticated using (bucket_id = 'carpool-images');
drop policy if exists "Public Insert carpool-images" on storage.objects;
create policy "Public Insert carpool-images" on storage.objects for insert to anon, authenticated with check (bucket_id = 'carpool-images');`;

export const SupabaseSettingsModal: React.FC<SupabaseSettingsModalProps> = ({
  isOpen,
  dbMode,
  dbMessage,
  missingTables,
  profiles,
  currentUser,
  onClose,
  onConfigSavedAndRetry,
  onSwitchProfile,
  onResetDemoData,
  onLogout,
  onShowToast,
}) => {
  const initial = getSavedSupabaseConfig();
  const [url, setUrl] = useState(initial.url);
  const [anonKey, setAnonKey] = useState(initial.anonKey);
  const [checking, setChecking] = useState(false);
  const [copiedSql, setCopiedSql] = useState(false);

  if (!isOpen) return null;

  const handleSaveAndTest = async (e: React.FormEvent) => {
    e.preventDefault();
    saveSupabaseConfig({ url, anonKey });
    setChecking(true);
    try {
      await onConfigSavedAndRetry();
    } finally {
      setChecking(false);
    }
  };

  const handleCopySql = async () => {
    try {
      await navigator.clipboard.writeText(QUICK_SCHEMA_SQL);
      setCopiedSql(true);
      onShowToast('Supabase SQL 스크립트가 복사되었습니다. SQL Editor에서 실행해 주세요!');
      setTimeout(() => setCopiedSql(false), 2500);
    } catch {
      onShowToast('클립보드 복사에 실패했습니다.');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/45 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-[430px] bg-white rounded-t-[28px] sm:rounded-[28px] p-5 max-h-[90vh] overflow-y-auto space-y-4 shadow-2xl"
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Database className="w-5 h-5 text-[#4B45E5]" />
            <h2 className="text-[17px] font-extrabold text-[#111827]">Supabase 연동 및 설정</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-[#F3F4F6] flex items-center justify-center text-[#374151]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Status Box */}
        <div
          className={`rounded-2xl p-3.5 text-[12.5px] space-y-1.5 ${
            dbMode === 'live'
              ? 'bg-[#E6F6EC] text-[#15803D]'
              : 'bg-[#EEF0FF] text-[#312E81]'
          }`}
        >
          <p className="font-extrabold">
            {dbMode === 'live' ? 'Supabase 실시간 DB 연결됨' : '실시간 동기화 모드 안내'}
          </p>
          <p className="font-medium leading-snug">{dbMessage}</p>
          {missingTables.length > 0 && (
            <p className="text-[11.5px] opacity-90">
              미생성/권한 필요 항목: {missingTables.join(', ')}
            </p>
          )}
        </div>

        {/* Supabase Credentials Form */}
        <form onSubmit={handleSaveAndTest} className="space-y-3">
          <div>
            <label className="block text-[12px] font-bold text-[#374151] mb-1">
              SUPABASE_URL
            </label>
            <input
              type="url"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              className="w-full h-10 bg-[#F9FAFB] border border-[#E5E7EB] focus:border-[#4B45E5] rounded-xl px-3 text-[12.5px] font-mono outline-none"
            />
          </div>

          <div>
            <label className="block text-[12px] font-bold text-[#374151] mb-1">
              SUPABASE_ANON_KEY (Publishable)
            </label>
            <input
              type="text"
              value={anonKey}
              onChange={(e) => setAnonKey(e.target.value)}
              className="w-full h-10 bg-[#F9FAFB] border border-[#E5E7EB] focus:border-[#4B45E5] rounded-xl px-3 text-[12px] font-mono outline-none"
            />
          </div>

          <div className="flex gap-2">
            <button
              type="submit"
              disabled={checking}
              className="flex-1 h-10.5 rounded-xl bg-[#4B45E5] hover:bg-[#403AC9] text-white text-[13px] font-bold flex items-center justify-center gap-1.5"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${checking ? 'animate-spin' : ''}`} />
              {checking ? '연결 확인 중...' : '연결 저장 및 테스트'}
            </button>
            <button
              type="button"
              onClick={() => {
                const def = resetSupabaseConfig();
                setUrl(def.url);
                setAnonKey(def.anonKey);
                onShowToast('기본 Supabase 설정으로 복원했습니다.');
              }}
              className="px-3 h-10.5 rounded-xl bg-[#F3F4F6] text-[#374151] text-[12.5px] font-bold"
            >
              기본값
            </button>
          </div>
        </form>

        {/* Copy SQL Schema Helper */}
        {dbMode !== 'live' && (
          <div className="border border-[#EAECEF] rounded-2xl p-3.5 space-y-2 bg-[#FAFAFC]">
            <p className="text-[12.5px] font-bold text-[#111827]">
              1회 DB 테이블 초기화 가이드
            </p>
            <p className="text-[11.5px] text-[#6B7280] leading-relaxed">
              Supabase 대시보드의 SQL Editor에서 아래 스크립트를 실행하시면 6개 테이블과
              Realtime 구독, Storage 버킷이 즉시 활성화됩니다.
            </p>
            <button
              type="button"
              onClick={handleCopySql}
              className="w-full h-9.5 rounded-xl bg-white border border-[#D1D5DB] hover:border-[#4B45E5] text-[#111827] text-[12.5px] font-bold flex items-center justify-center gap-1.5"
            >
              {copiedSql ? (
                <>
                  <Check className="w-4 h-4 text-[#15803D]" /> 복사 완료!
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5 text-[#4B45E5]" /> SQL 스크립트 전체 복사
                </>
              )}
            </button>
          </div>
        )}

        {/* Multi-user Switcher for testing */}
        {currentUser && profiles.length > 0 && (
          <div className="border-t border-[#F3F4F6] pt-3 space-y-2">
            <div className="flex items-center gap-1.5 text-[12.5px] font-bold text-[#111827]">
              <Users className="w-4 h-4 text-[#4B45E5]" />
              테스트 학우 계정 전환 (다중 사용자 테스트)
            </div>
            <div className="grid grid-cols-2 gap-2">
              {profiles.slice(0, 4).map((p) => {
                const active = p.id === currentUser.id;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => {
                      onSwitchProfile(p);
                      onClose();
                    }}
                    className={`text-left px-3 py-2 rounded-xl border text-[12px] transition-colors ${
                      active
                        ? 'border-[#4B45E5] bg-[#EEF0FF] text-[#4B45E5] font-bold'
                        : 'border-[#E5E7EB] bg-white text-[#374151] font-medium'
                    }`}
                  >
                    <p className="truncate">{p.name}</p>
                    <p className="text-[10.5px] opacity-75 truncate">{p.department}</p>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Reset & Logout */}
        <div className="flex items-center justify-between pt-2 border-t border-[#F3F4F6]">
          <button
            type="button"
            onClick={() => {
              onResetDemoData();
              onClose();
            }}
            className="inline-flex items-center gap-1 text-[12px] font-semibold text-[#6B7280] hover:text-[#111827]"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            초기 방 데이터 복원
          </button>

          {currentUser && (
            <button
              type="button"
              onClick={() => {
                onLogout();
                onClose();
              }}
              className="inline-flex items-center gap-1 text-[12px] font-bold text-[#DC2626]"
            >
              <LogOut className="w-3.5 h-3.5" />
              재학생 로그아웃
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

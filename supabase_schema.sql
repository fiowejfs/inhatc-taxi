-- ============================================================
-- 인하공전 카풀 (InhaTC N/1) - Supabase PostgreSQL Schema & Seed
-- Supabase Dashboard > SQL Editor 에서 전체 복사 후 실행(Run)하세요.
-- ============================================================

-- 1. 확장 기능
create extension if not exists "pgcrypto";

-- 2. 테이블 생성 (기존 profiles/reviews가 있을 경우 안전하게 컬럼 보강)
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

-- 3. 권한 및 RLS 설정 (실시간 데모 및 프론트엔드 직결용)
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
declare
  tbl text;
begin
  for tbl in select unnest(array['profiles', 'carpool_rooms', 'room_participants', 'chat_messages', 'settlements', 'reviews'])
  loop
    execute format('drop policy if exists "Allow public access on %I" on public.%I', tbl, tbl);
    execute format('create policy "Allow public access on %I" on public.%I for all to anon, authenticated using (true) with check (true)', tbl, tbl);
  end loop;
end $$;

-- 4. Supabase Realtime 활성화
alter publication supabase_realtime add table public.carpool_rooms;
alter publication supabase_realtime add table public.room_participants;
alter publication supabase_realtime add table public.chat_messages;
alter publication supabase_realtime add table public.settlements;
alter publication supabase_realtime add table public.profiles;

-- 5. Storage 버킷 생성 (carpool-images)
insert into storage.buckets (id, name, public)
values ('carpool-images', 'carpool-images', true)
on conflict (id) do update set public = true;

drop policy if exists "Public Read carpool-images" on storage.objects;
create policy "Public Read carpool-images" on storage.objects
  for select to anon, authenticated using (bucket_id = 'carpool-images');

drop policy if exists "Public Insert carpool-images" on storage.objects;
create policy "Public Insert carpool-images" on storage.objects
  for insert to anon, authenticated with check (bucket_id = 'carpool-images');

-- 6. 초기 샘플 데이터 (학우 프로필 + 실시간 합승 방)
insert into public.profiles (id, student_id, email, name, department, admission_year, manner_temp, bank_name, account_number)
values
  ('11111111-1111-1111-1111-111111111101', '202445012', '202445012@itc.ac.kr', '김인하', '컴퓨터정보공학과', '24학번', 38.4, '카카오뱅크', '3333-01-2345678'),
  ('11111111-1111-1111-1111-111111111102', '202411008', '202411008@itc.ac.kr', '박공전', '항공기계과', '24학번', 37.4, '토스뱅크', '1000-2910-4829'),
  ('11111111-1111-1111-1111-111111111103', '202322041', '202322041@itc.ac.kr', '이인하', '기계공학과', '23학번', 36.9, '국민은행', '412002-01-981234'),
  ('11111111-1111-1111-1111-111111111104', '202433019', '202433019@itc.ac.kr', '최미추', '항공운항과', '24학번', 37.8, '신한은행', '110-482-910234')
on conflict (student_id) do nothing;

insert into public.carpool_rooms (id, host_id, direction, departure, arrival, departure_time, departure_label, max_capacity, estimated_total_fare, meeting_memo, status)
values
  ('22222222-2222-2222-2222-222222222201', '11111111-1111-1111-1111-111111111101', 'to_school', '주안역 1번 출구', '인하공전 정문', now() + interval '7 minutes', '08:40', 4, 6800, '올리브영 앞', 'recruiting'),
  ('22222222-2222-2222-2222-222222222202', '11111111-1111-1111-1111-111111111103', 'to_school', '제물포역 2번 출구', '인하공전 후문', now() + interval '12 minutes', '08:45', 4, 5600, '역 앞 횡단보도', 'recruiting'),
  ('22222222-2222-2222-2222-222222222203', '11111111-1111-1111-1111-111111111102', 'to_school', '인하대역 5번 출구', '인하공전 정문', now() + interval '18 minutes', '08:50', 4, 4800, '5번 출구 GS25 앞', 'closed'),
  ('22222222-2222-2222-2222-222222222204', '11111111-1111-1111-1111-111111111104', 'to_station', '인하공전 정문', '주안역 1번 출구', now() + interval '10 minutes', '18:10', 4, 6800, '정문 CU 앞', 'recruiting')
on conflict (id) do nothing;

insert into public.room_participants (room_id, user_id, is_host, is_arrived)
values
  ('22222222-2222-2222-2222-222222222201', '11111111-1111-1111-1111-111111111101', true, true),
  ('22222222-2222-2222-2222-222222222201', '11111111-1111-1111-1111-111111111102', false, true),
  ('22222222-2222-2222-2222-222222222201', '11111111-1111-1111-1111-111111111103', false, false),
  ('22222222-2222-2222-2222-222222222202', '11111111-1111-1111-1111-111111111103', true, true),
  ('22222222-2222-2222-2222-222222222202', '11111111-1111-1111-1111-111111111104', false, false),
  ('22222222-2222-2222-2222-222222222203', '11111111-1111-1111-1111-111111111102', true, true),
  ('22222222-2222-2222-2222-222222222203', '11111111-1111-1111-1111-111111111101', false, true),
  ('22222222-2222-2222-2222-222222222203', '11111111-1111-1111-1111-111111111103', false, true),
  ('22222222-2222-2222-2222-222222222203', '11111111-1111-1111-1111-111111111104', false, true)
on conflict (room_id, user_id) do nothing;

insert into public.chat_messages (room_id, sender_id, sender_name, message_type, content)
values
  ('22222222-2222-2222-2222-222222222201', null, '시스템', 'system', '박공전 님이 출발지에 도착했어요'),
  ('22222222-2222-2222-2222-222222222201', '11111111-1111-1111-1111-111111111101', '김인하', 'text', '올리브영 앞 검정 패딩입니다!');

-- =====================================================================
-- TORA — Supabase Cloud Sync Schema (SQL Editor)
-- =====================================================================
-- Dán toàn bộ nội dung file này vào:
--   Supabase Dashboard -> SQL Editor -> New query -> Run
-- File này an toàn để chạy lại nhiều lần (idempotent).
-- =====================================================================

-- 1. Bảng lưu trạng thái học tập JSONB (1 user = 1 dòng)
create table if not exists public.user_cloud_states (
  user_id uuid primary key references auth.users(id) on delete cascade,
  schema_version integer not null default 1,
  payload jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

alter table public.user_cloud_states enable row level security;

grant select, insert, update, delete on table public.user_cloud_states to authenticated;

drop policy if exists "Users manage own cloud state" on public.user_cloud_states;
create policy "Users manage own cloud state"
  on public.user_cloud_states
  for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- 2. Trigger tự động cập nhật updated_at trên server
create or replace function public.handle_tora_cloud_state_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_user_cloud_states_updated_at on public.user_cloud_states;
create trigger trg_user_cloud_states_updated_at
  before update on public.user_cloud_states
  for each row
  execute function public.handle_tora_cloud_state_updated_at();

-- 3. Private Storage Bucket cho ảnh câu hỏi & ghi chú (nén WebP/JPEG)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'tora-images',
  'tora-images',
  false,
  5242880,
  array['image/webp', 'image/jpeg', 'image/png', 'image/gif']
)
on conflict (id) do update
set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

-- 4. RLS cho Storage: mỗi user chỉ đọc/ghi/xóa trong thư mục {user_id}/ của chính mình
drop policy if exists "Users read own tora images" on storage.objects;
create policy "Users read own tora images"
  on storage.objects
  for select
  using (
    bucket_id = 'tora-images'
    and auth.uid()::text = (storage.foldername(name))[1]
  );

drop policy if exists "Users upload own tora images" on storage.objects;
create policy "Users upload own tora images"
  on storage.objects
  for insert
  with check (
    bucket_id = 'tora-images'
    and auth.uid()::text = (storage.foldername(name))[1]
  );

drop policy if exists "Users update own tora images" on storage.objects;
create policy "Users update own tora images"
  on storage.objects
  for update
  using (
    bucket_id = 'tora-images'
    and auth.uid()::text = (storage.foldername(name))[1]
  )
  with check (
    bucket_id = 'tora-images'
    and auth.uid()::text = (storage.foldername(name))[1]
  );

drop policy if exists "Users delete own tora images" on storage.objects;
create policy "Users delete own tora images"
  on storage.objects
  for delete
  using (
    bucket_id = 'tora-images'
    and auth.uid()::text = (storage.foldername(name))[1]
  );

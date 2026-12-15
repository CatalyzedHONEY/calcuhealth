create table if not exists public.queue_items (
    id uuid primary key default gen_random_uuid(),
    clinic_id uuid not null references clinics(id) on delete cascade,
    patient_id uuid not null references patients(id),
    appointment_id uuid references appointments(id),
    doctor_id uuid references profiles(id),
    position integer not null,
    status text not null default 'waiting',
    queued_at timestamptz not null default now(),
    called_at timestamptz,
    checked_in_at timestamptz,
    consultation_started_at timestamptz,
    completed_at timestamptz,
    cancelled_at timestamptz,
    created_at timestamptz default now(),
    updated_at timestamptz default now()
);

do $$
begin
  if not exists (
    select 1 from pg_constraint where conname = 'queue_status_check'
  ) then
    alter table queue_items
      add constraint queue_status_check
      check (
        status in (
          'waiting',
          'called',
          'checked_in',
          'consulting',
          'completed',
          'cancelled',
          'no_show'
        )
      );
  end if;
end $$;

create unique index if not exists uq_queue_position
on queue_items (clinic_id, position)
where status not in ('completed', 'cancelled', 'no_show');

create index if not exists idx_queue_clinic on queue_items(clinic_id);
create index if not exists idx_queue_status on queue_items(status);
create index if not exists idx_queue_waiting on queue_items(clinic_id, status, queued_at);
create index if not exists idx_queue_doctor on queue_items(doctor_id, status);

alter table queue_items enable row level security;

drop policy if exists "queue_select" on queue_items;
create policy "queue_select"
on queue_items
for select
using (
  clinic_id = (select clinic_id from profiles where id = auth.uid())
);

drop policy if exists "queue_insert" on queue_items;
create policy "queue_insert"
on queue_items
for insert
with check (
  clinic_id = (select clinic_id from profiles where id = auth.uid())
);

drop policy if exists "queue_update" on queue_items;
create policy "queue_update"
on queue_items
for update
using (
  clinic_id = (select clinic_id from profiles where id = auth.uid())
);

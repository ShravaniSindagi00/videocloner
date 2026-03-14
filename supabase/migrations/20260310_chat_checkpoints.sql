create extension if not exists pgcrypto;

alter table if exists chats
    add column if not exists message_count integer not null default 0,
    add column if not exists last_message_at timestamptz,
    add column if not exists last_message_preview text,
    add column if not exists active_summary text;

create table if not exists chat_checkpoints (
    id uuid primary key default gen_random_uuid(),
    chat_id uuid not null references chats(id) on delete cascade,
    summary text not null,
    up_to_created_at timestamptz not null,
    message_count integer not null default 0,
    created_at timestamptz not null default now()
);

create index if not exists idx_chat_messages_chat_id_created_at_id
    on chat_messages (chat_id, created_at desc, id desc);

create index if not exists idx_chat_checkpoints_chat_id_up_to_created_at
    on chat_checkpoints (chat_id, up_to_created_at desc);

update chats
set
    message_count = counts.message_count,
    last_message_at = counts.last_message_at,
    last_message_preview = counts.last_message_preview
from (
    select
        msg.chat_id,
        count(*)::integer as message_count,
        max(msg.created_at) as last_message_at,
        (
            array_agg(msg.content order by msg.created_at desc, msg.id desc)
        )[1] as last_message_preview
    from chat_messages msg
    group by msg.chat_id
) as counts
where chats.id = counts.chat_id;

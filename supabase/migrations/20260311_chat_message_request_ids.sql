alter table if exists chat_messages
    add column if not exists request_id text;

create index if not exists idx_chat_messages_chat_id_request_id
    on chat_messages (chat_id, request_id);

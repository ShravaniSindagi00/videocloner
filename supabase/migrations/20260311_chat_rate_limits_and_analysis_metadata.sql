alter table if exists video_analysis
    add column if not exists analysis_metadata jsonb not null default '{}'::jsonb;

create table if not exists chat_rate_limit_events (
    id uuid primary key default gen_random_uuid(),
    request_id text not null unique,
    scope_type text not null check (scope_type in ('user', 'ip')),
    scope_key text not null,
    user_id bigint,
    chat_id uuid references chats(id) on delete set null,
    tier text not null default 'free',
    created_at timestamptz not null default now()
);

create index if not exists idx_chat_rate_limit_events_scope_created_at
    on chat_rate_limit_events (scope_type, scope_key, created_at desc);

create index if not exists idx_chat_rate_limit_events_user_created_at
    on chat_rate_limit_events (user_id, created_at desc);

create or replace function consume_chat_rate_limit(
    p_scope_type text,
    p_scope_key text,
    p_user_id bigint,
    p_request_id text,
    p_chat_id uuid default null,
    p_tier text default 'free',
    p_hourly_limit integer default 60,
    p_daily_limit integer default 240
)
returns jsonb
language plpgsql
as $$
declare
    existing_row chat_rate_limit_events%rowtype;
    hourly_count integer;
    daily_count integer;
begin
    if coalesce(trim(p_request_id), '') = '' then
        return jsonb_build_object(
            'success', false,
            'error', 'Missing request id'
        );
    end if;

    if p_hourly_limit is null or p_hourly_limit <= 0 or p_daily_limit is null or p_daily_limit <= 0 then
        return jsonb_build_object(
            'success', false,
            'error', 'Invalid rate limit configuration'
        );
    end if;

    select *
    into existing_row
    from chat_rate_limit_events
    where request_id = p_request_id
    limit 1;

    if found then
        select count(*)
        into hourly_count
        from chat_rate_limit_events
        where scope_type = existing_row.scope_type
          and scope_key = existing_row.scope_key
          and created_at >= now() - interval '1 hour';

        select count(*)
        into daily_count
        from chat_rate_limit_events
        where scope_type = existing_row.scope_type
          and scope_key = existing_row.scope_key
          and created_at >= now() - interval '1 day';

        return jsonb_build_object(
            'success', true,
            'already_exists', true,
            'hourly_count', hourly_count,
            'daily_count', daily_count,
            'hourly_limit', p_hourly_limit,
            'daily_limit', p_daily_limit,
            'hourly_remaining', greatest(p_hourly_limit - hourly_count, 0),
            'daily_remaining', greatest(p_daily_limit - daily_count, 0)
        );
    end if;

    select count(*)
    into hourly_count
    from chat_rate_limit_events
    where scope_type = p_scope_type
      and scope_key = p_scope_key
      and created_at >= now() - interval '1 hour';

    select count(*)
    into daily_count
    from chat_rate_limit_events
    where scope_type = p_scope_type
      and scope_key = p_scope_key
      and created_at >= now() - interval '1 day';

    if hourly_count >= p_hourly_limit then
        return jsonb_build_object(
            'success', false,
            'error', 'Hourly chat limit reached',
            'hourly_count', hourly_count,
            'daily_count', daily_count,
            'hourly_limit', p_hourly_limit,
            'daily_limit', p_daily_limit,
            'hourly_remaining', 0,
            'daily_remaining', greatest(p_daily_limit - daily_count, 0)
        );
    end if;

    if daily_count >= p_daily_limit then
        return jsonb_build_object(
            'success', false,
            'error', 'Daily chat limit reached',
            'hourly_count', hourly_count,
            'daily_count', daily_count,
            'hourly_limit', p_hourly_limit,
            'daily_limit', p_daily_limit,
            'hourly_remaining', greatest(p_hourly_limit - hourly_count, 0),
            'daily_remaining', 0
        );
    end if;

    insert into chat_rate_limit_events (
        request_id,
        scope_type,
        scope_key,
        user_id,
        chat_id,
        tier,
        created_at
    )
    values (
        p_request_id,
        p_scope_type,
        p_scope_key,
        p_user_id,
        p_chat_id,
        coalesce(p_tier, 'free'),
        now()
    );

    return jsonb_build_object(
        'success', true,
        'already_exists', false,
        'hourly_count', hourly_count + 1,
        'daily_count', daily_count + 1,
        'hourly_limit', p_hourly_limit,
        'daily_limit', p_daily_limit,
        'hourly_remaining', greatest(p_hourly_limit - (hourly_count + 1), 0),
        'daily_remaining', greatest(p_daily_limit - (daily_count + 1), 0)
    );
end;
$$;

create extension if not exists pgcrypto;

create table if not exists chat_credit_reservations (
    id uuid primary key default gen_random_uuid(),
    request_id text not null unique,
    user_id bigint not null,
    chat_id uuid references chats(id) on delete set null,
    status text not null default 'reserved' check (status in ('reserved', 'settled', 'refunded')),
    reserved_cost integer not null check (reserved_cost >= 0),
    actual_cost integer,
    refunded_cost integer not null default 0 check (refunded_cost >= 0),
    balance_after_reserve integer,
    metadata jsonb not null default '{}'::jsonb,
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now()
);

create index if not exists idx_chat_credit_reservations_user_created_at
    on chat_credit_reservations (user_id, created_at desc);

create or replace function reserve_chat_credits(
    p_user_id bigint,
    p_request_id text,
    p_reserved_cost integer,
    p_chat_id uuid default null,
    p_metadata jsonb default '{}'::jsonb
)
returns jsonb
language plpgsql
as $$
declare
    existing_row chat_credit_reservations%rowtype;
    updated_balance integer;
    current_balance integer;
begin
    if p_reserved_cost is null or p_reserved_cost < 0 then
        return jsonb_build_object(
            'success', false,
            'error', 'Invalid reserved cost'
        );
    end if;

    select *
    into existing_row
    from chat_credit_reservations
    where request_id = p_request_id
    limit 1;

    if found then
        return jsonb_build_object(
            'success', true,
            'already_exists', true,
            'status', existing_row.status,
            'reserved_cost', existing_row.reserved_cost,
            'actual_cost', existing_row.actual_cost,
            'refunded_cost', existing_row.refunded_cost,
            'balance_after_reserve', existing_row.balance_after_reserve
        );
    end if;

    select balance
    into current_balance
    from user_tokens
    where user_id = p_user_id
    limit 1;

    current_balance := coalesce(current_balance, 0);

    if current_balance < p_reserved_cost then
        return jsonb_build_object(
            'success', false,
            'error', 'Insufficient tokens',
            'available', current_balance,
            'required', p_reserved_cost
        );
    end if;

    update user_tokens
    set
        balance = balance - p_reserved_cost,
        updated_at = now()
    where user_id = p_user_id
      and balance >= p_reserved_cost
    returning balance into updated_balance;

    if not found then
        select balance
        into current_balance
        from user_tokens
        where user_id = p_user_id
        limit 1;

        return jsonb_build_object(
            'success', false,
            'error', 'Insufficient tokens',
            'available', coalesce(current_balance, 0),
            'required', p_reserved_cost
        );
    end if;

    insert into chat_credit_reservations (
        request_id,
        user_id,
        chat_id,
        status,
        reserved_cost,
        balance_after_reserve,
        metadata,
        created_at,
        updated_at
    )
    values (
        p_request_id,
        p_user_id,
        p_chat_id,
        'reserved',
        p_reserved_cost,
        updated_balance,
        coalesce(p_metadata, '{}'::jsonb),
        now(),
        now()
    );

    insert into credit_transactions (
        user_id,
        amount,
        action,
        description,
        metadata,
        created_at
    )
    values (
        p_user_id,
        -p_reserved_cost,
        'CHAT_RESERVE',
        format('Reserved %s tokens for chat request %s', p_reserved_cost, p_request_id),
        jsonb_build_object(
            'requestId', p_request_id,
            'chatId', p_chat_id,
            'status', 'reserved'
        ) || coalesce(p_metadata, '{}'::jsonb),
        now()
    );

    return jsonb_build_object(
        'success', true,
        'already_exists', false,
        'status', 'reserved',
        'reserved_cost', p_reserved_cost,
        'balance_after_reserve', updated_balance
    );
end;
$$;

create or replace function settle_chat_credits(
    p_user_id bigint,
    p_request_id text,
    p_actual_cost integer,
    p_metadata jsonb default '{}'::jsonb
)
returns jsonb
language plpgsql
as $$
declare
    reservation_row chat_credit_reservations%rowtype;
    normalized_actual integer;
    refund_amount integer;
    updated_balance integer;
begin
    select *
    into reservation_row
    from chat_credit_reservations
    where request_id = p_request_id
      and user_id = p_user_id
    limit 1
    for update;

    if not found then
        return jsonb_build_object(
            'success', false,
            'error', 'Reservation not found'
        );
    end if;

    if reservation_row.status = 'settled' then
        return jsonb_build_object(
            'success', true,
            'already_settled', true,
            'status', reservation_row.status,
            'reserved_cost', reservation_row.reserved_cost,
            'actual_cost', reservation_row.actual_cost,
            'refunded_cost', reservation_row.refunded_cost
        );
    end if;

    if reservation_row.status = 'refunded' then
        return jsonb_build_object(
            'success', true,
            'already_refunded', true,
            'status', reservation_row.status,
            'reserved_cost', reservation_row.reserved_cost,
            'actual_cost', reservation_row.actual_cost,
            'refunded_cost', reservation_row.refunded_cost
        );
    end if;

    normalized_actual := greatest(0, least(coalesce(p_actual_cost, 0), reservation_row.reserved_cost));
    refund_amount := greatest(reservation_row.reserved_cost - normalized_actual, 0);
    updated_balance := reservation_row.balance_after_reserve;

    if refund_amount > 0 then
        update user_tokens
        set
            balance = balance + refund_amount,
            updated_at = now()
        where user_id = p_user_id
        returning balance into updated_balance;

        insert into credit_transactions (
            user_id,
            amount,
            action,
            description,
            metadata,
            created_at
        )
        values (
            p_user_id,
            refund_amount,
            'CHAT_REFUND',
            format('Refunded %s tokens for chat request %s', refund_amount, p_request_id),
            jsonb_build_object(
                'requestId', p_request_id,
                'status', 'settled',
                'actualCost', normalized_actual,
                'refundAmount', refund_amount
            ) || coalesce(p_metadata, '{}'::jsonb),
            now()
        );
    end if;

    update chat_credit_reservations
    set
        status = 'settled',
        actual_cost = normalized_actual,
        refunded_cost = refund_amount,
        balance_after_reserve = updated_balance,
        metadata = coalesce(chat_credit_reservations.metadata, '{}'::jsonb) || coalesce(p_metadata, '{}'::jsonb),
        updated_at = now()
    where id = reservation_row.id;

    return jsonb_build_object(
        'success', true,
        'status', 'settled',
        'reserved_cost', reservation_row.reserved_cost,
        'actual_cost', normalized_actual,
        'refunded_cost', refund_amount,
        'balance_after_settlement', updated_balance
    );
end;
$$;

create or replace function refund_chat_credits(
    p_user_id bigint,
    p_request_id text,
    p_reason text default null,
    p_metadata jsonb default '{}'::jsonb
)
returns jsonb
language plpgsql
as $$
declare
    reservation_row chat_credit_reservations%rowtype;
    refund_amount integer;
    updated_balance integer;
begin
    select *
    into reservation_row
    from chat_credit_reservations
    where request_id = p_request_id
      and user_id = p_user_id
    limit 1
    for update;

    if not found then
        return jsonb_build_object(
            'success', false,
            'error', 'Reservation not found'
        );
    end if;

    if reservation_row.status = 'refunded' then
        return jsonb_build_object(
            'success', true,
            'already_refunded', true,
            'status', reservation_row.status,
            'refunded_cost', reservation_row.refunded_cost
        );
    end if;

    if reservation_row.status = 'settled' then
        return jsonb_build_object(
            'success', true,
            'already_settled', true,
            'status', reservation_row.status,
            'actual_cost', reservation_row.actual_cost,
            'refunded_cost', reservation_row.refunded_cost
        );
    end if;

    refund_amount := greatest(reservation_row.reserved_cost - reservation_row.refunded_cost, 0);

    update user_tokens
    set
        balance = balance + refund_amount,
        updated_at = now()
    where user_id = p_user_id
    returning balance into updated_balance;

    if refund_amount > 0 then
        insert into credit_transactions (
            user_id,
            amount,
            action,
            description,
            metadata,
            created_at
        )
        values (
            p_user_id,
            refund_amount,
            'CHAT_REFUND',
            format('Refunded %s tokens for failed chat request %s', refund_amount, p_request_id),
            jsonb_build_object(
                'requestId', p_request_id,
                'status', 'refunded',
                'reason', p_reason
            ) || coalesce(p_metadata, '{}'::jsonb),
            now()
        );
    end if;

    update chat_credit_reservations
    set
        status = 'refunded',
        actual_cost = 0,
        refunded_cost = refund_amount,
        balance_after_reserve = updated_balance,
        metadata = coalesce(chat_credit_reservations.metadata, '{}'::jsonb)
            || coalesce(p_metadata, '{}'::jsonb)
            || jsonb_build_object('refundReason', p_reason),
        updated_at = now()
    where id = reservation_row.id;

    return jsonb_build_object(
        'success', true,
        'status', 'refunded',
        'reserved_cost', reservation_row.reserved_cost,
        'refunded_cost', refund_amount,
        'balance_after_refund', updated_balance
    );
end;
$$;

import { NextResponse } from "next/server";
import { supabase } from "@/lib/supabase";
import { cleanHandle } from "@/lib/utils";
import { requireAuth } from '@/lib/server-auth';

export async function GET(request) {
  console.log(`[GET] /api/creators - Starting request`);
  try {
    const auth = await requireAuth(request);
    if (auth.error) {
      return auth.error;
    }

    const { searchParams } = new URL(request.url);

    const id = searchParams.get("id");
    const userId = auth.userId;
    const ids = searchParams.get("ids"); // Comma-separated list of creator IDs
    const all = searchParams.get("all");
    const pageParam = searchParams.get("page");
    const limitParam = searchParams.get("limit");
    const rawPage = Number.parseInt(pageParam || "", 10);
    const rawLimit = Number.parseInt(limitParam || "", 10);
    const shouldFetchAll = all === "1" || all === "true";
    const page =
      Number.isInteger(rawPage) && rawPage > 0
        ? rawPage
        : 1;
    const limit =
      Number.isInteger(rawLimit) && rawLimit > 0
        ? rawLimit
        : 20;
    const hasPagination = !shouldFetchAll;

    // 1) single creator
    if (id) {
      const { data, error } = await supabase
        .from("creators")
        .select("*")
        .eq("id", id)
        .maybeSingle();

      if (error)
        return NextResponse.json({ error: error.message }, { status: 500 });
      return NextResponse.json(data);
    }

    // 2) fetch specific creators by IDs (for watchlist page - avoids N+1 client filter)
    if (ids) {
      const idList = ids.split(",").map((s) => s.trim()).filter(Boolean);
      if (idList.length === 0) return NextResponse.json([]);

      const { data, error } = await supabase
        .from("creators")
        .select("*")
        .in("id", idList);

      if (error)
        return NextResponse.json({ error: error.message }, { status: 500 });
      return NextResponse.json(data || []);
    }

    // 3) creators subscribed by user
    let query = supabase
      .from("user_creators")
      .select("creator_id, creators(*)", hasPagination ? { count: "exact" } : undefined)
      .eq("user_id", userId)
      .order("created_at", { ascending: false });

    if (hasPagination) {
      const from = (page - 1) * limit;
      const to = from + limit - 1;
      query = query.range(from, to);
    }

    const { data, error, count } = await query;

    if (error)
      return NextResponse.json({ error: error.message }, { status: 500 });

    const creators = (data || []).map((row) => row.creators).filter(Boolean);

    if (hasPagination) {
      const total = count || 0;
      const totalPages = total > 0 ? Math.ceil(total / limit) : 0;

      return NextResponse.json({
        creators,
        pagination: {
          page,
          limit,
          total,
          totalPages,
          hasMore: page < totalPages,
        },
      });
    }

    return NextResponse.json(creators);
  } catch (err) {
    console.error(`[GET] /api/creators - Error: ${err.message}`, err);
    return NextResponse.json(
      { error: err.message || "Invalid request" },
      { status: 500 },
    );
  }
}


export async function POST(request) {
  console.log(`[POST] /api/creators - Starting request`);
  try {
    const auth = await requireAuth(request);
    if (auth.error) {
      return auth.error;
    }

    const body = await request.json();

    const creatorId = body.creatorId || body.creator_id;
    const platform = body.platform;
    const user_id = auth.userId;

    const name = body.name || null; // ✅ no fallback to creatorId
    const avatar_url = body.avatar_url || null;
    const subscriber_count =
      body.subscriber_count !== undefined && body.subscriber_count !== null
        ? Number(body.subscriber_count)
        : 0;

    if (!creatorId || !platform || !user_id) {
      return NextResponse.json(
        {
          error: "creator_id (or creatorId) and platform are required",
        },
        { status: 400 },
      );
    }

    // 0) Check if user is already subscribed to this creator
    const { data: userSub, error: subErr } = await supabase
      .from("user_creators")
      .select("creator_id")
      .eq("user_id", user_id)
      .eq("creator_id", creatorId)
      .maybeSingle();

    if (subErr) {
      return NextResponse.json({ error: subErr.message }, { status: 500 });
    }

    if (userSub) {
      return NextResponse.json(
        { error: "Creator already exists in your list" },
        { status: 409 }
      );
    }

    // 1) upsert creator (preserve existing name/avatar if FE sends null)
    const { data: existing, error: existErr } = await supabase
      .from("creators")
      .select("id,name,avatar_url")
      .eq("id", creatorId)
      .maybeSingle();

    if (existErr)
      return NextResponse.json({ error: existErr.message }, { status: 500 });

    const creatorPayload = {
      id: creatorId,
      platform,
      subscriber_count,
      updated_at: new Date().toISOString(),
    };

    // update only if provided
    if (name) {
      creatorPayload.name = name;
      if (platform === "instagram") {
        creatorPayload.handle = cleanHandle(name); // Clean @ prefix for Instagram
      }
    } else if (!existing?.name) {
      creatorPayload.name = creatorId; // only if brand new without name
    }

    // Explicitly handle 'handle' field if provided in body (e.g. from TikTok/YouTube frontend)
    // Always clean @ prefix before storing to prevent @@ display issues
    if (body.handle) {
      creatorPayload.handle = cleanHandle(body.handle);
    }

    let final_avatar_url = avatar_url;
    if (existing?.avatar_url?.includes("cdn.emulaince.com")) {
      final_avatar_url = existing.avatar_url;
    }
    if (final_avatar_url) creatorPayload.avatar_url = final_avatar_url;

    const { error: creatorErr } = await supabase
      .from("creators")
      .upsert([creatorPayload], { onConflict: "id" });

    if (creatorErr) {
      return NextResponse.json({ error: creatorErr.message }, { status: 500 });
    }

    // 2) mapping table (source of truth)
    const { error: mapErr } = await supabase
      .from("user_creators")
      .upsert([{ user_id, creator_id: creatorId }], {
        onConflict: "user_id,creator_id",
      });

    if (mapErr) {
      return NextResponse.json({ error: mapErr.message }, { status: 500 });
    }

    // --- Token Deduction Logic ---
    const ADD_CREATOR_COST = 5; // Hardcoded or import from costs

    // Check balance first
    const { data: tokenData, error: tokenErr } = await supabase
      .from('user_tokens')
      .select('balance')
      .eq('user_id', user_id)
      .single();

    const currentBalance = tokenData?.balance || 0;

    if (currentBalance < ADD_CREATOR_COST) {
      // Rollback mapping if insufficient tokens
      await supabase.from('user_creators').delete().eq('user_id', user_id).eq('creator_id', creatorId);
      return NextResponse.json(
        {
          error: "Insufficient tokens",
          required: ADD_CREATOR_COST,
          available: currentBalance
        },
        { status: 402 }
      );
    }

    // Deduct tokens via RPC
    const { error: rpcError } = await supabase.rpc('increment_balance', {
      uid: user_id,
      amount: -ADD_CREATOR_COST
    });

    if (rpcError) {
      // Rollback mapping if deduction fails
      await supabase.from('user_creators').delete().eq('user_id', user_id).eq('creator_id', creatorId);
      return NextResponse.json({ error: "Failed to deduct tokens: " + rpcError.message }, { status: 500 });
    }

    // Get new balance
    const { data: updatedTokens } = await supabase
      .from('user_tokens')
      .select('balance')
      .eq('user_id', user_id)
      .single();

    const newBalance = updatedTokens?.balance ?? (currentBalance - ADD_CREATOR_COST);

    // Log transaction
    await supabase.from('credit_transactions').insert({
      user_id,
      action: 'ADD_CREATOR',
      amount: -ADD_CREATOR_COST,
      description: `Channel Added: ${body.name || body.handle} (${platform.charAt(0).toUpperCase() + platform.slice(1)})`,
      metadata: {
        creator_id: creatorId,
        platform: platform,
        handle: body.handle,
        name: body.name,
        credits_used: ADD_CREATOR_COST
      },
      created_at: new Date().toISOString()
    });
    // --- End Token Deduction Logic ---

    // 3) mark queued
    await supabase
      .from("creators")
      .update({
        sync_status: "queued",
        sync_in_progress: false,
        sync_error: null,
        last_sync_status: "queued",
        last_sync_at: new Date().toISOString(),
      })
      .eq("id", creatorId);

    // 4) Call FastAPI to enqueue sync job
    const fastapiUrl = process.env.FASTAPI_URL;

    if (!fastapiUrl) {
      console.error('[CREATORS] Missing FASTAPI_URL in environment variables');
      return NextResponse.json(
        { error: "Creator sync is currently unavailable (Missing configuration: FASTAPI_URL)" },
        { status: 503 }
      );
    }

    const requestBody = JSON.stringify({
      creatorId: creatorId,  // Next.js format
      platform: platform,
      name: body.name,
      handle: body.handle,
      user_id: user_id  // Link to user for job tracking
    });

    try {
      console.log(`[FASTAPI] Requesting Creator Sync`, {
        url: `${fastapiUrl}/api/creator-sync/start`,
        payload: {
          creatorId,
          platform,
          name: body.name,
          handle: body.handle,
          user_id
        }
      });

      const response = await fetch(`${fastapiUrl}/api/creator-sync/start`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: requestBody,
      });

      console.log(`[FASTAPI] Response received:`, {
        status: response.status,
        statusText: response.statusText,
        ok: response.ok,
        contentType: response.headers.get('content-type')
      });

      if (!response.ok) {
        // Try to get error details from response
        const contentType = response.headers.get('content-type');
        let errorMessage = `FastAPI returned ${response.status} ${response.statusText}`;

        try {
          if (contentType && contentType.includes('application/json')) {
            const errorData = await response.json();
            errorMessage = errorData.detail || errorData.error || errorMessage;
            console.error('[FASTAPI] Error response (JSON):', errorData);
          } else {
            const errorText = await response.text();
            console.error('[FASTAPI] Error response (text):', errorText);
            if (errorText) {
              errorMessage = `${errorMessage}: ${errorText.substring(0, 200)}`;
            }
          }
        } catch (parseError) {
          console.error('[FASTAPI] Failed to parse error response:', parseError);
        }

        throw new Error(errorMessage);
      }

      const result = await response.json();
      const jobId = result.job_id;  // FastAPI returns job_id

      console.log(`[FASTAPI] Creator Sync Started`, {
        jobId,
        creatorId,
        platform,
        statusUrl: `${fastapiUrl}/api/jobs/${jobId}` // Assuming standard pattern, or just logging the ID
      });

      return NextResponse.json(
        { success: true, creatorId, platform, jobId, newBalance, cost: ADD_CREATOR_COST },
        { status: 201 }
      );
    } catch (error) {
      console.error('[FASTAPI] Sync call failed:', {
        error: error.message,
        stack: error.stack,
        creatorId,
        platform
      });

      // Update status to failed
      await supabase
        .from("creators")
        .update({
          sync_status: "failed",
          sync_error: error.message,
          last_sync_status: "failed",
          sync_in_progress: false,
        })
        .eq("id", creatorId);

      return NextResponse.json(
        { error: `Sync failed: ${error.message}` },
        { status: 500 }
      );
    }

  } catch (err) {
    console.error(`[POST] /api/creators - Error: ${err.message}`, err);

    // Reset creator status if possible (body may not be accessible here due to scoping)
    // Try to extract creatorId from the error context or request
    try {
      const clonedBody = await request.clone().json().catch(() => null);
      const creatorId = clonedBody?.creatorId || clonedBody?.creator_id;
      if (creatorId) {
        await supabase
          .from("creators")
          .update({
            sync_status: "failed",
            sync_in_progress: false,
            sync_error: err.message,
            last_sync_status: "failed",
          })
          .eq("id", creatorId);
      }
    } catch (resetErr) {
      console.error(`[POST] /api/creators - Failed to reset status: ${resetErr.message}`);
    }

    return NextResponse.json(
      { error: err.message || "Invalid request" },
      { status: 500 },
    );
  }
}

export async function DELETE(request) {
  console.log(`[DELETE] /api/creators - Starting request`);
  try {
    const auth = await requireAuth(request);
    if (auth.error) {
      return auth.error;
    }

    const { searchParams } = new URL(request.url);

    const creatorId = searchParams.get("id");
    const userId = auth.userId;

    if (!creatorId) {
      return NextResponse.json(
        { error: "id (creatorId) is required" },
        { status: 400 },
      );
    }

    const { error: unsubError } = await supabase
      .from("user_creators")
      .delete()
      .eq("user_id", userId)
      .eq("creator_id", creatorId);

    if (unsubError)
      return NextResponse.json({ error: unsubError.message }, { status: 500 });

    const { error: watchlistError } = await supabase
      .from("watchlists_data")
      .delete()
      .eq("user_id", userId)
      .eq("creator_id", creatorId);

    if (watchlistError) {
      console.error(`[DELETE] /api/creators - Watchlist cleanup failed: ${watchlistError.message}`);
    }

    return NextResponse.json({ success: true, unsubscribed: true });
  } catch (err) {
    console.error(`[DELETE] /api/creators - Error: ${err.message}`, err);
    return NextResponse.json(
      { error: err.message || "Invalid request" },
      { status: 500 },
    );
  }
}

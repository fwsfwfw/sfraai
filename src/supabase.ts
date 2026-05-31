// syncUserToSupabase ו-fetchUserFromSupabase עברו לשימוש ב-proxy בשרת כדי למנוע חסינות דפדפן (Failed to fetch)

// Save complete user state to Supabase via server-side proxy — returns true on success, false on failure
export async function syncUserToSupabase(user: any, sessions: any[], totalCostUsd: number = 0): Promise<boolean> {
  try {
    console.log("[Supabase-Proxy] syncUserToSupabase via backend for:", user.username);

    const payload = {
      username: user.username.trim().toLowerCase(),
      user_info: user,
      chat_sessions: sessions,
      total_cost_usd: totalCostUsd,
      last_updated: new Date().toISOString()
    };

    const resp = await fetch("/api/supabase/upsert", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ payload })
    });

    if (!resp.ok) {
      const err = await resp.json();
      console.error("[Supabase-Proxy] Upsert failed:", err.error);
      return false;
    }

    const result = await resp.json();
    console.log("[Supabase-Proxy] Upsert success:", !!result.success);
    return true;
  } catch (err: any) {
    console.error("[Supabase-Proxy] syncUserToSupabase exception:", err.message || err);
    return false;
  }
}

// Fetch user data from Supabase via server-side proxy
export async function fetchUserFromSupabase(username: string, password?: string) {
  try {
    console.log("[Supabase-Proxy] fetchUserFromSupabase via backend for:", username);

    const resp = await fetch(`/api/supabase/fetch?username=${encodeURIComponent(username)}`);
    if (!resp.ok) {
      console.warn("[Supabase-Proxy] Fetch failed with status:", resp.status);
      return null;
    }

    const { data } = await resp.json();

    if (!data) {
      console.warn("[Supabase-Proxy] No data found for:", username);
      return null;
    }

    console.log("[Supabase-Proxy] Found user data, checking password...");

    if (password && data.user_info?.password !== password) {
      console.warn("[Supabase-Proxy] Password mismatch for:", username);
      return null;
    }

    return {
      user: data.user_info,
      sessions: data.chat_sessions || [],
      totalCostUsd: data.total_cost_usd || 0
    };
  } catch (err: any) {
    console.error("[Supabase-Proxy] fetchUserFromSupabase exception:", err.message || err);
    return null;
  }
}

// Sends a Supabase `notifications` row to recipients' devices via the
// Expo Push API. Invoked asynchronously by the
// `notifications_push_dispatch` DB trigger (pg_net) with
// { notification_id }.
//
// Runs with the service role so it can read device_tokens and update
// notifications.push_sent_at regardless of RLS. The service-role key
// never leaves the server.
import { createClient } from "jsr:@supabase/supabase-js@2";

const EXPO_PUSH_URL = "https://exp.host/--/api/v2/push/send";
const BATCH_SIZE = 100;

const supabase = createClient(
  Deno.env.get("SUPABASE_URL")!,
  Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
);

function recipientRoleToProfileRole(role: string) {
  // notifications.recipient_role is lowercase; profiles.role is
  // 'Parent' / 'Driver'.
  if (role === "parent") return "Parent";
  if (role === "driver") return "Driver";
  return null;
}

Deno.serve(async (req) => {
  if (req.method !== "POST") {
    return new Response("Method not allowed", { status: 405 });
  }

  let notificationId: string | null = null;
  try {
    const body = await req.json();
    notificationId = body?.notification_id || null;
  } catch {
    // fall through — handled below
  }

  if (!notificationId) {
    return Response.json({ error: "notification_id required" }, { status: 400 });
  }

  const { data: notification, error: notifError } = await supabase
    .from("notifications")
    .select("id, recipient_id, recipient_role, title, message, type, related_id, push_sent_at")
    .eq("id", notificationId)
    .maybeSingle();

  if (notifError) {
    return Response.json({ error: notifError.message }, { status: 500 });
  }
  if (!notification) {
    return Response.json({ skipped: "notification not found" });
  }
  if (notification.push_sent_at) {
    // Already dispatched — prevents duplicate pushes on retries.
    return Response.json({ skipped: "already sent" });
  }

  // Resolve recipient profile ids: direct recipient, or every profile
  // matching the broadcast role.
  let recipientIds: string[] = [];
  if (notification.recipient_id) {
    recipientIds = [notification.recipient_id];
  } else {
    const profileRole = recipientRoleToProfileRole(notification.recipient_role);
    if (profileRole) {
      const { data: profiles } = await supabase
        .from("profiles")
        .select("id")
        .eq("role", profileRole);
      recipientIds = (profiles || []).map((p: { id: string }) => p.id);
    }
  }

  if (recipientIds.length === 0) {
    await supabase
      .from("notifications")
      .update({ push_sent_at: new Date().toISOString() })
      .eq("id", notification.id);
    return Response.json({ sent: 0, reason: "no recipients" });
  }

  const { data: tokens, error: tokenError } = await supabase
    .from("device_tokens")
    .select("expo_push_token")
    .in("user_id", recipientIds);

  if (tokenError) {
    return Response.json({ error: tokenError.message }, { status: 500 });
  }

  const pushTokens = [...new Set((tokens || []).map((t: { expo_push_token: string }) => t.expo_push_token))];

  if (pushTokens.length === 0) {
    await supabase
      .from("notifications")
      .update({ push_sent_at: new Date().toISOString() })
      .eq("id", notification.id);
    return Response.json({ sent: 0, reason: "no device tokens" });
  }

  const messages = pushTokens.map((token: string) => ({
    to: token,
    title: notification.title,
    body: notification.message || "",
    sound: "default",
    channelId: "default",
    priority: "high",
    data: {
      notificationId: notification.id,
      type: notification.type,
      relatedId: notification.related_id,
      role: notification.recipient_role,
    },
  }));

  const deadTokens: string[] = [];
  let sentCount = 0;

  for (let i = 0; i < messages.length; i += BATCH_SIZE) {
    const batch = messages.slice(i, i + BATCH_SIZE);

    const response = await fetch(EXPO_PUSH_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify(batch),
    });

    if (!response.ok) {
      console.error("Expo push API error:", response.status, await response.text());
      continue;
    }

    const result = await response.json();
    const tickets = Array.isArray(result?.data) ? result.data : [];

    tickets.forEach((ticket: any, index: number) => {
      if (ticket?.status === "ok") {
        sentCount += 1;
      } else if (ticket?.details?.error === "DeviceNotRegistered") {
        deadTokens.push(batch[index].to);
      } else {
        console.warn("Push ticket error:", JSON.stringify(ticket));
      }
    });
  }

  // Remove tokens Expo reports as unregistered so we stop targeting them.
  if (deadTokens.length > 0) {
    await supabase
      .from("device_tokens")
      .delete()
      .in("expo_push_token", deadTokens);
  }

  await supabase
    .from("notifications")
    .update({ push_sent_at: new Date().toISOString() })
    .eq("id", notification.id);

  return Response.json({ sent: sentCount, deadTokensRemoved: deadTokens.length });
});

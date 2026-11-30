// Edge Function: Database Webhook -> Telegram. Секреты: BOT_TOKEN, CHAT_ID, WEBHOOK_SECRET
const esc = (s: unknown) => String(s ?? "—").replace(/[&<>]/g, (m) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" }[m]!));

Deno.serve(async (req) => {
  if (req.headers.get("x-webhook-secret") !== Deno.env.get("WEBHOOK_SECRET")) return new Response("forbidden", { status: 403 });
  const { type, table, record: r } = await req.json();
  if (type !== "INSERT") return new Response("skip");
  let text = "";
  if (table === "profiles") {
    text = `🆕 <b>Новая регистрация</b>\nФИО: ${esc(r.full_name)}\nРоль: ${r.role === "parent" ? "Родитель" : "Ученик"}\nEmail: ${esc(r.email)}\nТелефон: ${esc(r.phone)}`;
  } else if (table === "applications") {
    text = `📝 <b>Новая заявка</b>\nКружок: ${esc(r.club_name)}\nУченик: ${esc(r.student_name)}\nТелефон родителя: ${esc(r.parent_phone)}\nКомментарий: ${esc(r.comment)}`;
  } else return new Response("skip");
  const res = await fetch(`https://api.telegram.org/bot${Deno.env.get("BOT_TOKEN")}/sendMessage`, {
    method: "POST", headers: { "content-type": "application/json" },
    body: JSON.stringify({ chat_id: Deno.env.get("CHAT_ID"), text, parse_mode: "HTML" }),
  });
  return new Response(res.ok ? "ok" : await res.text(), { status: res.ok ? 200 : 502 });
});

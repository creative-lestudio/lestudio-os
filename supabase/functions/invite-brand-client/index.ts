// Edge Function «invite-brand-client»: el equipo (owner/admin) invita por email a un cliente y le da acceso a UNA marca.
// Body: { email, brand_id, organization_id }.  Secretos automáticos: SUPABASE_URL, SUPABASE_ANON_KEY, SUPABASE_SERVICE_ROLE_KEY.
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.4";

const cors = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type", "Access-Control-Allow-Methods": "POST, OPTIONS" };
const json = (o: unknown, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { ...cors, "Content-Type": "application/json" } });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  try {
    const url = Deno.env.get("SUPABASE_URL")!;
    const caller = createClient(url, Deno.env.get("SUPABASE_ANON_KEY")!, { global: { headers: { Authorization: req.headers.get("Authorization") ?? "" } } });
    const { data: u } = await caller.auth.getUser();
    if (!u?.user) return json({ message: "No autenticado" }, 401);

    const { email, brand_id, organization_id } = await req.json();
    const mail = String(email ?? "").trim().toLowerCase();
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(mail) || !brand_id || !organization_id) return json({ message: "Datos no válidos" }, 400);

    const sb = createClient(url, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
    const { data: adm } = await sb.from("organization_members").select("role").eq("organization_id", organization_id).eq("user_id", u.user.id).in("role", ["owner", "admin"]).maybeSingle();
    if (!adm) return json({ message: "No autorizado" }, 403);
    const { data: brand } = await sb.from("brands").select("id").eq("id", brand_id).eq("organization_id", organization_id).maybeSingle();
    if (!brand) return json({ message: "Marca no encontrada" }, 404);

    // Busca el usuario; si no existe, lo invita por email.
    let uid: string | undefined;
    const { data: list } = await sb.auth.admin.listUsers({ page: 1, perPage: 1000 });
    uid = list?.users.find((x) => x.email?.toLowerCase() === mail)?.id;
    if (!uid) {
      const { data: inv, error } = await sb.auth.admin.inviteUserByEmail(mail, { redirectTo: "https://social.lestudio-crea.com/" });
      if (error) return json({ message: error.message }, 400);
      uid = inv.user.id;
    }
    await sb.from("organization_members").upsert({ organization_id, user_id: uid, role: "client" }, { onConflict: "organization_id,user_id", ignoreDuplicates: true });
    const { error: e2 } = await sb.from("brand_members").upsert({ brand_id, user_id: uid }, { onConflict: "brand_id,user_id", ignoreDuplicates: true });
    if (e2) return json({ message: e2.message }, 400);
    return json({ ok: true });
  } catch (e) { return json({ message: String((e as Error).message ?? e) }, 500); }
});

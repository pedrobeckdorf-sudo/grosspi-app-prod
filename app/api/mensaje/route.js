import { mensaje } from "../_lib/avisos";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 30;

// Mensaje del administrador al grupo. Pide el PIN de administrador.
export async function POST(req) {
  try {
    const r = await mensaje((await req.json()) || {});
    return Response.json(r, { status: r.error === "PIN" ? 403 : r.error ? 400 : 200 });
  } catch (e) { console.error("mensaje", e.message); return Response.json({ error: "FALLO" }, { status: 500 }); }
}

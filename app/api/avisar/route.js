import { avisar, clavePublica } from "../_lib/avisos";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 30;

// La app pregunta si los avisos están configurados (y con qué clave suscribirse)
export async function GET() {
  return Response.json({ clave: clavePublica() }, { headers: { "Cache-Control": "no-store" } });
}
export async function POST(req) {
  if (!clavePublica()) return Response.json({ enviados: 0 }, { status: 503 });
  try { return Response.json({ enviados: await avisar((await req.json()) || {}) }); }
  catch (e) { console.error("avisar", e.message); return Response.json({ enviados: 0 }, { status: 500 }); }
}

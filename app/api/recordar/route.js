import { recordar, clavePublica, horaChile } from "../_lib/avisos";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 30;

// La llama Vercel una vez al día (vercel.json, 22:00 UTC = 19:00 en Chile en verano y 18:00 en invierno).
// Fuera de la tarde no hace nada, y cada salida se recuerda una sola vez.
export async function GET() {
  const h = horaChile();
  if (!clavePublica() || h < 17 || h > 21) return Response.json({ enviados: 0 });
  try { return Response.json({ enviados: await recordar() }); }
  catch (e) { console.error("recordar", e.message); return Response.json({ enviados: 0 }, { status: 500 }); }
}

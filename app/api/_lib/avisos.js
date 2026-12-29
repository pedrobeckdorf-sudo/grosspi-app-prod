// Avisos al celular (lado del servidor). Los textos se arman aquí con lo que hay en la base: la app sólo
// dice "pasó esto" con un id, así nadie puede mandar un aviso con un texto inventado.
import webpush from "web-push";

const DB = (process.env.AVISOS_DB_URL || "https://grosspi-default-rtdb.firebaseio.com").replace(/\/$/, "") + "/grosspi";
const PUBLICA = (process.env.VAPID_PUBLIC_KEY || "").trim();
const PRIVADA = (process.env.VAPID_PRIVATE_KEY || "").trim();
const MAX_GRUPO = 4;

export const clavePublica = () => (PUBLICA && PRIVADA ? PUBLICA : null);

const leer = async (ruta) => {
  const r = await fetch(`${DB}/${ruta}.json`, { cache: "no-store" });
  if (!r.ok) throw new Error(`base ${r.status}`);
  return r.json();
};
const escribir = async (ruta, valor) => {
  const r = await fetch(`${DB}/${ruta}.json`, { method: "PUT", body: JSON.stringify(valor), cache: "no-store" });
  if (!r.ok) throw new Error(`base ${r.status}`);
};
const borrar = (ruta) => fetch(`${DB}/${ruta}.json`, { method: "DELETE", cache: "no-store" }).catch(() => {});
// Marca un aviso como hecho. Devuelve false si ya estaba: aunque dos teléfonos avisen lo mismo, sale una sola vez.
const marcar = async (clave) => {
  const url = `${DB}/avisos/hechos/${clave}.json`;
  const a = await fetch(url, { headers: { "X-Firebase-ETag": "true" }, cache: "no-store" });
  if (!a.ok || (await a.json()) !== null) return false;
  const p = await fetch(url, { method: "PUT", headers: { "if-match": a.headers.get("etag") || "null_etag" }, body: JSON.stringify(Date.now()), cache: "no-store" });
  return p.ok;
};
const lista = (v) => (Array.isArray(v) ? v : Object.values(v || {})).filter(Boolean);
const idValido = (id) => typeof id === "string" && /^[A-Za-z0-9_-]{1,120}$/.test(id);

// ---- textos ----
const DIAS = ["dom", "lun", "mar", "mié", "jue", "vie", "sáb"], MESES = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];
const fecha = (iso) => { const [y, m, d] = String(iso).split("-").map(Number); return `${DIAS[new Date(Date.UTC(y, m - 1, d)).getUTCDay()]} ${d} ${MESES[m - 1]}`; };
const hora = (h) => (/^\d{1,2}:\d{2}$/.test(String(h || "")) ? String(h).replace(/^0/, "") : "");
const mayus = (t) => t.charAt(0).toUpperCase() + t.slice(1);
const juntar = (xs) => (xs.length < 2 ? xs.join("") : `${xs.slice(0, -1).join(", ")} y ${xs[xs.length - 1]}`);
const hoyChile = (masDias = 0) => new Intl.DateTimeFormat("en-CA", { timeZone: "America/Santiago" }).format(new Date(Date.now() + masDias * 86400000));
// Igual que en la app: nombre e inicial del apellido, o inicial y apellido si hay dos que se confunden
const nombres = (players) => {
  const todos = lista(players), corto = (n) => { const p = String(n || "").trim().split(/\s+/); return p.length > 1 ? `${p[0]} ${p[p.length - 1][0]}.` : p[0] || ""; };
  return (pid) => {
    const n = todos.find((p) => p.id === pid)?.name; if (!n) return "un jugador";
    const c = corto(n), p = n.trim().split(/\s+/);
    return todos.filter((o) => corto(o.name) === c).length > 1 ? `${p[0][0]}. ${p[p.length - 1]}` : c;
  };
};
const jugadoresSalida = (s) => {
  const base = lista(s.playerIds), c = s.cambios || {};
  return [...base.filter((p) => c[p] !== "out"), ...Object.keys(c).filter((p) => c[p] === "in" && !base.includes(p))];
};

// ---- envío ----
async function mandar(quienes, aviso) {
  const subs = Object.entries((await leer("avisos/subs")) || {}).filter(([k, s]) => s && s.sub && s.sub.endpoint && s.sub.keys && quienes(s, k));
  if (!subs.length) return 0;
  webpush.setVapidDetails("https://grosspi.vercel.app", PUBLICA, PRIVADA);
  const res = await Promise.all(subs.map(async ([k, s]) => {
    try { await webpush.sendNotification(s.sub, JSON.stringify(sinDoble(typeof aviso === "function" ? aviso(s) : aviso)), { TTL: 86400, urgency: "high" }); return 1; }
    catch (e) {
      // El teléfono ya no recibe (se borró la app o se quitó el permiso): se saca de la lista
      if (e.statusCode === 404 || e.statusCode === 410) await borrar(`avisos/subs/${k}`);
      else console.error("aviso", e.statusCode || e.message);
      return 0;
    }
  }));
  return res.reduce((a, b) => a + b, 0);
}
// "Mario H." al final de la frase no lleva dos puntos seguidos
const sinDoble = ({ literal, ...a }) => (literal ? a : { ...a, body: a.body.replace(/\.\./g, ".") });
const quiere = (s, tipo) => !s.tipos || s.tipos[tipo] !== false;

export async function avisar({ tipo, id, pids, de }) {
  if (!idValido(id)) return 0;
  if (tipo === "tarjeta") {
    const t = await leer(`pendingIndex/${id}`);
    if (!t || !(await marcar(`tarjeta-${id}`))) return 0;
    const n = nombres(await leer("players"));
    return mandar((s, k) => s.rol === "admin" && quiere(s, "tarjeta") && k !== de,
      { title: "Tarjeta por revisar", body: `${t.roundName || "Ronda"} · ${juntar(lista(t.playerIds).map(n))}`, url: "/?ir=cargar", tag: `tarjeta-${id}` });
  }
  if (tipo === "salida") {
    const s = await leer(`salidas/${id}`);
    if (!s || !s.date || s.date < hoyChile() || Date.now() - Date.parse(s.creadoAt || 0) > 30 * 60000) return 0;
    const van = jugadoresSalida(s), cupos = MAX_GRUPO - van.length;
    if (cupos <= 0 || !van.length || !(await marcar(`salida-${id}`))) return 0;
    const n = nombres(await leer("players"));
    return mandar((x, k) => quiere(x, "salida") && !van.includes(x.pid) && x.pid !== s.creadoPor && k !== de,
      { title: `Nueva salida: ${fecha(s.date)}${hora(s.hora) ? `, ${hora(s.hora)} hrs` : ""}`, body: `${s.amistoso ? "Amistoso. " : ""}${van.length === 1 ? "Va" : "Van"} ${juntar(van.map(n))}. ${cupos === 1 ? "Queda 1 cupo." : `Quedan ${cupos} cupos.`}`, url: "/?ir=salidas", tag: `salida-${id}` });
  }
  if (tipo === "cargada") {
    const r = lista(await leer("rounds")).find((x) => x.id === id);
    if (!r) return 0;
    // Sólo tarjetas que de verdad se acaban de cargar
    const nuevos = lista(pids).filter((p) => idValido(p) && r.scores?.[p] && Date.now() - Date.parse(r.scores_log?.[p]?.loadedAt || 0) < 30 * 60000);
    const van = [];
    for (const p of nuevos) if (await marcar(`cargada-${id}-${p}-${Date.parse(r.scores_log[p].loadedAt)}`)) van.push(p);
    if (!van.length) return 0;
    return mandar((s, k) => quiere(s, "cargada") && van.includes(s.pid) && k !== de,
      (s) => ({ title: "Tu tarjeta ya está cargada", body: `${r.name}, jugada el ${fecha(r.scores_log[s.pid]?.playedAt || r.date)}. Toca para ver tu resultado.`, url: `/?ir=ronda&rid=${encodeURIComponent(id)}`, tag: `cargada-${id}` }));
  }
  if (tipo === "prueba") {
    if (!(await marcar(`prueba-${id}-${Math.floor(Date.now() / 20000)}`))) return 0;
    return mandar((s, k) => k === id, { title: "Los avisos funcionan", body: "Así te van a llegar los avisos de la Copa Grosspi.", url: "/", tag: "prueba" });
  }
  return 0;
}

// Mensaje escrito por el administrador, para todos o sólo para los que van a una salida. Queda en la base (la app lo
// muestra en Inicio por unos días) y sale como aviso. El id lo pone la app: reintentar no lo manda dos veces.
export async function mensaje({ pin, id, texto, salida, de }) {
  const t = String(texto || "").trim().slice(0, 240);
  if (!idValido(id) || !t) return { error: "TEXTO" };
  const real = await leer("adminPin");
  if (!real || String(pin || "") !== String(real)) return { error: "PIN" };
  let para = null, titulo = "Mensaje de la Copa Grosspi";
  if (salida) {
    const s = idValido(salida) ? await leer(`salidas/${salida}`) : null;
    para = s ? jugadoresSalida(s) : [];
    if (!para.length) return { error: "SALIDA" };
    titulo = `Sobre tu salida del ${fecha(s.date)}`;
  }
  if (!(await marcar(`mensaje-${id}`))) return { repetido: true, enviados: 0 };
  try { await escribir(`mensajes/${id}`, { id, texto: t, titulo, at: new Date().toISOString(), ...(para ? { para } : {}) }); }
  catch (e) { await borrar(`avisos/hechos/mensaje-${id}`); throw e; }
  let enviados = 0;
  try { if (clavePublica()) enviados = await mandar((s, k) => k !== de && (!para || para.includes(s.pid)), { title: titulo, body: t, url: "/?ir=inicio", tag: `mensaje-${id}`, literal: true }); }
  catch (e) { console.error("mensaje", e.message); } // ya quedó en Inicio aunque el aviso falle
  const viejos = Object.values((await leer("mensajes").catch(() => null)) || {}).filter((m) => m && m.id && Date.now() - Date.parse(m.at || 0) > 30 * 86400000);
  await Promise.all(viejos.map((m) => borrar(`mensajes/${m.id}`)));
  return { enviados };
}

// Una vez al día, en la tarde. Son tres cosas y cada una se avisa una sola vez, para no llenar de avisos:
//  1. la salida de mañana, a los que van
//  2. una tarjeta anotada en la app que nunca se envió, a quien la anotaba
//  3. lo que lleva más de un día esperando al administrador, en un solo aviso
export async function recordar() {
  const manana = hoyChile(1), n = nombres(await leer("players"));
  let total = 0;
  for (const s of lista(await leer("salidas"))) {
    if (!s.id || s.date !== manana || !idValido(s.id)) continue;
    const van = jugadoresSalida(s), cupos = MAX_GRUPO - van.length;
    if (!van.length || !(await marcar(`recordar-${s.id}-${s.date}`))) continue;
    total += await mandar((x) => quiere(x, "recordar") && van.includes(x.pid), (x) => {
      const otros = van.filter((p) => p !== x.pid).map(n);
      return { title: `Mañana juegas${hora(s.hora) ? ` a las ${hora(s.hora)} hrs` : ""}`,
        body: `${mayus(fecha(s.date))} en Las Lomas${otros.length ? `, con ${juntar(otros)}` : ""}.${cupos > 0 ? ` ${cupos === 1 ? "Queda 1 cupo." : `Quedan ${cupos} cupos.`}` : ""}`, url: "/?ir=salidas", tag: `recordar-${s.id}` };
    });
  }
  const HORA = 3600000, hace = (iso) => Date.now() - (Date.parse(iso || "") || Date.now());
  for (const v of lista(await leer("enVivo"))) {
    if (!v.id || !idValido(v.id) || v.estado !== "jugando" || !v.date || v.date > hoyChile() || hace(v.updatedAt) < 3 * HORA) continue;
    const filas = lista(v.playerIds).map((p) => (v.grid?.[p] ? Object.values(v.grid[p]) : []).filter((x) => Number(x) >= 0 && x !== "").length);
    if (!filas.some((x) => x > 0) || !(await marcar(`sinenviar-${v.id}`))) continue;
    const duenos = [...new Set(lista(v.playerIds).map((p) => v.quien?.[p] || v.anotador).filter(Boolean))], a = duenos.length ? duenos : lista(v.playerIds);
    total += await mandar((x) => quiere(x, "recordar") && a.includes(x.pid), { title: "Tienes una tarjeta sin enviar",
      body: `${v.roundName || "La tarjeta"} del ${fecha(v.date)} ${filas.every((x) => x === 18) ? "está completa, pero falta enviarla al administrador." : "quedó a medio anotar. Termínala y envíala al administrador."}`, url: "/?ir=cargar", tag: `sinenviar-${v.id}` });
  }
  const esperan = { t: [], o: [] };
  for (const t of lista(await leer("pendingIndex"))) if (idValido(t.id) && hace(t.submittedAt) > 24 * HORA && (await marcar(`espera-${t.id}`))) esperan.t.push(t);
  for (const o of lista(await leer("objeciones"))) if (idValido(o.id) && hace(o.at) > 24 * HORA && (await marcar(`espera-o-${o.id}`))) esperan.o.push(o);
  if (esperan.t.length + esperan.o.length) {
    const partes = [esperan.t.length && (esperan.t.length === 1 ? "1 tarjeta" : `${esperan.t.length} tarjetas`), esperan.o.length && (esperan.o.length === 1 ? "1 resultado objetado" : `${esperan.o.length} resultados objetados`)].filter(Boolean);
    total += await mandar((x) => x.rol === "admin" && quiere(x, "tarjeta"), { title: "Pendiente de revisar", body: `${juntar(partes)} ${esperan.t.length + esperan.o.length === 1 ? "lleva" : "llevan"} más de un día esperando.`, url: esperan.t.length ? "/?ir=cargar" : "/", tag: "espera" });
  }
  // Limpieza de marcas de más de 60 días
  const viejas = Object.entries((await leer("avisos/hechos")) || {}).filter(([, t]) => Date.now() - Number(t) > 60 * 86400000).map(([k]) => k);
  await Promise.all(viejas.map((k) => borrar(`avisos/hechos/${k}`)));
  return total;
}
export const horaChile = () => Number(new Intl.DateTimeFormat("en-US", { timeZone: "America/Santiago", hour: "numeric", hourCycle: "h23" }).format(new Date()));

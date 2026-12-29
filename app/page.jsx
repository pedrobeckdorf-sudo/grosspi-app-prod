"use client";

import React, { useState, useEffect, useMemo, useCallback, useRef } from "react";

const LOGO_SRC = "/logo.jpg";

const COURSE = {"name": "Las Lomas de La Dehesa", "pars": [4, 4, 3, 4, 4, 3, 4, 5, 5, 4, 5, 4, 5, 4, 3, 4, 3, 4], "handicapIndex": [15, 3, 17, 5, 11, 13, 7, 1, 9, 10, 6, 14, 4, 16, 8, 2, 18, 12]};
const INIT_PLAYERS = [{"id": "p01", "name": "Agustín Larraín", "handicap": 19}, {"id": "p02", "name": "Carlos Gana", "handicap": 19}, {"id": "p03", "name": "Carlos Pucci", "handicap": 27}, {"id": "p04", "name": "Gonzalo Errázuriz", "handicap": 21}, {"id": "p05", "name": "Jaime Gutiérrez", "handicap": 21}, {"id": "p06", "name": "Jaime Silva", "handicap": 15}, {"id": "p07", "name": "Jorge Labra", "handicap": 18}, {"id": "p08", "name": "Jorge Mandiola", "handicap": 15}, {"id": "p09", "name": "Jorge Méndez", "handicap": 23}, {"id": "p10", "name": "José Ignacio Amenábar", "handicap": 20}, {"id": "p11", "name": "José Manuel Donoso", "handicap": 17}, {"id": "p12", "name": "Juan A. Ruiz-Tagle", "handicap": 14}, {"id": "p13", "name": "Mario Hanckes", "handicap": 17}, {"id": "p14", "name": "Ricardo Delano", "handicap": 20}, {"id": "p15", "name": "Ricardo Marín", "handicap": 18}, {"id": "p16", "name": "Rodrigo Alarcón", "handicap": 22}, {"id": "p17", "name": "Rodrigo López", "handicap": 28}, {"id": "p18", "name": "Rony Obach", "handicap": 20}, {"id": "p19", "name": "Sergio Beckdorf", "handicap": 17}, {"id": "p20", "name": "Sergio Mangelsdorff", "handicap": 31}, {"id": "p21", "name": "Sergio Urzúa", "handicap": 12}, {"id": "p22", "name": "Leonardo Marchant", "handicap": 9}, {"id": "p23", "name": "Jorge Marchant", "handicap": 10}];

// Datos históricos 2025 (rondas + resumen anual) — se cargan bajo demanda desde /data2025.json
// para no inflar el bundle JS. Módulo-level para que los componentes los lean síncronamente.
let ROUNDS_2025 = [];
let ANNUAL_2025 = {};
let _hist2025Promise = null;
function loadHistoric2025() {
  if (_hist2025Promise) return _hist2025Promise;
  _hist2025Promise = fetch("/data2025.json")
    .then(r => r.json())
    .then(d => { ROUNDS_2025 = d.rounds || []; ANNUAL_2025 = d.annual2025 || {}; return d; })
    .catch(e => { console.error("loadHistoric2025:", e); return {rounds:[], annual2025:{}}; });
  return _hist2025Promise;
}

const HCP_2026_DEFAULT = {
  "p01": {gp2025:19,fed:20,inicial:19}, "p02": {gp2025:23,fed:19,inicial:19},
  "p03": {gp2025:27,fed:27,inicial:27}, "p04": {gp2025:21,fed:21,inicial:21},
  "p05": {gp2025:21,fed:21,inicial:21}, "p06": {gp2025:15,fed:17,inicial:15},
  "p07": {gp2025:18,fed:20,inicial:18}, "p08": {gp2025:15,fed:15,inicial:15},
  "p09": {gp2025:26,fed:23,inicial:23}, "p10": {gp2025:20,fed:22,inicial:20},
  "p11": {gp2025:17,fed:18,inicial:17}, "p12": {gp2025:19,fed:14,inicial:14},
  "p13": {gp2025:19,fed:17,inicial:17}, "p14": {gp2025:21,fed:20,inicial:20},
  "p15": {gp2025:18,fed:20,inicial:18}, "p16": {gp2025:22,fed:22,inicial:22},
  "p17": {gp2025:28,fed:29,inicial:28}, "p18": {gp2025:22,fed:20,inicial:20},
  "p19": {gp2025:17,fed:17,inicial:17}, "p20": {gp2025:31,fed:32,inicial:31},
  "p21": {gp2025:15,fed:12,inicial:12},
  "p22": {gp2025:9,fed:9,inicial:9},   "p23": {gp2025:10,fed:10,inicial:10}
};

// ======== TEMPORADAS ========
// Cada año se configura en grosspi/temporadas/{año}: fechas, rondas, mejores N, HCP iniciales,
// reglamento. 2025 vive en data2025.json y 2026 en grosspi/hcp2026 + constantes; ambos quedan como están.
// Caché a nivel de módulo (como ROUNDS_2025) para que las funciones de cálculo la lean sin props.
let TEMPORADAS_CACHE = {};
function temporadaDe(y) { return TEMPORADAS_CACHE?.[y] || null; }
function mejoresAnio(y) { const n = Number(temporadaDe(y)?.mejores); return n > 0 ? n : 7; }
function rondasAnio(y) {
  const r = temporadaDe(y)?.rondas;
  return Array.isArray(r) && r.filter(Boolean).length ? r.filter(Boolean) : ROUND_NAMES;
}
// Abierto de Verano: temporada amistosa de prueba (temporadas/{año}.verano = true)
const VERANO_NOMBRE = "Abierto de Verano Grosspi";
const VERANO_RONDAS = ["Verano 1", "Verano 2", "Verano 3", "Verano 4", "Verano 5", "Verano 6"];
const VERANO_MEJORES = 3;
function esVerano(y) { return !!temporadaDe(y)?.verano; }
function nombreCampeonato(y) { return esVerano(y) ? (temporadaDe(y).nombre || VERANO_NOMBRE) : `Campeonato Grosspi ${y}`; }
function etiquetaCopa(fecha) { return esVerano(anioDeFecha(fecha)) ? "Abierto de Verano" : "Copa Grosspi"; }
const esFechaVerano = (rn) => /^verano/i.test(String(rn || ""));
function anioDeFecha(d) {
  const s = String(d || ""), n = Number(s.slice(0, 4));
  if (!(n > 1900)) return null;
  // El Abierto de Verano puede partir en diciembre: desde su inicio, las fechas son de la temporada siguiente
  const t = TEMPORADAS_CACHE && TEMPORADAS_CACHE[n + 1];
  if (t && t.verano && t.inicio && s.slice(0, 10) >= t.inicio) return n + 1;
  return n;
}

// Objeto HCP del año elegido con el HCP de TODAS las temporadas colgado (no enumerable, así
// no se cuela en spreads ni en Object.entries). calcDynamicHcp lo usa para que cada temporada
// parta de su propio HCP inicial y no encadene rondas de años distintos.
function conTemporadas(base, porAnio, picado) {
  const o = { ...(base || {}) };
  Object.defineProperty(o, "__porAnio", { value: porAnio, enumerable: false });
  Object.defineProperty(o, "__picado", { value: picado || (porAnio && porAnio.__picado) || null, enumerable: false });
  return o;
}

// Desde 2026 la tarjeta de la Copa del Picado cuenta para el HCP como una ronda más, y con ese HCP se termina el año.
// Sólo cuentan tarjetas completas (18 hoyos anotados) de una edición con fecha.
const PICADO_HCP_DESDE = 2026;
function picadoQueCuenta(playerId, y, hcpData) {
  const ed = y >= PICADO_HCP_DESDE && hcpData && hcpData.__picado ? hcpData.__picado[y] : null;
  const holes = ed && ed.date && ed.scores && ed.scores[playerId] && ed.scores[playerId].holes;
  if (!Array.isArray(holes) || holes.length !== 18 || holes.some(v => v === null || v === undefined || v === "")) return null;
  return { date: String(ed.date).slice(0, 10), holes };
}
// Centinela "después del Picado" (mismo día, al final) para pedir el HCP que resulta de esa tarjeta
const despuesDelPicado = (pic) => "__after__" + pic.date + "T23:59:59";
// Centinela "después de lo último que jugó": el día siguiente a su última ronda, o después del Picado si fue posterior
function despuesDeLoJugado(playerId, fechaUltima, hcpData) {
  const d1 = new Date(new Date(fechaUltima).getTime() + 86400000).toISOString().slice(0, 10);
  const pic = picadoQueCuenta(playerId, anioDeFecha(fechaUltima), hcpData);
  if (!pic) return d1;
  const d2 = pic.date + "T23:59:59";
  return d2 > d1 ? d2 : d1;
}

// ---- HCP 2027 (Art. 18 del reglamento 2027) ----
// h0: HCP inicial. hs: HCP de cada tarjeta anterior (36 − puntos gross), en orden de juego.
// feds: HCP de Federación ingresado para cada una de esas tarjetas (o null). fedObjetivo: el de la tarjeta que se va a jugar.
// Devuelve el HCP con que se juega la fecha siguiente a esas tarjetas.
const HCP_2027_DESDE = 2027;
// Si un jugador jugó con el HCP de Federación (menor), el tope de +1 de la fecha siguiente se mide desde ese HCP
// ("el modelo se ajustará automáticamente en esa fecha"). Con false se mediría desde el HCP calculado por la app.
const TOPE_SOBRE_HCP_JUGADO = true;
function hcp2027(h0, hs, feds, fedObjetivo) {
  const modelo = (k) => { // con k tarjetas ya jugadas
    if (k <= 1) return h0;                                   // fechas 1 y 2: HCP inicial
    const h = hs.slice(0, k);
    const pozo = k === 2 ? [h0, h0, h[0], h[1]]              // fecha 3: 2 mejores de (inicial, inicial, T1, T2)
      : k === 3 ? [h0, h0, h[0], h[1], h[2]]                 // fecha 4: 2 mejores de (inicial, inicial, T1, T2, T3)
      : k === 4 ? [h0, h[0], h[1], h[2], h[3]]               // fecha 5: 2 mejores de (inicial, T1..T4)
      : h.slice(-5);                                         // fecha 6 en adelante: 2 mejores de las últimas 5
    const s = [...pozo].sort((a, b) => a - b);
    return Math.round((s[0] + s[1]) / 2);
  };
  let anterior = null;
  for (let k = 0; k <= hs.length; k++) {
    let v = modelo(k);
    if (anterior != null && v > anterior + 1) v = anterior + 1; // tope: +1 sobre la fecha anterior
    const calculado = v;
    const fed = k < hs.length ? (feds ? feds[k] : null) : fedObjetivo;
    if (fed != null && fed < v) v = fed;                         // se juega con el menor entre la app y la Federación
    if (k === hs.length) return v;
    anterior = TOPE_SOBRE_HCP_JUGADO ? v : calculado;
  }
  return h0;
}

// HCP de Federación anotado antes de jugar: número entero (o nada). Se guarda en scores_log[pid].hcpFed
const numFed = (v) => { if (v === "" || v == null || isNaN(Number(v))) return null; const n = Math.round(Number(v)); return n >= 0 && n <= 54 ? n : null; };
const conFed = (hcp, fed) => { const n = numFed(fed); return hcp != null && n != null && n < hcp ? n : hcp; };
function fedLimpio(sel, valores) { const o = {}; (sel || []).forEach(pid => { const n = numFed(valores && valores[pid]); if (n != null) o[pid] = n; }); return o; }

// Dynamic HCP calculation per Art. 15
// HCP from gross points: 36 - grossPts
// T1: Inicial, T2: avg(Inicial, T1) cap +2, T3: avg(Inicial,T1,T2)
// T4: best 3 of (Inicial,T1,T2,T3), T5: best 3 of last 4, T6+: best 3 of last 5
// Cache: calcDynamicHcp se llama cientos de veces por render (jugadores x rondas x 2)
// y cada llamada recorre y ordena todas las rondas. El WeakMap se invalida solo
// cuando cambia la identidad del array de rondas o del objeto de handicaps.
const _hcpCache = new WeakMap();
function calcDynamicHcp(playerId, targetRoundId, allRounds, players, hcpData) {
  let byHcp = _hcpCache.get(allRounds);
  if (!byHcp) { byHcp = new WeakMap(); _hcpCache.set(allRounds, byHcp); }
  let memo = byHcp.get(hcpData);
  if (!memo) { memo = new Map(); byHcp.set(hcpData, memo); }
  const key = playerId + "|" + targetRoundId;
  if (memo.has(key)) return memo.get(key);
  const result = _calcDynamicHcp(playerId, targetRoundId, allRounds, players, hcpData);
  memo.set(key, result);
  return result;
}

function _calcDynamicHcp(playerId, targetRoundId, allRounds, players, hcpData) {

  // Get the effective played date for a round for a specific player
  // Uses scores_log[playerId].playedAt if available, falls back to round.date
  const getPlayedDate = (r) => r.scores_log?.[playerId]?.playedAt || r.date;
  // HCP de Federación que se ingresó para la tarjeta de este jugador en esa ronda (desde 2027)
  const fedDe = (r) => { const v = r && r.scores_log?.[playerId]?.hcpFed; return v === "" || v == null || isNaN(Number(v)) ? null : Number(v); };

  // Find the target round's effective date for this player
  let targetDate, targetFed = null;
  if (typeof targetRoundId === "number") {
    const tr = allRounds[targetRoundId];
    targetDate = tr ? getPlayedDate(tr) : null;
    targetFed = fedDe(tr);
  } else if (targetRoundId && targetRoundId.startsWith("__after__")) {
    // Synthetic sentinel: date is encoded after the prefix
    targetDate = targetRoundId.replace("__after__", "");
  } else {
    const tr = allRounds.find(r => r.id === targetRoundId);
    targetDate = tr ? getPlayedDate(tr) : null;
    targetFed = fedDe(tr);
  }

  const picadoCard = picadoQueCuenta(playerId, anioDeFecha(targetDate), hcpData);

  // Con temporadas: sólo cuentan las rondas del año de la ronda objetivo, y el HCP inicial de ese año
  if (hcpData && hcpData.__porAnio) {
    const y = anioDeFecha(targetDate);
    if (y) {
      hcpData = hcpData.__porAnio[y] || {};
      allRounds = allRounds.filter(r => anioDeFecha(r.date) === y);
    }
  }
  const h0 = hcpData?.[playerId]?.inicial ?? 20;

  // Build player's personal sequence sorted by their individual played date
  const playerRounds = allRounds
    .filter(r => r.scores?.[playerId])
    .sort((a, b) => new Date(getPlayedDate(a)) - new Date(getPlayedDate(b)));

  // Secuencia personal: sus rondas y, si cuenta, su tarjeta de la Copa del Picado, en orden de juego
  const secuencia = playerRounds.map(r => ({ fecha: getPlayedDate(r), golpes: r.scores[playerId], fed: fedDe(r) }));
  if (picadoCard) {
    secuencia.push({ fecha: picadoCard.date, golpes: picadoCard.holes.map(v => Number(v) || 0) });
    secuencia.sort((a, b) => new Date(a.fecha) - new Date(b.fecha));
  }

  // Collect grossPts from rounds played BEFORE the target date (player-chronological)
  const playedHcps = [], playedFeds = [];
  for (const x of secuencia) {
    if (targetDate && new Date(x.fecha) >= new Date(targetDate)) break;
    let grossPts = 0;
    x.golpes.forEach((s, hi) => {
      grossPts += stablefordGross(s, COURSE.pars[hi]);
    });
    playedHcps.push(36 - grossPts);
    playedFeds.push(x.fed ?? null);
  }

  // Desde 2027 rige el cálculo del Art. 18 del reglamento 2027
  if (anioDeFecha(targetDate) >= HCP_2027_DESDE) return hcp2027(h0, playedHcps, playedFeds, targetFed);

  const n = playedHcps.length;
  if (n === 0) return h0;
  if (n === 1) return Math.min(Math.round((h0 + playedHcps[0]) / 2), h0 + 2);
  if (n === 2) return Math.round((h0 + playedHcps[0] + playedHcps[1]) / 3);
  if (n === 3) { // 4ª: best 3 of [h0, T1, T2, T3]
    const all = [h0, ...playedHcps].sort((a,b) => a-b);
    return Math.round((all[0] + all[1] + all[2]) / 3);
  }
  if (n === 4) { // 5ª: best 3 of last 4
    const last4 = playedHcps.slice(-4).sort((a,b) => a-b);
    return Math.round((last4[0] + last4[1] + last4[2]) / 3);
  }
  // 6ª+: best 3 of last 5
  const last5 = playedHcps.slice(-5).sort((a,b) => a-b);
  return Math.round((last5[0] + last5[1] + last5[2]) / 3);
}

// Tiebreaker: best 3, then best 2, then best 1 (Art. 16)
function tiebreaker(a, b) {
  if (a.totalNet !== b.totalNet) return b.totalNet - a.totalNet;
  for (let k = 3; k >= 1; k--) {
    const aTop = a.best7Net.slice(0, k).reduce((s,v) => s+v, 0);
    const bTop = b.best7Net.slice(0, k).reduce((s,v) => s+v, 0);
    if (aTop !== bTop) return bTop - aTop;
  }
  return 0;
}

// Compute ranking score: sum all if <7 rounds played, best 7 if >=7
// Conjunto de rondas que efectivamente suman (mejores n).
// No se puede decidir por valor: con un empate en el puntaje del corte,
// includes() marca como contadas a las dos rondas y no se descarta ninguna.
function bestLabels(byMonth, n = 7) {
  const entries = Object.entries(byMonth || {});
  if (entries.length <= n) return new Set(entries.map(([k]) => k));
  return new Set(entries.sort((a, b) => b[1] - a[1]).slice(0, n).map(([k]) => k));
}

function rankingScore(netVals, n = 7) {
  const sorted = [...netVals].sort((a,b) => b-a);
  if (netVals.length < n) {
    return { total: netVals.reduce((s,v)=>s+v,0), best7: sorted, usedAll: true };
  }
  const best7 = sorted.slice(0,n);
  return { total: best7.reduce((s,v)=>s+v,0), best7, usedAll: false };
}

const PAR_TOTAL = COURSE.pars.reduce((a,b) => a+b, 0);

function stablefordNet(strokes, par, hcp, hcpIdx, totalHoles=18) {
  if (!strokes || strokes <= 0) return 0;
  const extra = Math.floor(hcp / totalHoles) + (hcpIdx <= (hcp % totalHoles) ? 1 : 0);
  const net = strokes - extra;
  const diff = net - par;
  if (diff <= -3) return 5;
  if (diff === -2) return 4;
  if (diff === -1) return 3;
  if (diff === 0) return 2;
  if (diff === 1) return 1;
  return 0;
}

function stablefordGross(strokes, par) {
  if (!strokes || strokes <= 0) return 0;
  const diff = strokes - par;
  if (diff <= -3) return 5;
  if (diff === -2) return 4;
  if (diff === -1) return 3;
  if (diff === 0) return 2;
  if (diff === 1) return 1;
  return 0;
}

// Colores más oscuros que los originales para que se lean bien al sol y con vista cansada
function scoreColor(strokes, par) {
  if (!strokes) return "#64748b";
  const d = strokes - par;
  if (d <= -2) return "#8a6508";
  if (d === -1) return "#1f6f43";
  if (d === 0) return "#1f2937";
  if (d === 1) return "#2f5f9e";
  return "#9b2c2c";
}

function scoreLabel(strokes, par) {
  if (!strokes) return "";
  const d = strokes - par;
  if (d <= -2) return "Eagle";
  if (d === -1) return "Birdie";
  if (d === 0) return "Par";
  if (d === 1) return "Bogey";
  if (d === 2) return "D.Bogey";
  return "+" + d;
}

// ======== FIREBASE REALTIME DATABASE ========
const FIREBASE_CONFIG = {
  apiKey: "AIzaSyBIp-mGYOb9w7gLNeSOttngtXQIJvjrfLI",
  authDomain: "grosspi.firebaseapp.com",
  databaseURL: "https://grosspi-default-rtdb.firebaseio.com",
  projectId: "grosspi",
  storageBucket: "grosspi.firebasestorage.app",
  messagingSenderId: "699405139472",
  appId: "1:699405139472:web:cbe25f92e1bf4c70961495",
};

// Lazy Firebase initializer — runs only in browser
let _db = null;
async function getDB() {
  if (_db) return _db;
  if (typeof window === "undefined") return null;
  const { initializeApp, getApps } = await import("firebase/app");
  const { getDatabase } = await import("firebase/database");
  const app = getApps().length ? getApps()[0] : initializeApp(FIREBASE_CONFIG);
  _db = getDatabase(app);
  return _db;
}

async function fbGet(path, fallback = null) {
  try {
    const db = await getDB();
    if (!db) return fallback;
    const { ref, get } = await import("firebase/database");
    const snap = await get(ref(db, path));
    return snap.exists() ? snap.val() : fallback;
  } catch (e) { console.error("fbGet:", e); return fallback; }
}

// Lectura que SÍ avisa si falla (sin red, reglas, tiempo agotado). fbGet devuelve el valor por
// defecto en silencio; para verificar el PIN eso equivalía a aceptar el PIN de fábrica sin conexión.
async function fbGetStrict(path, timeoutMs = 8000) {
  const db = await getDB();
  if (!db) throw new Error("Sin conexión a la base de datos");
  const { ref, get } = await import("firebase/database");
  let timer;
  const timeout = new Promise((_, rej) => { timer = setTimeout(() => rej(new Error("TIMEOUT")), timeoutMs); });
  try {
    const snap = await Promise.race([get(ref(db, path)), timeout]);
    return snap.exists() ? snap.val() : null;
  } finally { clearTimeout(timer); }
}

async function fbSet(path, value) {
  try {
    const db = await getDB();
    if (!db) return;
    const { ref, set } = await import("firebase/database");
    await set(ref(db, path), value);
  } catch (e) { console.error("fbSet:", e); }
}

// Atomic multi-path write — prevents race conditions between separate fbSet calls
// updates = { "grosspi/rounds": [...], "grosspi/pending": [...] }
async function fbMultiSet(updates) {
  try {
    const db = await getDB();
    if (!db) return;
    const { ref, update } = await import("firebase/database");
    await update(ref(db, "/"), updates);
  } catch (e) {
    console.error("fbMultiSet failed, trying fallback:", e);
    for (const [path, value] of Object.entries(updates)) {
      await fbSet(path, value);
    }
  }
}

// Escritura multi-path que SÍ reporta errores (reglas, red) y no queda colgada sin señal.
// fbMultiSet se traga los errores; para la carga del Picado el admin necesita saber si quedó guardado.
async function fbUpdateStrict(updates, timeoutMs = 10000) {
  const db = await getDB();
  if (!db) throw new Error("Sin conexión a la base de datos");
  const { ref, update } = await import("firebase/database");
  let timer;
  const timeout = new Promise((_, rej) => { timer = setTimeout(() => rej(new Error("TIMEOUT")), timeoutMs); });
  try { await Promise.race([update(ref(db, "/"), updates), timeout]); }
  finally { clearTimeout(timer); }
}

// ===== Tarjetas por enviar =====
// La tarjeta se guarda primero en el teléfono y recién después se manda. Sale de la lista sólo cuando la base
// confirma que llegó: sin señal, o si se cierra la app, sigue aquí y se reintenta sola.
const COLA_KEY = "grosspi:porEnviar";
const enVuelo = {}; // envíos en curso en esta sesión: no se repiten (Firebase los completa solo al volver la señal)
function leerCola() { const c = lsGet(COLA_KEY, []); return Array.isArray(c) ? c.filter(e => e && e.id) : []; }
function guardarCola(lista) {
  try { localStorage.setItem(COLA_KEY, JSON.stringify(lista)); } catch { return false; } // sin espacio en el teléfono
  try { window.dispatchEvent(new Event("grosspi:cola")); } catch {}
  return true;
}
function enviarDeCola(e) {
  if (enVuelo[e.id]) return enVuelo[e.id];
  const { intentos, ...limpia } = e;
  guardarCola(leerCola().map(x => (x.id === e.id ? { ...x, intentos: (x.intentos || 0) + 1 } : x)));
  enVuelo[e.id] = fbUpdateStrict({ [`${DB.pending}/${e.id}`]: limpia, [`${DB.pendingIndex}/${e.id}`]: resumenSolicitud(limpia) }, 86400000)
    .then(() => { guardarCola(leerCola().filter(x => x.id !== e.id)); mandarAviso("tarjeta", e.id); })
    .finally(() => { delete enVuelo[e.id]; });
  return enVuelo[e.id];
}
// Reintenta lo que quedó de antes. Si ya se había intentado, primero mira si alcanzó a llegar (o si el admin ya
// la cargó), para no mandarla dos veces.
async function reintentarCola(yaCargada) {
  for (const e of leerCola()) {
    if (enVuelo[e.id]) continue;
    try {
      if (e.intentos) {
        const llego = await fbGetStrict(`${DB.pendingIndex}/${e.id}`);
        if (llego || (yaCargada && yaCargada(e))) { guardarCola(leerCola().filter(x => x.id !== e.id)); continue; }
      }
      enviarDeCola(e).catch(() => {});
    } catch {}
  }
}
function useCola() {
  const [cola, setCola] = useState([]);
  useEffect(() => {
    const leer = () => setCola(leerCola());
    leer();
    window.addEventListener("grosspi:cola", leer);
    return () => window.removeEventListener("grosspi:cola", leer);
  }, []);
  return cola;
}

async function fbSubscribe(path, callback) {
  try {
    const db = await getDB();
    if (!db) return () => {};
    const { ref, onValue } = await import("firebase/database");
    const unsubscribe = onValue(ref(db, path), (snap) => {
      callback(snap.exists() ? snap.val() : null);
    });
    return unsubscribe;
  } catch (e) { console.error("fbSubscribe:", e); return () => {}; }
}

// localStorage — only for role (session-local, per device)
function lsGet(key, fallback = null) {
  try {
    if (typeof window === "undefined") return fallback;
    const v = localStorage.getItem(key);
    return v ? JSON.parse(v) : fallback;
  } catch { return fallback; }
}
function lsSet(key, val) {
  try {
    if (typeof window === "undefined") return;
    localStorage.setItem(key, JSON.stringify(val));
  } catch (e) { console.error(e); }
}

// DB paths
// Modo prueba (por teléfono): lee y escribe en grosspi_prueba/ en vez de grosspi/, para probar
// cambios sin tocar los datos reales. Se activa/desactiva desde Config.
const MODO_PRUEBA_KEY = "grosspi:modoPrueba";
const MODO_PRUEBA = (() => { try { return typeof window !== "undefined" && localStorage.getItem(MODO_PRUEBA_KEY) === "1"; } catch { return false; } })();
const ROOT = MODO_PRUEBA ? "grosspi_prueba" : "grosspi";
const DB = { players: `${ROOT}/players`, rounds: `${ROOT}/rounds`, hcp2026: `${ROOT}/hcp2026`, pending: `${ROOT}/pending`, roundPhotos: `${ROOT}/roundPhotos`, photoIndex: `${ROOT}/photoIndex`, adminPin: `${ROOT}/adminPin`, picado: `${ROOT}/picado`, temporadas: `${ROOT}/temporadas`,
  // pendingIndex: resumen sin fotos de las tarjetas enviadas (lo leen todos; pending, con fotos, sólo el admin)
  pendingIndex: `${ROOT}/pendingIndex`, cuotas: `${ROOT}/cuotas`,
  // salidas: rondas agendadas por los jugadores · enVivo: tarjetas que se van anotando hoyo a hoyo
  salidas: `${ROOT}/salidas`, enVivo: `${ROOT}/enVivo`,
  // objeciones: avisos de los jugadores sobre un resultado ya cargado, para que el admin lo revise
  objeciones: `${ROOT}/objeciones`,
  // mensajes: los que escribe el administrador para el grupo (los guarda el servidor, app/api/mensaje)
  mensajes: `${ROOT}/mensajes` };

// ===== Avisos al celular =====
// Cada teléfono que acepta queda anotado en avisos/subs. Los manda el servidor (app/api/avisar y app/api/recordar).
// Sin las claves puestas en Vercel, nada de esto se muestra.
const AVISOS_KEY = "grosspi:avisos"; // { hash, firma, tipos } de este teléfono
const AVISOS_NO_KEY = "grosspi:avisosNo"; // tocó "Ahora no": no se le vuelve a ofrecer solo
const AVISOS_SUBS = `${ROOT}/avisos/subs`;
const TIPOS_AVISO = [
  ["tarjeta", "Tarjetas por revisar", "Cuando llega una o lleva más de un día esperando", true],
  ["salida", "Salidas nuevas", "Cuando se agenda una salida con cupo"],
  ["recordar", "Recordatorios", "Tu salida de mañana, o una tarjeta que no enviaste"],
  ["cargada", "Tu tarjeta ya está cargada", "Cuando el administrador la carga"],
];
const avisosSoportados = () => typeof window !== "undefined" && "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
const esIphone = () => typeof navigator !== "undefined" && (/iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1));
let _claveAvisos = null;
function claveAvisos() {
  if (!_claveAvisos) _claveAvisos = fetch("/api/avisar", { cache: "no-store" }).then(r => (r.ok ? r.json() : null)).then(j => (j && j.clave) || null).catch(() => { _claveAvisos = null; return null; });
  return _claveAvisos;
}
const guardarAvisosLocal = (v) => {
  try { if (v) localStorage.setItem(AVISOS_KEY, JSON.stringify(v)); else localStorage.removeItem(AVISOS_KEY); } catch {}
  try { window.dispatchEvent(new Event("grosspi:avisos")); } catch {}
};
function claveBytes(k) {
  const b = atob((k + "=".repeat((4 - (k.length % 4)) % 4)).replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from(b, c => c.charCodeAt(0));
}
async function suscribir(clave) {
  const reg = await Promise.race([navigator.serviceWorker.ready, new Promise((_, x) => setTimeout(() => x(new Error("TIMEOUT")), 10000))]);
  let sub = await reg.pushManager.getSubscription();
  // Si se cambiaron las claves en Vercel, la suscripción anterior ya no sirve
  const usada = sub && sub.options && sub.options.applicationServerKey;
  if (usada && String(new Uint8Array(usada)) !== String(claveBytes(clave))) { await sub.unsubscribe(); sub = null; }
  return sub || reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: claveBytes(clave) });
}
async function huellaAvisos(sub) {
  const h = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(sub.endpoint));
  return [...new Uint8Array(h)].slice(0, 16).map(x => x.toString(16).padStart(2, "0")).join("");
}
async function anotarAvisos(sub, pid, rol, tipos) {
  const j = sub.toJSON(), hash = await huellaAvisos(sub);
  await fbUpdateStrict({ [`${AVISOS_SUBS}/${hash}`]: { sub: { endpoint: j.endpoint, keys: j.keys }, pid: pid || "", rol, tipos, at: new Date().toISOString() } });
  guardarAvisosLocal({ hash, tipos, firma: [hash, pid || "", rol].join("|") });
  return hash;
}
// Tiene que partir de un toque: el permiso se pide antes que cualquier otra cosa, o el iPhone lo rechaza
async function activarAvisos(pid, rol) {
  const permiso = await Notification.requestPermission();
  if (permiso !== "granted") throw new Error("PERMISO");
  const clave = await claveAvisos();
  if (!clave) throw new Error("CLAVE");
  await anotarAvisos(await suscribir(clave), pid, rol, Object.fromEntries(TIPOS_AVISO.map(t => [t[0], true])));
}
async function apagarAvisos() {
  const a = lsGet(AVISOS_KEY, null);
  if (a) await fbUpdateStrict({ [`${AVISOS_SUBS}/${a.hash}`]: null });
  try { const sub = await (await navigator.serviceWorker.ready).pushManager.getSubscription(); if (sub) await sub.unsubscribe(); } catch {}
  guardarAvisosLocal(null);
  lsSet(AVISOS_NO_KEY, true);
}
// Le cuenta al servidor que pasó algo. Si falla no importa: el dato ya quedó guardado, sólo no sale el aviso
function mandarAviso(tipo, id, extra) {
  if (MODO_PRUEBA) return Promise.resolve();
  const a = lsGet(AVISOS_KEY, null);
  return fetch("/api/avisar", { method: "POST", keepalive: true, headers: { "Content-Type": "application/json" }, body: JSON.stringify({ tipo, id, de: a ? a.hash : undefined, ...extra }) })
    .then(r => (r.ok ? r.json() : null)).catch(() => null);
}
const errorAvisos = (e) => (e && e.message === "PERMISO"
  ? (esIphone() ? "El iPhone no dio permiso. Se activa en Ajustes → Notificaciones → Grosspi." : "El teléfono no dio permiso. Se activa en los ajustes de notificaciones de la app o del navegador.")
  : "No se pudo activar. Revisa la señal y prueba de nuevo.");
function useAvisosLocal() {
  const [a, setA] = useState(null);
  useEffect(() => {
    const leer = () => setA(lsGet(AVISOS_KEY, null));
    leer(); window.addEventListener("grosspi:avisos", leer);
    return () => window.removeEventListener("grosspi:avisos", leer);
  }, []);
  return a;
}
// Al abrir la app: mantiene al día quién usa este teléfono y ofrece activar los avisos una sola vez
function InvitacionAvisos({ yo, isAdmin }) {
  const [ver, setVer] = useState(false);
  const [ocupado, setOcupado] = useState(false);
  const [error, setError] = useState(null);
  const rol = isAdmin ? "admin" : "jugador";
  useEffect(() => {
    let vivo = true;
    (async () => {
      if (!avisosSoportados() || MODO_PRUEBA) return;
      const clave = await claveAvisos();
      if (!clave || !vivo) return;
      const a = lsGet(AVISOS_KEY, null);
      if (a && Notification.permission === "granted") {
        try {
          const sub = await suscribir(clave), h = await huellaAvisos(sub);
          // Se vuelve a anotar si cambió la persona, el rol o la dirección del teléfono, o si ya no está en la lista
          if (a.firma !== [h, yo || "", rol].join("|") || !(await fbGetStrict(`${AVISOS_SUBS}/${h}/at`))) {
            await anotarAvisos(sub, yo, rol, a.tipos || {});
            if (h !== a.hash) fbUpdateStrict({ [`${AVISOS_SUBS}/${a.hash}`]: null }).catch(() => {});
          }
        } catch {}
        return;
      }
      if (!a && Notification.permission !== "denied" && !lsGet(AVISOS_NO_KEY, false)) setTimeout(() => { if (vivo) setVer(true); }, 1200);
    })();
    return () => { vivo = false; };
  }, [yo, rol]);
  if (!ver) return null;
  const activar = async () => {
    setOcupado(true); setError(null);
    try { await activarAvisos(yo, rol); setVer(false); } catch (e) { setError(errorAvisos(e)); } finally { setOcupado(false); }
  };
  const cerrar = () => { lsSet(AVISOS_NO_KEY, true); setVer(false); };
  return (
    <div style={{ position: "fixed", inset: 0, zIndex: 1500, backgroundColor: "rgba(17,24,39,0.55)", display: "flex", alignItems: "center", justifyContent: "center", padding: 16 }}>
      <div role="dialog" aria-modal="true" aria-labelledby="titulo-avisos" style={{ backgroundColor: "#fff", borderRadius: 16, width: "100%", maxWidth: 400, maxHeight: "88vh", overflowY: "auto", padding: "20px 18px 14px", boxShadow: "0 18px 50px rgba(0,0,0,0.35)" }}>
        <div style={{ width: 58, height: 58, borderRadius: 16, backgroundColor: "#1a472a", color: "#fff", display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 12px" }}><Icono n="campana" size={32} sw={2} /></div>
        <h2 id="titulo-avisos" style={{ margin: "0 0 4px", fontSize: 24, fontWeight: 800, color: "#111827", textAlign: "center" }}>Activa los avisos</h2>
        <p style={{ margin: "0 0 12px", fontSize: 16.5, color: "#374151", textAlign: "center" }}>Te llegan aunque la app esté cerrada.</p>
        <div style={{ marginBottom: 14 }}>
          {TIPOS_AVISO.filter(t => !t[3] || isAdmin).map(([k, titulo, desc]) => (
            <div key={k} style={{ display: "flex", gap: 10, padding: "8px 0", borderTop: "1px solid #e9ecef" }}>
              <span aria-hidden="true" style={{ color: "#1f6f43", fontWeight: 800, fontSize: 18, lineHeight: 1.3 }}>✓</span>
              <span><span style={{ display: "block", fontSize: 17, fontWeight: 700, color: "#111827", lineHeight: 1.3 }}>{titulo}</span><span style={{ fontSize: 15.5, color: "#374151" }}>{desc}</span></span>
            </div>
          ))}
        </div>
        {error && <div role="alert" style={{ fontSize: 15.5, fontWeight: 600, color: "#991b1b", backgroundColor: "#fef2f2", border: "1px solid #e0b4ae", borderRadius: 10, padding: "10px 12px", marginBottom: 12 }}>{error}</div>}
        <button style={{ ...S.btn, ...S.btnP, width: "100%", minHeight: 56, fontSize: 18 }} disabled={ocupado} onClick={activar}>{ocupado ? "Activando…" : "Activar avisos"}</button>
        <button style={{ ...S.link, display: "block", width: "100%", minHeight: 48, marginTop: 4, textAlign: "center", color: "#374151", fontSize: 16 }} disabled={ocupado} onClick={cerrar}>{error ? "Cerrar" : "Ahora no"}</button>
      </div>
    </div>
  );
}
// Más → Avisos: activar, elegir cuáles, probar y apagar
function AvisosCard({ yo, isAdmin }) {
  const a = useAvisosLocal();
  const [clave, setClave] = useState(null);
  const [ocupado, setOcupado] = useState(null);
  const [msg, setMsg] = useState(null);
  useEffect(() => { claveAvisos().then(setClave); }, []);
  if (!clave || MODO_PRUEBA) return null;
  const soporta = avisosSoportados(), activos = !!a && soporta && Notification.permission === "granted";
  const correr = async (que, f) => { setOcupado(que); setMsg(null); try { await f(); } catch (e) { setMsg({ ok: false, t: que === "activar" ? errorAvisos(e) : errorGuardar(e) }); } finally { setOcupado(null); } };
  const cambiar = (k) => correr(k, async () => {
    const tipos = { ...a.tipos, [k]: a.tipos?.[k] === false };
    await fbUpdateStrict({ [`${AVISOS_SUBS}/${a.hash}/tipos/${k}`]: tipos[k] });
    guardarAvisosLocal({ ...a, tipos });
  });
  const probar = () => correr("probar", async () => {
    const r = await mandarAviso("prueba", a.hash);
    setMsg(r && r.enviados ? { ok: true, t: "Enviado. Debería llegar en unos segundos." } : { ok: false, t: "No se pudo enviar. Espera medio minuto y prueba de nuevo." });
  });
  return (
    <div style={S.card}>
      <Banda>Avisos en este teléfono</Banda>
      {msg && <div role="status" style={{ padding: "10px 12px", borderRadius: 8, marginBottom: 12, fontSize: 15.5, fontWeight: 600, backgroundColor: msg.ok ? "#f1f7f2" : "#fef2f2", color: msg.ok ? "#065f46" : "#991b1b", border: `1px solid ${msg.ok ? "#a9cdb5" : "#e0b4ae"}` }}>{msg.t}</div>}
      {!soporta ? <div style={{ fontSize: 16, color: "#374151" }}>{esIphone() ? "En iPhone, los avisos funcionan abriendo la app desde su ícono en la pantalla de inicio." : "Este navegador no permite recibir avisos."}</div>
        : !activos ? <>
          <div style={{ fontSize: 16, color: "#374151", marginBottom: 12 }}>{isAdmin ? "Tarjetas por revisar, salidas nuevas, recordatorios y cuando tu tarjeta quede cargada." : "Salidas nuevas, recordatorios y cuando tu tarjeta quede cargada."}</div>
          <button style={{ ...S.btn, ...S.btnP, width: "100%", minHeight: 52, fontSize: 17 }} disabled={!!ocupado} onClick={() => correr("activar", () => activarAvisos(yo, isAdmin ? "admin" : "jugador"))}>{ocupado ? "Activando…" : "Activar avisos"}</button>
        </> : <>
          {TIPOS_AVISO.filter(t => !t[3] || isAdmin).map(([k, titulo, desc], i) => {
            const on = a.tipos?.[k] !== false;
            return (
              <button key={k} role="switch" aria-checked={on} disabled={!!ocupado} onClick={() => cambiar(k)}
                style={{ display: "flex", alignItems: "center", gap: 12, width: "100%", minHeight: 62, padding: "8px 0", border: "none", borderTop: i ? "1px solid #d5dae0" : "none", background: "none", textAlign: "left", cursor: "pointer", fontFamily: "inherit", color: "#16202b" }}>
                <span style={{ flex: 1, minWidth: 0 }}><span style={{ display: "block", fontSize: 17, fontWeight: 700 }}>{titulo}</span><span style={{ fontSize: 15, color: "#374151" }}>{desc}</span></span>
                <span aria-hidden="true" style={{ width: 54, height: 32, borderRadius: 16, flexShrink: 0, padding: 3, boxSizing: "border-box", backgroundColor: on ? "#1f6f43" : "#8b95a1", display: "flex", justifyContent: on ? "flex-end" : "flex-start" }}><span style={{ width: 26, height: 26, borderRadius: "50%", backgroundColor: "#fff" }} /></span>
              </button>
            );
          })}
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 10 }}>
            <button style={{ ...S.btn, ...S.btnS, flex: "1 1 150px" }} disabled={!!ocupado} onClick={probar}>{ocupado === "probar" ? "Enviando…" : "Enviar uno de prueba"}</button>
            <button style={{ ...S.btn, ...S.btnS, flex: "1 1 120px" }} disabled={!!ocupado} onClick={() => correr("apagar", apagarAvisos)}>Apagar todos</button>
          </div>
        </>}
    </div>
  );
}

// ===== Respaldo =====
// Copia de jugadores, rondas, HCP, temporadas, Picado y cuotas. No lleva el PIN ni las fotos.
const RESPALDO_NODOS = { players: "players", rounds: "rounds", hcp2026: "hcp2026", temporadas: "temporadas", picado: "picado", cuotas: "cuotas" };
const RESPALDOS = `${ROOT}/respaldos`;
const RESPALDOS_MAX = 10;
const listaDe = (v) => (Array.isArray(v) ? v : Object.values(v || {})).filter(Boolean);
function resumenRespaldo(datos) {
  const r = listaDe(datos && datos.rounds);
  return { jugadores: listaDe(datos && datos.players).length, rondas: r.length, tarjetas: r.reduce((a, x) => a + Object.keys(x.scores || {}).length, 0) };
}
async function leerParaRespaldo() {
  const claves = Object.keys(RESPALDO_NODOS);
  const vals = await Promise.all(claves.map(k => fbGetStrict(DB[RESPALDO_NODOS[k]], 20000)));
  const datos = {};
  claves.forEach((k, i) => { if (vals[i] != null) datos[k] = vals[i]; });
  return datos;
}
// Guarda una copia en la misma base (en una zona aparte) y deja sólo las últimas
async function hacerRespaldo(motivo) {
  const datos = await leerParaRespaldo();
  const res = resumenRespaldo(datos);
  if (!res.jugadores || !res.rondas) throw new Error("VACIO"); // nunca se guarda una copia vacía sobre las buenas
  const at = new Date().toISOString(), clave = at.replace(/[^0-9]/g, "").slice(0, 14);
  const indice = (await fbGetStrict(`${RESPALDOS}/indice`)) || {};
  const up = { [`${RESPALDOS}/datos/${clave}`]: datos, [`${RESPALDOS}/indice/${clave}`]: { at, motivo, ...res } };
  Object.keys(indice).sort().reverse().slice(RESPALDOS_MAX - 1).forEach(k => { up[`${RESPALDOS}/datos/${k}`] = null; up[`${RESPALDOS}/indice/${k}`] = null; });
  await fbUpdateStrict(up, 30000);
  try { window.dispatchEvent(new Event("grosspi:respaldo")); } catch {}
  return { clave, at, datos };
}
async function restaurarRespaldo(datos) {
  const res = resumenRespaldo(datos);
  if (!res.jugadores || !res.rondas) throw new Error("VACIO");
  await hacerRespaldo("antes de restaurar"); // si algo sale mal, se puede volver
  const up = {};
  Object.keys(RESPALDO_NODOS).forEach(k => { up[DB[RESPALDO_NODOS[k]]] = datos[k] ?? null; });
  await fbUpdateStrict(up, 30000);
  return res;
}

// Copia los datos reales (sin fotos ni solicitudes) a la zona de prueba y activa el modo en este teléfono
async function activarModoPrueba() {
  const claves = ["players", "rounds", "hcp2026", "picado", "temporadas", "adminPin", "cuotas"];
  const updates = {};
  for (const k of claves) {
    const v = await fbGet(`grosspi/${k}`, null);
    if (k === "rounds" && !v) throw new Error("no se pudieron leer las rondas reales");
    updates[`grosspi_prueba/${k}`] = v;
  }
  updates["grosspi_prueba/pending"] = null;
  updates["grosspi_prueba/pendingIndex"] = null;
  updates["grosspi_prueba/salidas"] = null;
  updates["grosspi_prueba/enVivo"] = null;
  updates["grosspi_prueba/objeciones"] = null;
  updates["grosspi_prueba/roundPhotos"] = null;
  updates["grosspi_prueba/photoIndex"] = null;
  await fbUpdateStrict(updates, 30000);
  localStorage.setItem(MODO_PRUEBA_KEY, "1");
  window.location.reload();
}
function salirModoPrueba() {
  try { localStorage.removeItem(MODO_PRUEBA_KEY); } catch {}
  window.location.reload();
}

const EMPTY_OBJ = {};
const EMPTY_ARR = [];

// ======== FOTOS: carga bajo demanda ========
// Antes la app se suscribía a TODO grosspi/roundPhotos al arrancar, bajando cada
// tarjeta en base64 (~150KB c/u) en cada carga. Ahora sólo se suscribe al índice
// (ids + peso) y las imágenes se piden por ronda cuando se abren.

// Normaliza el nodo de fotos de una ronda a [{key, players:[pid], src}].
// Formatos soportados:
//   legacy array : [{player, src}]
//   por jugador  : { p05: "data:..." }
//   tarjeta compartida (varios jugadores en una foto): { card123: {src, players:[...]} }
function normalizePhotos(node) {
  if (!node) return [];
  const entries = Array.isArray(node) ? node.map((v, i) => [String(i), v]) : Object.entries(node);
  const out = [];
  const seen = new Set();
  for (const [k, v] of entries) {
    if (!v) continue;
    if (typeof v === "string") {
      if (seen.has(k)) continue;
      seen.add(k);
      out.push({ key: k, players: [k], src: v });
    } else if (v.src) {
      const pls = Array.isArray(v.players) && v.players.length ? v.players : [v.player || k];
      out.push({ key: k, players: pls, src: v.src });
    }
  }
  // Si un jugador aparece en formato nuevo y en uno legacy, se queda el nuevo
  const modernPlayers = new Set(out.filter(o => !/^\d+$/.test(o.key)).flatMap(o => o.players));
  return out.filter(o => !/^\d+$/.test(o.key) || !o.players.some(pid => modernPlayers.has(pid)));
}

// Bytes aproximados de un data URL base64
function approxBytes(dataUrl) {
  return Math.round(((dataUrl || "").length - 22) * 0.75);
}

async function fbGetRoundPhotos(roundId) {
  if (!roundId) return [];
  return normalizePhotos(await fbGet(`${DB.roundPhotos}/${roundId}`, null));
}

// Guarda UNA foto de tarjeta compartida por varios jugadores (no duplica la imagen)
async function fbSaveCardPhoto(roundId, playerIds, src) {
  const key = "card" + Date.now();
  const bytes = approxBytes(src);
  await fbMultiSet({
    [`${DB.roundPhotos}/${roundId}/${key}`]: { src, players: playerIds },
    [`${DB.photoIndex}/${roundId}/${key}`]: bytes,
  });
  return key;
}

async function fbDeleteRoundPhotos(roundIds) {
  const updates = {};
  roundIds.forEach(rid => {
    updates[`${DB.roundPhotos}/${rid}`] = null;
    updates[`${DB.photoIndex}/${rid}`] = null;
  });
  if (Object.keys(updates).length) await fbMultiSet(updates);
}

// Reconstruye el índice leyendo el nodo completo (operación pesada, sólo admin bajo demanda)
async function fbRebuildPhotoIndex() {
  const all = await fbGet(DB.roundPhotos, null);
  if (!all) { await fbSet(DB.photoIndex, null); return 0; }
  const index = {};
  let n = 0;
  Object.entries(all).forEach(([rid, node]) => {
    const photos = normalizePhotos(node);
    if (!photos.length) return;
    index[rid] = {};
    photos.forEach(ph => { index[rid][ph.key] = approxBytes(ph.src); n++; });
  });
  await fbSet(DB.photoIndex, Object.keys(index).length ? index : null);
  return n;
}
const LS = { role: "grosspi:role" };

const ADMIN_PIN_DEFAULT = "Sbv1240";

// ======== LOGIN SCREEN ========
function LoginScreen({ onLogin }) {
  const [mode, setMode] = useState(null); // null | "admin"
  const [pin, setPin] = useState("");
  const [error, setError] = useState("");
  const [verificando, setVerificando] = useState(false);

  // El PIN se consulta recién al ingresar. Si no se puede leer (sin conexión), no se deja entrar:
  // el PIN de fábrica sólo vale cuando la base responde y no tiene ninguno guardado.
  const handleAdmin = async () => {
    if (verificando || !pin) return;
    setVerificando(true);
    try {
      const real = await fbGetStrict(DB.adminPin);
      if (pin === (typeof real === "string" && real ? real : ADMIN_PIN_DEFAULT)) {
        onLogin("admin");
      } else {
        setError("PIN incorrecto");
        setPin("");
      }
    } catch {
      setError("No se pudo verificar el PIN. Revisa la conexión e intenta de nuevo.");
    } finally {
      setVerificando(false);
    }
  };

  const btnGrande = {padding:"16px 24px",minHeight:58,borderRadius:12,fontWeight:700,fontSize:18,cursor:"pointer"};
  return (
    <div style={{
      display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center",
      minHeight:"100vh", backgroundColor:"#eef0f2", fontFamily:"'DM Sans','Segoe UI',system-ui,sans-serif",
      padding:24
    }}>
      <img src={LOGO_SRC} alt="Grosspi" style={{width:120,borderRadius:14,marginBottom:24,boxShadow:"0 4px 16px rgba(0,0,0,0.12)"}} />
      <h1 style={{fontSize:28,fontWeight:800,color:"#1a472a",margin:"0 0 4px",letterSpacing:"-0.03em"}}>Copa Grosspi</h1>
      <p style={{fontSize:16,color:"#374151",marginBottom:32}}>Las Lomas de La Dehesa</p>

      {!mode ? (
        <div style={{display:"flex",flexDirection:"column",gap:14,width:"100%",maxWidth:320}}>
          <button
            style={{...btnGrande,border:"none",backgroundColor:"#1a472a",color:"#fff"}}
            onClick={() => onLogin("player")}
          >
            Entrar como jugador
          </button>
          <button
            style={{...btnGrande,border:"1px solid #6b7280",backgroundColor:"#fff",color:"#1f2937",fontWeight:600}}
            onClick={() => setMode("admin")}
          >
            Entrar como administrador
          </button>
        </div>
      ) : (
        <div style={{display:"flex",flexDirection:"column",gap:12,width:"100%",maxWidth:320}}>
          <label htmlFor="pin-admin" style={{textAlign:"center",fontWeight:700,fontSize:17,color:"#1a472a",margin:0}}>PIN de administrador</label>
          <input
            id="pin-admin"
            type="password"
            placeholder="Ingresa el PIN"
            value={pin}
            onChange={e => { setPin(e.target.value); setError(""); }}
            onKeyDown={e => e.key === "Enter" && handleAdmin()}
            autoFocus
            style={{padding:"12px 14px",minHeight:54,borderRadius:10,border:"1px solid #6b7280",fontSize:18,outline:"none",textAlign:"center",letterSpacing:"0.2em"}}
          />
          {error && <p role="alert" style={{color:"#9b2c2c",fontSize:16,fontWeight:600,textAlign:"center",margin:0}}>{error}</p>}
          <button
            style={{...btnGrande,border:"none",backgroundColor:"#1a472a",color:"#fff",opacity:verificando?0.6:1}}
            onClick={handleAdmin} disabled={verificando}
          >
            {verificando ? "Verificando…" : "Ingresar"}
          </button>
          <button
            style={{padding:"12px",minHeight:48,border:"none",backgroundColor:"transparent",color:"#374151",fontSize:16,fontWeight:600,cursor:"pointer"}}
            onClick={() => { setMode(null); setPin(""); setError(""); }}
          >
            ← Volver
          </button>
        </div>
      )}
    </div>
  );
}

// ======== ¿QUIÉN ERES? ========
// Obligatoria para los jugadores mientras el teléfono no tenga un nombre elegido (`forzada`); también es la
// pantalla para cambiarlo. Se elige en una lista desplegable y se entra con el botón.
function QuienEres({ players, actual, onElegir, onVolver, forzada }) {
  const [sel, setSel] = useState(actual && players.some(p => p.id === actual) ? actual : "");
  const lista = useMemo(() => [...players].sort((a, b) => a.name.localeCompare(b.name, "es")), [players]);
  const grande = { width: "100%", minHeight: 58, borderRadius: 12, fontSize: 18, fontWeight: 700, fontFamily: "inherit", padding: "12px 16px", boxSizing: "border-box" };
  const cuerpo = (
    <div style={{ maxWidth: 340, margin: forzada ? "8vh auto 0" : "12px auto 0", textAlign: "center" }}>
      {forzada && <img src={LOGO_SRC} alt="Grosspi" style={{ display: "block", width: 110, borderRadius: 14, margin: "0 auto 20px", boxShadow: "0 4px 16px rgba(0,0,0,0.12)" }} />}
      <h1 style={{ fontSize: 28, fontWeight: 800, color: "#1a472a", margin: "0 0 6px" }}>¿Quién eres?</h1>
      <p style={{ fontSize: 16, color: "#374151", margin: "0 0 22px" }}>{forzada ? "Se elige una sola vez en este teléfono." : "Elige tu nombre en la lista."}</p>
      <div style={{ position: "relative", marginBottom: 14 }}>
        <select aria-label="Elige tu nombre" value={sel} onChange={e => setSel(e.target.value)}
          style={{ ...grande, display: "block", border: "2px solid #1a472a", backgroundColor: "#fff", color: sel ? "#16202b" : "#374151", paddingRight: 46, cursor: "pointer", WebkitAppearance: "none", appearance: "none", textOverflow: "ellipsis" }}>
          <option value="" disabled>Elige tu nombre</option>
          {lista.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
        </select>
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#1a472a" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ position: "absolute", right: 14, top: "50%", marginTop: -12, pointerEvents: "none" }}><path d="M6 9.5l6 6 6-6" /></svg>
      </div>
      <button disabled={!sel} onClick={() => onElegir(sel)}
        style={{ ...grande, border: "none", backgroundColor: sel ? "#1a472a" : "#c9cfd5", color: sel ? "#fff" : "#374151", cursor: sel ? "pointer" : "default" }}>{forzada ? "Entrar" : "Guardar"}</button>
      {onVolver && <button style={{ ...grande, minHeight: 50, marginTop: 10, border: "none", backgroundColor: "transparent", color: "#374151", fontSize: 16, fontWeight: 600, cursor: "pointer" }} onClick={onVolver}>← Volver</button>}
    </div>
  );
  if (!forzada) return <div style={S.view}><div style={{ maxWidth: 560, margin: "0 auto" }}>{cuerpo}</div></div>;
  return (
    <div style={{ minHeight: "100vh", backgroundColor: "#eef0f2", fontFamily: "'DM Sans','Segoe UI',system-ui,sans-serif", padding: "max(20px, env(safe-area-inset-top)) 16px max(24px, env(safe-area-inset-bottom))", boxSizing: "border-box" }}>
      <div className="contenido"><div style={{ maxWidth: 560, margin: "0 auto" }}>
        {cuerpo}
      </div></div>
    </div>
  );
}

// "2026-03-21" se interpreta como medianoche UTC: en Chile se mostraría el día anterior.
// Para mostrar fechas (no para calcular) se fija a mediodía local.
function fechaLocal(d) {
  const t = String(d || "");
  return /^\d{4}-\d{2}-\d{2}$/.test(t) ? new Date(t + "T12:00:00") : new Date(t);
}

// Helper: get year from a round
function roundYear(r) {
  if (!r.date) return 2025;
  return anioDeFecha(r.date) || new Date(r.date).getFullYear();
}

// Compute rankings dynamically from round data (for 2026+)
function computeRankingsFromRounds(players, yearRounds, yearNum, hcpData, mejores = mejoresAnio(yearNum)) {
  return players.map(p => {
    const netByMonth = {};
    const grossByMonth = {};
    const strokesByMonth = {};
    let tarjetas = 0;
    const netVals = [];
    const grossVals = [];
    const hcpHistory = []; // [{roundName, hcp}] — hcp = AFTER that round

    yearRounds.forEach((r, rIdx) => {
      if (!r.scores?.[p.id]) return;
      const holes = r.scores[p.id];
      // HCP used to PLAY this round (before)
      const hcpForPlay = yearNum >= 2026 ? calcDynamicHcp(p.id, r.id, yearRounds, players, hcpData) : (p.handicap || 18);
      let netPts = 0, grossPts = 0, strokes = 0;
      holes.forEach((s, i) => {
        if (s > 0) {
          netPts += stablefordNet(s, COURSE.pars[i], hcpForPlay, COURSE.handicapIndex[i]);
          grossPts += stablefordGross(s, COURSE.pars[i]);
          strokes += s;
        }
      });
      const label = r.name || `Ronda`;
      netByMonth[label] = netPts;
      grossByMonth[label] = grossPts;
      strokesByMonth[label] = strokes;
      netVals.push(netPts);
      grossVals.push(grossPts);
      // HCP AFTER this round = calcDynamicHcp with rIdx+1
      // HCP AFTER this round: same as hcpForPlay but including this round's result
      // Pass a synthetic future date so calcDynamicHcp includes this round
      // hcpAfter: HCP after playing this round — use player's playedAt date + 1 day as sentinel
      const _pDate = r.scores_log?.[p.id]?.playedAt || r.date;
      const _afterDate = new Date(new Date(_pDate).getTime() + 86400000).toISOString().slice(0,10);
      const hcpAfter = yearNum >= 2026 ? calcDynamicHcp(p.id, "__after__" + _afterDate, yearRounds, players, hcpData) : hcpForPlay;
      hcpHistory.push({ roundName: label, hcp: hcpAfter, roundDate: _pDate });
      tarjetas++;
    });
    // La Copa del Picado es un paso más del HCP: el último, salvo que juegue una ronda después
    const pic = yearNum >= 2026 ? picadoQueCuenta(p.id, yearNum, hcpData) : null;
    if (pic) hcpHistory.push({ roundName: "Copa del Picado", hcp: calcDynamicHcp(p.id, despuesDelPicado(pic), yearRounds, players, hcpData), roundDate: pic.date, picado: true });

    const { total: totalNet7, best7: best7Net } = rankingScore(netVals, mejores);
    const { total: totalGross7, best7: best7Gross } = rankingScore(grossVals, mejores);
    // Sort hcpHistory by individual played date so Adicional appears in correct position
    hcpHistory.sort((a, b) => new Date(a.roundDate) - new Date(b.roundDate));

    return {
      ...p,
      totalNet: totalNet7,
      totalGross: totalGross7,
      totalNetAll: netVals.reduce((s,v) => s+v, 0),
      totalGrossAll: grossVals.reduce((s,v) => s+v, 0),
      tarjetas,
      best7Net,
      best7Gross,
      best7NetLabels: bestLabels(netByMonth, mejores),
      best7GrossLabels: bestLabels(grossByMonth, mejores),
      avgNet: best7Net.length > 0 ? totalNet7 / best7Net.length : 0,
      avgGross: best7Gross.length > 0 ? totalGross7 / best7Gross.length : 0,
      netByMonth,
      grossByMonth,
      strokesByMonth,
      hcpHistory,
      currentHcp: hcpHistory.length > 0 ? hcpHistory[hcpHistory.length-1].hcp : null,
    };
  }).sort(tiebreaker);
}

const FLECHA_BLANCA = `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='16' height='16' viewBox='0 0 24 24' fill='none' stroke='white' stroke-width='3.2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M5 9l7 7 7-7'/%3E%3C/svg%3E")`;
export default function App() {
  const [players, setPlayers] = useState(INIT_PLAYERS);
  const [rounds, setRounds] = useState([]);
  const [hcp2026, setHcp2026] = useState(HCP_2026_DEFAULT);
  const [pending, setPending] = useState([]);
  const [photoIndex, setPhotoIndex] = useState({}); // { [roundId]: { [playerId]: bytes } } — sólo metadatos
  const [histLoaded, setHistLoaded] = useState(false);
  const [adminPin, setAdminPin] = useState(ADMIN_PIN_DEFAULT);
  const [view, setView] = useState("dashboard");
  // Pestaña de la barra inferior a la que pertenece la pantalla actual (una ficha conserva la de origen)
  const [raiz, setRaiz] = useState("dashboard");
  const raizRef = useRef("dashboard");
  const [selPlayer, setSelPlayer] = useState(null);
  const [selRound, setSelRound] = useState(null);
  const [cmpIds, setCmpIds] = useState([]);
  const [loaded, setLoaded] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  // Tamaño de letra elegido en este teléfono (normal | grande)
  const [letra, setLetraState] = useState(() => lsGet("grosspi:letra", "grande"));
  const setLetra = (v) => { setLetraState(v); lsSet("grosspi:letra", v); };
  useEffect(() => {
    if (typeof document === "undefined") return;
    document.body.classList.toggle("letra-grande", letra === "grande");
  }, [letra]);
  const [year, setYear] = useState(2026);
  const [role, setRole] = useState(null); // null = not logged in, "player" | "admin"
  const [picado, setPicado] = useState({}); // { [año]: edición Copa del Picado }
  const [pendingIndex, setPendingIndex] = useState({}); // { [idSolicitud]: {roundName, date, playerIds, submittedAt} }
  const pendingIndexRef = useRef({});
  const [cuotas, setCuotas] = useState({}); // { [año]: { [idJugador]: fecha de pago } }
  const [salidas, setSalidas] = useState({}); // { [id]: { id, date, roundName, playerIds, creadoPor, creadoAt } }
  const [enVivo, setEnVivo] = useState({}); // { [id]: tarjeta que se anota hoyo a hoyo }
  const enVivoRef = useRef({});
  const [mensajes, setMensajes] = useState({}); // { [id]: { id, texto, titulo, at, para? } }
  const [objeciones, setObjeciones] = useState({}); // { [id]: { id, rid, roundName, pid, por, hoyos, at } }
  const [temporadas, setTemporadas] = useState({}); // { [año]: configuración de la temporada }
  const [tempLoaded, setTempLoaded] = useState(false);
  const roundsRef = useRef([]);
  const yearInit = useRef(false);

  const isAdmin = role === "admin";
  const [yo, setYoApp] = useState(null); // jugador de este teléfono
  const [jugListos, setJugListos] = useState(false); // la lista de jugadores ya llegó de la base
  const elegirYo = (id) => { setYoApp(id); lsSet(YO_KEY, id); try { window.scrollTo(0, 0); } catch {} };

  const handleLogin = (r) => {
    setRole(r);
    lsSet(LS.role, r);
  };
  const handleLogout = () => {
    setRole(null);
    lsSet(LS.role, null);
    setView("dashboard");
    setRaiz("dashboard"); raizRef.current = "dashboard";
    setMenuOpen(false);
  };

  useEffect(() => {
    // Role from localStorage (device-local)
    const savedRole = lsGet(LS.role, null);
    if (savedRole) setRole(savedRole);
    setYoApp(lsGet(YO_KEY, null));

    // Subscribe to Firebase realtime updates
    let unsubPlayers, unsubRounds, unsubHcp, unsubIndex, unsubPicado, unsubTemp, unsubPend, unsubCuotas, unsubSalidas, unsubVivo, unsubObj, unsubMsj;
    let firstPlayers = true, firstRounds = true, firstHcp = true;

    (async () => {
      unsubPlayers = await fbSubscribe(DB.players, (val) => {
        if (val) {
          // Auto-merge: si faltan jugadores del código en Firebase, agregarlos (one-time migration)
          if (firstPlayers) {
            const existingIds = new Set(val.map(p => p.id));
            const missing = INIT_PLAYERS.filter(p => !existingIds.has(p.id));
            if (missing.length > 0) {
              const merged = [...val, ...missing];
              setPlayers(merged);
              fbSet(DB.players, merged);
            } else {
              setPlayers(val);
            }
          } else {
            setPlayers(val);
          }
        }
        if (firstPlayers) { firstPlayers = false; setJugListos(true); }
      });
      unsubRounds = await fbSubscribe(DB.rounds, (val) => {
        if (val) { setRounds(val); roundsRef.current = val; }
        // Mostrar la UI apenas responde Firebase (antes había un delay fijo de 800ms)
        if (firstRounds) { firstRounds = false; setLoaded(true); }
      });
      unsubHcp = await fbSubscribe(DB.hcp2026, (val) => {
        if (val) {
          // Auto-merge: si faltan HCP iniciales del código en Firebase, agregarlos
          if (firstHcp) {
            const missing = {};
            Object.keys(HCP_2026_DEFAULT).forEach(pid => {
              if (!val[pid]) missing[pid] = HCP_2026_DEFAULT[pid];
            });
            if (Object.keys(missing).length > 0) {
              const merged = {...val, ...missing};
              setHcp2026(merged);
              fbSet(DB.hcp2026, merged);
            } else {
              setHcp2026(val);
            }
          } else {
            setHcp2026(val);
          }
        }
        if (firstHcp) firstHcp = false;
      });
      // Sólo el índice de fotos (ids + peso). Las imágenes se piden por ronda al abrirla.
      unsubIndex = await fbSubscribe(DB.photoIndex, (val) => setPhotoIndex(val || {}));
      unsubPicado = await fbSubscribe(DB.picado, (val) => setPicado(val && typeof val === "object" ? val : {}));
      unsubPend = await fbSubscribe(DB.pendingIndex, (val) => {
        const v = val && typeof val === "object" ? val : {};
        pendingIndexRef.current = v;
        setPendingIndex(v);
      });
      unsubCuotas = await fbSubscribe(DB.cuotas, (val) => setCuotas(val && typeof val === "object" ? val : {}));
      unsubMsj = await fbSubscribe(DB.mensajes, (val) => setMensajes(val && typeof val === "object" ? val : {}));
      unsubObj = await fbSubscribe(DB.objeciones, (val) => setObjeciones(val && typeof val === "object" ? val : {}));
      unsubSalidas = await fbSubscribe(DB.salidas, (val) => setSalidas(val && typeof val === "object" ? val : {}));
      unsubVivo = await fbSubscribe(DB.enVivo, (val) => {
        const v = val && typeof val === "object" ? val : {};
        enVivoRef.current = v;
        setEnVivo(v);
      });
      unsubTemp = await fbSubscribe(DB.temporadas, (val) => {
        const v = val && typeof val === "object" ? val : {};
        TEMPORADAS_CACHE = v;
        setTemporadas(v);
        setTempLoaded(true);
      });
    })();

    // Red de seguridad: si Firebase no responde, mostrar la UI igual
    const failsafe = setTimeout(() => { setLoaded(true); setTempLoaded(true); }, 2500);

    // Histórico 2025 fuera del bundle — se usa como fallback si Firebase no responde
    loadHistoric2025().then(() => {
      setHistLoaded(true);
      setRounds(prev => (prev && prev.length ? prev : ROUNDS_2025));
    });

    return () => {
      clearTimeout(failsafe);
      if (unsubPlayers) unsubPlayers();
      if (unsubRounds) unsubRounds();
      if (unsubHcp) unsubHcp();
      if (unsubIndex) unsubIndex();
      if (unsubTemp) unsubTemp();
      if (unsubPicado) unsubPicado();
      if (unsubPend) unsubPend();
      if (unsubCuotas) unsubCuotas();
      if (unsubSalidas) unsubSalidas();
      if (unsubVivo) unsubVivo();
      if (unsubObj) unsubObj();
      if (unsubMsj) unsubMsj();
    };
  }, []);

  // PIN: sólo lo necesita el admin (Config → cambiar contraseña)
  useEffect(() => {
    if (!isAdmin) return;
    fbGet(DB.adminPin, null).then(v => { if (v && typeof v === "string") setAdminPin(v); });
  }, [isAdmin]);

  // Año por defecto: el más reciente con rondas o temporada, sin pasar del año en curso
  useEffect(() => {
    if (!loaded || !tempLoaded || yearInit.current) return;
    yearInit.current = true;
    const hoy = anioDeFecha(hoyISO()) || new Date().getFullYear();
    const conDatos = [...new Set([...rounds.map(roundYear), ...Object.keys(temporadas).map(Number)])].filter(y => y && y <= hoy);
    const veranoVigente = Object.keys(temporadas).map(Number).filter(y => temporadas[y]?.verano && hoyISO() <= (temporadas[y].fin || `${y}-03-01`));
    if (veranoVigente.length) setYear(Math.max(...veranoVigente));
    else if (conDatos.length) setYear(Math.max(...conDatos));
  }, [loaded, tempLoaded, rounds, temporadas]);

  // Solicitudes pendientes: sólo las necesita el admin (traen fotos en base64)
  useEffect(() => {
    if (!isAdmin) { setPending([]); return; }
    let unsub;
    let alive = true;
    (async () => {
      const u = await fbSubscribe(DB.pending, (val) => {
        const arr = !val ? [] : Array.isArray(val) ? val.filter(Boolean) : Object.values(val).filter(Boolean);
        setPending(arr);
        // El admin mantiene al día el resumen público (cubre solicitudes anteriores a esta versión
        // y cualquier desfase): si los ids no coinciden, lo reescribe.
        const esperado = {};
        arr.forEach(r => { if (r && r.id) esperado[r.id] = resumenSolicitud(r); });
        const ids = (o) => JSON.stringify(Object.keys(o || {}).sort());
        if (ids(esperado) !== ids(pendingIndexRef.current)) fbSet(DB.pendingIndex, Object.keys(esperado).length ? esperado : null);
      });
      if (alive) unsub = u; else u();
    })();
    return () => { alive = false; if (unsub) unsub(); };
  }, [isAdmin]);

  const savePlayers = useCallback(async (p) => { setPlayers(p); await fbSet(DB.players, p); }, []);
  // Guarda sólo las rondas que cambiaron (antes se reescribía la lista completa en cada guardado,
  // y dos guardados casi simultáneos podían pisarse). Si la lista se acorta, se reescribe entera.
  // Con estricto, espera la confirmación de la base y avisa (lanza) si no llegó
  const saveRounds = useCallback(async (r, { estricto = false } = {}) => {
    const prev = roundsRef.current;
    setRounds(r);
    roundsRef.current = r;
    const sinFotos = ({ photos, ...rest }) => rest;
    const forDB = r.map(sinFotos);
    const guardar = async (up) => {
      if (!estricto) return fbMultiSet(up);
      try { await fbUpdateStrict(up, 15000); }
      catch (e) {
        // Rechazado: se vuelve a lo que había. Sin señal queda en pantalla: Firebase lo manda solo si la app sigue abierta
        if (e.message !== "TIMEOUT") { setRounds(prev); roundsRef.current = prev; }
        throw e;
      }
    };
    if (!Array.isArray(prev) || !prev.length || forDB.length < prev.length) {
      await guardar({ [DB.rounds]: forDB });
      return;
    }
    const updates = {};
    forDB.forEach((rd, i) => {
      if (!prev[i] || JSON.stringify(sinFotos(prev[i])) !== JSON.stringify(rd)) updates[`${DB.rounds}/${i}`] = rd;
    });
    if (Object.keys(updates).length) await guardar(updates);
  }, []);
  const saveTemporada = useCallback(async (y, data) => {
    setTemporadas(prev => { const next = { ...prev }; if (data == null) delete next[y]; else next[y] = data; TEMPORADAS_CACHE = next; return next; });
    await fbUpdateStrict({ [`${DB.temporadas}/${y}`]: data });
  }, []);
  const saveHcp2026 = useCallback(async (h) => { setHcp2026(h); await fbSet(DB.hcp2026, h); }, []);
  // Copa del Picado: updates relativos a grosspi/picado, p.ej. { "2026/scores/p01": {...} }.
  // Se aplican primero en local (el admin ve la tabla al instante) y luego en Firebase.
  const savePicado = useCallback(async (updates) => {
    setPicado(prev => {
      const next = JSON.parse(JSON.stringify(prev || {}));
      for (const [path, val] of Object.entries(updates)) {
        const parts = path.split("/");
        let o = next;
        for (let i = 0; i < parts.length - 1; i++) {
          if (!o[parts[i]] || typeof o[parts[i]] !== "object") o[parts[i]] = {};
          o = o[parts[i]];
        }
        const last = parts[parts.length - 1];
        if (val === null) delete o[last]; else o[last] = val;
      }
      return next;
    });
    await fbUpdateStrict(Object.fromEntries(Object.entries(updates).map(([k, v]) => [`${DB.picado}/${k}`, v])));
  }, []);
  const saveAdminPin = useCallback(async (newPin) => { setAdminPin(newPin); await fbSet(DB.adminPin, newPin); }, []);
  // Escrituras por hijo: no requieren tener toda la lista en memoria y no pisan
  // solicitudes de otros usuarios (antes se reescribía el nodo completo).
  // Devuelve "enviada" si la base lo confirmó o "guardada" si quedó en el teléfono esperando señal
  const enviarTarjetas = useCallback(async (entradas) => {
    if (!guardarCola([...leerCola().filter(x => !entradas.some(e => e.id === x.id)), ...entradas])) {
      // El teléfono no tiene espacio para guardarla: se manda directo y, si falla, se avisa sin borrar el formulario
      const up = {};
      entradas.forEach(e => { up[`${DB.pending}/${e.id}`] = e; up[`${DB.pendingIndex}/${e.id}`] = resumenSolicitud(e); });
      await fbUpdateStrict(up, 25000);
      entradas.forEach(e => mandarAviso("tarjeta", e.id));
      return "enviada";
    }
    let corte;
    const espera = new Promise(r => { corte = setTimeout(() => r("guardada"), 12000); });
    const envio = Promise.all(entradas.map(enviarDeCola)).then(() => "enviada", () => "guardada");
    try { return await Promise.race([envio, espera]); } finally { clearTimeout(corte); }
  }, []);
  // Lo que quedó por enviar se reintenta al abrir la app, al volver la señal y cada 30 segundos
  const cola = useCola();
  const hayCola = cola.length > 0;
  useEffect(() => {
    try { if (navigator.setAppBadge) (cola.length ? navigator.setAppBadge(cola.length) : navigator.clearAppBadge()).catch(() => {}); } catch {}
  }, [cola.length]);
  useEffect(() => {
    if (!loaded || !hayCola) return;
    const yaCargada = (e) => {
      const r = (roundsRef.current || []).find(x => x && x.name === e.roundName && roundYear(x) === anioDeFecha(e.date));
      return !!r && (e.playerIds || []).length > 0 && e.playerIds.every(pid => r.scores && r.scores[pid]);
    };
    const probar = () => { if (navigator.onLine !== false && document.visibilityState !== "hidden") reintentarCola(yaCargada); };
    probar();
    const t = setInterval(probar, 30000);
    window.addEventListener("online", probar);
    document.addEventListener("visibilitychange", probar);
    return () => { clearInterval(t); window.removeEventListener("online", probar); document.removeEventListener("visibilitychange", probar); };
  }, [loaded, hayCola]);
  // Firebase muestra en este teléfono lo escrito aunque no haya llegado: mientras esté por enviar, no se da por enviada
  const indiceVisible = useMemo(() => {
    if (!cola.length || !pendingIndex) return pendingIndex;
    const o = { ...pendingIndex }; cola.forEach(e => { delete o[e.id]; });
    return o;
  }, [cola, pendingIndex]);
  const removePendingRequest = useCallback(async (id) => {
    setPending(prev => prev.filter(r => r.id !== id));
    await fbSet(`${DB.pending}/${id}`, null);
    await fbSet(`${DB.pendingIndex}/${id}`, null);
    // Si venía de una tarjeta en vivo, esa tarjeta se cierra cuando ya no le quedan solicitudes
    const v = Object.values(enVivoRef.current || {}).find(x => x && Array.isArray(x.reqIds) && x.reqIds.includes(id));
    if (v) {
      const quedan = v.reqIds.filter(r => r !== id);
      await fbSet(quedan.length ? `${DB.enVivo}/${v.id}/reqIds` : `${DB.enVivo}/${v.id}`, quedan.length ? quedan : null);
    }
  }, []);
  // Salidas agendadas y tarjetas en vivo: escrituras por hijo, y avisan si no se pudo guardar
  const guardarObjecion = useCallback(async (id, valor) => {
    await fbUpdateStrict({ [`${DB.objeciones}/${id}`]: valor });
  }, []);
  const guardarSalida = useCallback(async (id, valor) => {
    await fbUpdateStrict({ [`${DB.salidas}/${id}`]: valor });
  }, []);
  // Solicitudes de una tarjeta en vivo: una sola escritura, con ids fijos (reintentar no duplica) y aviso si falla
  const enviarSolicitudes = useCallback(async (entries) => {
    const up = {};
    entries.forEach(e => { up[`${DB.pending}/${e.id}`] = e; up[`${DB.pendingIndex}/${e.id}`] = resumenSolicitud(e); });
    await fbUpdateStrict(up, 25000);
    entries.forEach(e => mandarAviso("tarjeta", e.id));
  }, []);
  const guardarVivo = useCallback(async (id, campos) => {
    const up = {};
    if (campos === null) up[`${DB.enVivo}/${id}`] = null;
    else Object.entries(campos).forEach(([k, v]) => { up[`${DB.enVivo}/${id}/${k}`] = v; });
    await fbUpdateStrict(up);
  }, []);
  // El admin limpia lo vencido: salidas de días pasados y tarjetas en vivo abandonadas
  useEffect(() => {
    if (!isAdmin) return;
    const dia = (n) => { const d = new Date(Date.now() - n * 86400000); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };
    const up = {};
    Object.values(salidas || {}).forEach(s => { if (s && s.id && s.date && s.date < dia(1)) up[`${DB.salidas}/${s.id}`] = null; });
    Object.values(enVivo || {}).forEach(v => { if (v && v.id && v.date && ((v.estado === "jugando" && v.date < dia(14)) || v.date < dia(30))) up[`${DB.enVivo}/${v.id}`] = null; });
    if (Object.keys(up).length) fbUpdateStrict(up).catch(() => {});
  }, [isAdmin, salidas, enVivo]);
  // Respaldo automático: una copia al día, la primera vez que entra un administrador
  useEffect(() => {
    if (!isAdmin || !loaded || MODO_PRUEBA) return;
    const t = setTimeout(async () => {
      try {
        const indice = (await fbGetStrict(`${RESPALDOS}/indice`)) || {};
        const dia = (iso) => { const h = new Date(iso); return `${h.getFullYear()}-${h.getMonth()}-${h.getDate()}`; };
        if (!Object.values(indice).some(x => x && x.motivo === "diario" && dia(x.at) === dia(Date.now()))) await hacerRespaldo("diario");
      } catch {}
    }, 6000);
    return () => clearTimeout(t);
  }, [isAdmin, loaded]);
  // Cuotas: una fecha de pago por jugador y año (null = pendiente). Avisa si no se pudo guardar.
  const saveCuota = useCallback(async (y, pid, valor) => {
    await fbUpdateStrict({ [`${DB.cuotas}/${y}/${pid}`]: valor });
    setCuotas(prev => {
      const next = { ...(prev || {}), [y]: { ...((prev || {})[y] || {}) } };
      if (valor) next[y][pid] = valor; else delete next[y][pid];
      return next;
    });
  }, []);


  // Navegación con historial del navegador: el "atrás" del teléfono vuelve a la pantalla anterior
  // en vez de salir de la app. El menú lateral abierto también es un paso del historial.
  const menuRef = useRef(false);
  useEffect(() => { menuRef.current = menuOpen; }, [menuOpen]);
  const estadoRef = useRef({ view: "dashboard" });
  // Next.js recarga la página si el estado del historial no trae su propia marca: se conserva y
  // lo de la app va aparte, en __grosspi
  const hs = (st) => ({ ...(window.history.state || {}), __grosspi: st });
  const leerHs = (state) => state?.__grosspi || null;
  const nav = (v, extra={}) => {
    if (extra.pid) setSelPlayer(extra.pid);
    if (extra.rid) setSelRound(extra.rid);
    setView(v);
    const rz = raizDe(v, raizRef.current);
    raizRef.current = rz; setRaiz(rz);
    const st = { view: v, pid: extra.pid ?? selPlayer, rid: extra.rid ?? selRound, raiz: rz };
    estadoRef.current = st;
    try {
      if (menuRef.current && leerHs(window.history.state)?.menu) window.history.replaceState(hs(st), "");
      else window.history.pushState(hs(st), "");
    } catch {}
    setMenuOpen(false);
    window.scrollTo(0, 0);
  };
  // Al tocar un aviso se abre la pantalla que corresponde (app cerrada: viene en la dirección; abierta: mensaje)
  const irRef = useRef(null);
  irRef.current = (url) => {
    let q; try { q = new URL(url, window.location.origin).searchParams; } catch { return; }
    const ir = q.get("ir");
    if (ir === "inicio") nav("dashboard");
    else if (ir === "cargar") nav("manual");
    else if (ir === "salidas") { nav("dashboard"); setTimeout(() => { try { document.getElementById("salidas")?.scrollIntoView({ block: "start" }); window.scrollBy(0, -70); } catch {} }, 400); }
    else if (ir === "ronda") {
      const r = rounds.find(x => x.id === q.get("rid"));
      if (r) { setYear(roundYear(r)); nav("round-detail", { rid: r.id }); } else nav("rounds");
    }
  };
  const [porAbrir, setPorAbrir] = useState(null);
  useEffect(() => {
    if (/[?&]ir=/.test(window.location.search)) {
      setPorAbrir(window.location.href);
      try { window.history.replaceState(window.history.state, "", window.location.pathname); } catch {}
    }
    if (!("serviceWorker" in navigator)) return;
    const f = (e) => { if (e.data && e.data.type === "ABRIR") setPorAbrir(e.data.url); };
    navigator.serviceWorker.addEventListener("message", f);
    return () => navigator.serviceWorker.removeEventListener("message", f);
  }, []);
  useEffect(() => {
    if (!porAbrir || !loaded || !tempLoaded || !role || (!isAdmin && !yo)) return;
    const u = porAbrir; setPorAbrir(null);
    setTimeout(() => irRef.current(u), 50); // después de elegir la temporada inicial
  }, [porAbrir, loaded, tempLoaded, role, isAdmin, yo]);
  const abrirMenu = () => {
    setMenuOpen(true);
    try { window.history.pushState(hs({ ...estadoRef.current, menu: true }), ""); } catch {}
  };
  const cerrarMenu = () => {
    if (leerHs(window.history.state)?.menu) window.history.back();
    else setMenuOpen(false);
  };
  useEffect(() => {
    try { window.history.replaceState(hs(estadoRef.current), ""); } catch {}
    const onPop = (e) => {
      // Cargando una tarjeta: confirmar antes de salir para no perder lo ingresado
      if (document.body.classList.contains("cargando") && !window.confirm("¿Salir sin guardar la tarjeta?")) {
        try { window.history.pushState(hs(estadoRef.current), ""); } catch {}
        return;
      }
      const st = leerHs(e.state) || { view: "dashboard" };
      setMenuOpen(!!st.menu);
      if (st.view) {
        setView(st.view);
        if (st.pid) setSelPlayer(st.pid);
        if (st.rid) setSelRound(st.rid);
        const rz = st.raiz || raizDe(st.view, "dashboard");
        raizRef.current = rz; setRaiz(rz);
        estadoRef.current = { view: st.view, pid: st.pid, rid: st.rid, raiz: rz };
      }
      if (!st.menu) window.scrollTo(0, 0);
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);
  // Con el menú abierto no se desplaza la página de fondo
  useEffect(() => {
    if (typeof document === "undefined") return;
    document.body.style.overflow = menuOpen ? "hidden" : "";
  }, [menuOpen]);

  // Available years from rounds
  const availableYears = useMemo(() => {
    const yrs = new Set(rounds.map(roundYear));
    yrs.add(2025); yrs.add(2026);
    Object.keys(temporadas || {}).forEach(y => { if (Number(y) > 2000) yrs.add(Number(y)); });
    return [...yrs].sort();
  }, [rounds, temporadas]);

  // HCP iniciales por temporada: 2026 en grosspi/hcp2026; 2027+ en temporadas/{año}/hcp
  const hcpPorAnio = useMemo(() => {
    const m = { 2026: hcp2026 };
    Object.entries(temporadas || {}).forEach(([y, t]) => { if (Number(y) >= 2027 && t?.hcp) m[Number(y)] = t.hcp; });
    Object.defineProperty(m, "__picado", { value: picado || null, enumerable: false }); // para que el HCP cuente la Copa del Picado
    return m;
  }, [hcp2026, temporadas, picado]);
  const hcpYear = useMemo(
    () => conTemporadas(year >= 2027 ? (hcpPorAnio[year] || {}) : hcp2026, hcpPorAnio),
    [year, hcpPorAnio, hcp2026]
  );

  // Filter rounds by selected year — sorted by date so HCP calc respects chronological order
  const yearRounds = useMemo(() => 
    rounds
      .filter(r => roundYear(r) === year)
      .sort((a, b) => new Date(a.date) - new Date(b.date))
  , [rounds, year, temporadas]);

  // Rankings depend on the year
  const annual2025 = histLoaded ? ANNUAL_2025 : EMPTY_OBJ;

  const rankings = useMemo(() => {
    if (year === 2025) {
      // Use pre-computed annual data from Excel
      return players.map(p => {
        const a = annual2025[p.id];
        const netVals = a?.netPts ? Object.values(a.netPts) : [];
        const grossVals = a?.grossPts ? Object.values(a.grossPts) : [];
        const { total: totalNet7, best7: best7Net } = rankingScore(netVals);
        const { total: totalGross7, best7: best7Gross } = rankingScore(grossVals);
        // Build hcpHistory from round data for 2025 (gross-based: 36 - grossPts)
        const hcpHistory = a?.grossPts
          ? Object.entries(a.grossPts).map(([roundName, gp]) => ({
              roundName, hcp: 36 - gp, roundDate: null
            }))
          : [];
        return {
          ...p,
          totalNet: totalNet7,
          totalGross: totalGross7,
          totalNetAll: a?.totalNet || 0,
          totalGrossAll: a?.totalGross || 0,
          tarjetas: a?.numTarjetas || 0,
          best7Net,
          best7Gross,
          best7NetLabels: bestLabels(a?.netPts || {}),
          best7GrossLabels: bestLabels(a?.grossPts || {}),
          avgNet: best7Net.length > 0 ? totalNet7 / best7Net.length : 0,
          avgGross: best7Gross.length > 0 ? totalGross7 / best7Gross.length : 0,
          netByMonth: a?.netPts || {},
          grossByMonth: a?.grossPts || {},
          strokesByMonth: a?.strokes || {},
          hcpHistory,
          currentHcp: hcpHistory.length > 0 ? hcpHistory[hcpHistory.length-1].hcp : p.handicap,
        };
      }).sort(tiebreaker);
    }
    // For 2026+: compute from round data
    return computeRankingsFromRounds(players, yearRounds, year, hcpYear);
  }, [players, annual2025, year, yearRounds, hcpYear, temporadas]);

  // Palmarés: campeón Grosspi (mejores N) y campeón del Picado de cada año terminado
  const movimiento = useMemo(() => {
    if (year < 2026 || yearRounds.length < 2) return null;
    const ultima = yearRounds[yearRounds.length - 1];
    const antes = computeRankingsFromRounds(players, yearRounds.slice(0, -1), year, hcpYear).filter(p => p.tarjetas > 0);
    const posAntes = new Map(antes.map((p, i) => [p.id, i + 1]));
    const m = {};
    rankings.filter(p => p.tarjetas > 0).forEach((p, i) => {
      const a = posAntes.get(p.id);
      if (a) m[p.id] = a - (i + 1); // positivo = subió
    });
    return { desde: ultima.name, m };
  }, [players, yearRounds, year, hcpYear, rankings]);

  const palmares = useMemo(() => {
    const hoy = new Date().toISOString().slice(0, 10);
    const anioActual = new Date().getFullYear();
    return availableYears.filter(y => {
      if (temporadas[y]?.verano) return false; // el Abierto de Verano es amistoso: no va al palmarés
      const fin = temporadas[y]?.fin || (y === 2026 ? "2026-12-07" : `${y}-12-31`);
      return y < anioActual || hoy > fin;
    }).sort((a, b) => b - a).map(y => {
      let rk;
      if (y === 2025) {
        if (!histLoaded) return null;
        rk = players.map(p => {
          const a = ANNUAL_2025[p.id];
          const { total, best7 } = rankingScore(a?.netPts ? Object.values(a.netPts) : []);
          return { ...p, totalNet: total, best7Net: best7, tarjetas: a?.numTarjetas || 0 };
        }).sort(tiebreaker);
      } else {
        const yr = rounds.filter(r => roundYear(r) === y).sort((a, b) => new Date(a.date) - new Date(b.date));
        if (!yr.length) return null;
        rk = computeRankingsFromRounds(players, yr, y, conTemporadas(y >= 2027 ? (hcpPorAnio[y] || {}) : hcp2026, hcpPorAnio));
      }
      const g = rk.find(p => p.tarjetas > 0);
      let pic = null;
      const ed = picado?.[y];
      if (picadoTerminada(ed) && ed.scores) {
        const top3 = rk.filter(p => p.tarjetas > 0).slice(0, PICADO_TOP_EXCLUIDOS).map(p => p.id);
        const filas = Object.entries(ed.scores).filter(([, e]) => e && Array.isArray(e.holes)).map(([pid, e]) => ({
          pid, name: players.find(p => p.id === pid)?.name || pid, excluido: top3.includes(pid), ...picadoResult(e.holes, e.hcp) }));
        const c = picadoTabla(filas, "net").find(r => r.pos === 1);
        if (c) pic = { name: c.name, pts: c.net };
      }
      return { y, grosspi: g ? { name: g.name, pts: g.totalNet } : null, picado: pic };
    }).filter(Boolean);
  }, [availableYears, temporadas, histLoaded, players, rounds, hcpPorAnio, hcp2026, picado]);

  if (!loaded) return (
    <div style={S.loadScreen}>
      <img src={LOGO_SRC} alt="Grosspi" style={{width:120,borderRadius:16}} />
      <div style={{marginTop:16,color:"#374151",fontSize:14}}>Cargando campeonato...</div>
    </div>
  );

  if (!role) return <LoginScreen onLogin={handleLogin} />;
  // Un jugador no entra sin decir quién es. Un nombre guardado sólo se descarta si la lista real ya llegó y no está.
  if (!isAdmin && (!yo || (jugListos && !players.some(p => p.id === yo)))) return <QuienEres players={players} forzada onElegir={elegirYo} onVolver={handleLogout} />;

  const navItems = [
    {id:"dashboard",icon:"inicio",label:"Inicio"},
    {id:"ranking",icon:"ranking",label:"Ranking"},
    {id:"rounds",icon:"rondas",label:"Rondas"},
    {id:"players",icon:"jugadores",label:"Jugadores"},
    {id:"stats",icon:"estadisticas",label:"Estadísticas"},
    {id:"compare",icon:"comparar",label:"Comparar"},
    {id:"picado",icon:"picado",label:"Copa del Picado"},
    {id:"manual",icon:"tarjeta",label:isAdmin ? "Cargar ronda" : "Enviar tarjeta"},
    {id:"resumen",icon:"premio",label:"Resumen del año"},
    {id:"reglamento",icon:"reglamento",label:"Reglamento"},
    ...(isAdmin ? [{id:"mensaje",icon:"mensaje",label:"Enviar mensaje"}] : []),
    ...(isAdmin ? [{id:"cuotas",icon:"cuotas",label:"Cuotas"}] : []),
    ...(isAdmin ? [{id:"settings",icon:"config",label:"Configuración"}] : []),
  ];
  // Celular: en las pestañas se ve la marca; en el resto, un único botón "Volver"
  const enRaiz = TABS_RAIZ.includes(view);
  // El año de arriba no aplica donde la pantalla trae su propio filtro o no depende de la temporada
  const sinAnio = ["mas", "quien", "manual", "stats", "picado", "settings", "mensaje"].includes(view);
  const volver = () => { if (window.history.length > 1) window.history.back(); else nav(raiz); };

  return (
    <div style={S.app}>
      {/* Celular: barra superior (marca o Volver + año) y barra inferior de pestañas */}
      <div className="grosspi-topbar" style={{position:"fixed",top:0,left:0,right:0,height:58,zIndex:940,backgroundColor:"#1a472a",color:"#fff",alignItems:"center",gap:10,padding:"0 10px"}}>
        {!enRaiz ? (
          <button onClick={volver} aria-label="Volver a la pantalla anterior"
            style={{display:"flex",alignItems:"center",gap:2,minHeight:44,padding:"0 16px 0 8px",borderRadius:22,border:"1px solid #8fb39c",backgroundColor:"#2f6142",color:"#fff",fontSize:17,fontWeight:700,cursor:"pointer"}}>
            <Icono n="volver" size={24} sw={2.4} />Volver
          </button>
        ) : (
          <img src={LOGO_SRC} alt="" onClick={() => nav("dashboard")} style={{width:38,height:38,borderRadius:8,objectFit:"cover",cursor:"pointer"}} />
        )}
        <b style={{flex:1,fontSize:18,whiteSpace:"nowrap",overflow:"hidden",textOverflow:"ellipsis"}}>{enRaiz ? "Copa Grosspi" : ""}</b>
        {!sinAnio && (
          <select value={year} onChange={e=>setYear(Number(e.target.value))} aria-label="Temporada"
            style={{WebkitAppearance:"none",appearance:"none",backgroundColor:"#2f6142",backgroundImage:FLECHA_BLANCA,backgroundRepeat:"no-repeat",backgroundPosition:"right 13px center",color:"#fff",border:"1px solid #8fb39c",borderRadius:22,padding:"8px 38px 8px 16px",fontSize:17,fontWeight:700,minHeight:44}}>
            {availableYears.map(y => <option key={y} value={y}>{temporadas?.[y]?.verano ? `Verano ${y}` : y}</option>)}
          </select>
        )}
      </div>
      <nav className="grosspi-bottomnav" aria-label="Secciones" style={{position:"fixed",left:0,right:0,bottom:0,zIndex:950,backgroundColor:"#fff",borderTop:"1px solid #c9cfd5",boxShadow:"0 -2px 8px rgba(0,0,0,0.06)",paddingBottom:"env(safe-area-inset-bottom)"}}>
        {[["dashboard","inicio","Inicio"],["ranking","ranking","Ranking"],["rounds","rondas","Rondas"],["manual","tarjeta",isAdmin ? "Cargar" : "Tarjeta"],["mas","mas","Más"]].map(([id, ic, lb]) => {
          const activa = raiz === id;
          return (
            <button key={id} onClick={() => nav(id)} aria-current={activa ? "page" : undefined}
              style={{flex:1,position:"relative",border:"none",borderTop:`4px solid ${activa?"#1a472a":"transparent"}`,background:activa?"#e7ebee":"none",padding:"5px 0 7px",color:activa?"#1a472a":"#374151",fontWeight:activa?800:600,fontSize:14,cursor:"pointer",minHeight:64,display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",gap:2}}>
              <Icono n={ic} size={27} sw={activa ? 2.3 : 1.9} />
              {lb}
              {id === "manual" && isAdmin && pending.length > 0 && (
                <span aria-label={`${pending.length} tarjetas por revisar`} style={{position:"absolute",top:4,left:"calc(50% + 8px)",backgroundColor:"#9b2c2c",color:"#fff",borderRadius:10,fontSize:12,fontWeight:800,padding:"1px 6px",minWidth:20}}>{pending.length}</span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Menú lateral: sólo escritorio (en el celular se navega con la barra inferior y "Más") */}
      <nav
        style={S.sidebar}
        className={`grosspi-nav${menuOpen ? " open" : ""}`}
      >
        <div style={S.logoWrap} className="solo-escritorio">
          <img src={LOGO_SRC} alt="Grosspi" style={S.logoImg} />
        </div>
        {/* Year selector */}
        <div style={S.yearSelector} className="solo-escritorio-flex">
          {availableYears.map(y => (
            <button key={y} style={{...S.yearBtn, ...(year===y?S.yearBtnActive:{})}} onClick={() => setYear(y)}>
              {temporadas?.[y]?.verano ? `Verano ${y}` : y}
            </button>
          ))}
        </div>
        <div style={S.navList}>
          {navItems.map(n => (
            <button key={n.id} style={{...S.navBtn, ...(view===n.id?S.navActive:{})}} onClick={() => nav(n.id)}>
              <span style={{width:24,display:"inline-flex",justifyContent:"center"}}><Icono n={n.icon} size={21} /></span>
              <span style={{flex:1}}>{n.label}</span>
              {n.id==="manual" && isAdmin && pending.length > 0 && (
                <span style={{backgroundColor:"#9b2c2c",color:"#fff",borderRadius:10,fontSize:12,fontWeight:700,padding:"1px 6px",minWidth:20,textAlign:"center"}}>
                  {pending.length}
                </span>
              )}
            </button>
          ))}
        </div>
        <div style={{padding:"10px 14px",borderTop:"1px solid #2f6142"}}>
          <div style={{fontSize:13,color:"#dfe9e2",fontWeight:700,textTransform:"uppercase",letterSpacing:"0.05em",marginBottom:6}}>Tamaño de letra</div>
          <div style={{display:"flex",gap:6}}>
            {[["normal","A","Normal"],["grande","A+","Grande"]].map(([k,a,l]) => (
              <button key={k} onClick={() => setLetra(k)} aria-pressed={letra===k}
                style={{flex:1,minHeight:44,borderRadius:10,cursor:"pointer",fontWeight:800,
                  fontSize:k==="grande"?19:15,border:`1px solid ${letra===k?"#a9cdb5":"#8fb39c"}`,
                  backgroundColor:letra===k?"#2f6142":"transparent",color:"#fff"}}>
                {a} <span style={{fontSize:12,fontWeight:600}}>{l}</span>
              </button>
            ))}
          </div>
        </div>
        <div style={S.sideFooter}>
          <div style={S.footLabel}>{players.length} jugadores · {yearRounds.length} rondas ({year})</div>
          <div style={S.footLabel}>Las Lomas de La Dehesa</div>
          <div style={{marginTop:10,display:"flex",alignItems:"center",justifyContent:"space-between"}}>
            <span style={{fontSize:13,fontWeight:700,color:isAdmin?"#d9bf77":"#a9cdb5",textTransform:"uppercase",letterSpacing:"0.05em"}}>
              {isAdmin ? "Administrador" : "Jugador"}
            </span>
            <button
              onClick={() => { if (window.confirm("¿Salir de la app?")) handleLogout(); }}
              style={{fontSize:14,fontWeight:600,color:"#dfe9e2",border:"1px solid #8fb39c",borderRadius:8,backgroundColor:"transparent",cursor:"pointer",padding:"6px 12px"}}
            >
              Salir
            </button>
          </div>
        </div>
      </nav>

      {/* Main */}
      <main style={S.main}>
        <div className="contenido">
        {MODO_PRUEBA && (
          <div className="banner-prueba" style={{position:"sticky",top:0,zIndex:900,margin:"-4px 0 12px",padding:"8px 12px",borderRadius:8,backgroundColor:"#334155",color:"#fff",fontSize:12,fontWeight:700,display:"flex",justifyContent:"space-between",alignItems:"center",gap:8}}>
            <span>🧪 MODO PRUEBA · lo que hagas aquí no afecta la app real</span>
            <button onClick={salirModoPrueba} style={{border:"1px solid rgba(255,255,255,.6)",background:"transparent",color:"#fff",borderRadius:6,padding:"3px 8px",fontSize:11,cursor:"pointer"}}>Salir</button>
          </div>
        )}
        {view==="dashboard" && <InvitacionAvisos yo={yo} isAdmin={isAdmin} />}
        {view==="dashboard" && <Dashboard mensajes={mensajes} yoApp={yo} temporadas={temporadas} saveTemporada={saveTemporada} rankings={rankings} rounds={yearRounds} nav={nav} annual={year===2025?ANNUAL_2025:null} players={players} year={year} hcp2026={hcpYear} isAdmin={isAdmin} palmares={palmares} picado={picado} pendingIndex={indiceVisible} movimiento={movimiento}
          salidas={salidas} enVivo={enVivo} guardarSalida={guardarSalida} guardarVivo={guardarVivo} allRounds={rounds} objeciones={objeciones} />}
        {view==="ranking" && <RankingView rankings={rankings} nav={nav} year={year} hcpData={hcpYear} movimiento={movimiento} rounds={yearRounds} />}
        {view==="resumen" && <ResumenTemporada rankings={rankings} rounds={yearRounds} players={players} year={year} hcpData={hcpYear} />}
        {view==="mensaje" && isAdmin && <MensajeView players={players} salidas={salidas} mensajes={mensajes} pin={adminPin} />}
        {view==="mensaje" && !isAdmin && <div style={S.empty}>Acceso restringido a administradores</div>}
        {view==="cuotas" && isAdmin && <CuotasView players={players} year={year} cuotas={cuotas} saveCuota={saveCuota} />}
        {view==="cuotas" && !isAdmin && <div style={S.empty}>Acceso restringido a administradores</div>}
        {view==="rounds" && <Rounds rounds={yearRounds} players={players} nav={nav} year={year} hcp2026={hcpYear} isAdmin={isAdmin} saveRounds={saveRounds} allRounds={rounds} />}
        {view==="round-detail" && <RoundDetail rid={selRound} rounds={rounds} players={players} nav={nav} year={year} hcp2026={hcpYear} allYearRounds={yearRounds} isAdmin={isAdmin} saveRounds={saveRounds} allRounds={rounds} photoIndex={photoIndex} pendingIndex={indiceVisible} objeciones={objeciones} guardarObjecion={guardarObjecion} />}
        {view==="players" && <Players rankings={rankings} nav={nav} year={year} hcp2026={hcpYear} />}
        {view==="player-detail" && <PlayerDetail pid={selPlayer} rankings={rankings} rounds={yearRounds} allRounds={rounds} nav={nav} year={year} hcp2026={hcpYear} players={players} isAdmin={isAdmin} />}
        {view==="stats" && <Stats allRounds={rounds} players={players} rankings={rankings} year={year} hcp2026={hcpYear} availableYears={availableYears} />}
        {view==="compare" && <Compare rankings={rankings} cmpIds={cmpIds} setCmpIds={setCmpIds} rounds={yearRounds} allRounds={rounds} players={players} hcp2026={hcpYear} temporadas={temporadas} hcp2026Base={hcp2026} hcpPorAnio={hcpPorAnio} histLoaded={histLoaded} />}
        {view==="manual" && isAdmin && <CargarAdmin salidas={salidas} enviarSolicitudes={enviarSolicitudes} players={players} allRounds={rounds} yearRounds={yearRounds} saveRounds={saveRounds} nav={nav} pending={pending} removePendingRequest={removePendingRequest} photoIndex={photoIndex} hcpData={hcpYear} enVivo={enVivo} guardarVivo={guardarVivo} />}
        {view==="manual" && !isAdmin && <PlayerPhotoUpload salidas={salidas} players={players} enviarTarjetas={enviarTarjetas} yearRounds={yearRounds} allRounds={rounds} nav={nav} pendingIndex={indiceVisible}
          enVivo={enVivo} guardarVivo={guardarVivo} hcpData={hcpYear} enviarSolicitudes={enviarSolicitudes} />}
        {view==="quien" && <QuienEres players={players} actual={yo} onElegir={(id) => { elegirYo(id); volver(); }} />}
        {view==="mas" && <MasView nav={nav} yo={yo} yoNombre={players.find(p => p.id === yo)?.name} isAdmin={isAdmin} letra={letra} setLetra={setLetra} onLogout={handleLogout} resumen={`${players.length} jugadores · ${yearRounds.length} rondas en ${year}`} />}
        {view==="picado" && <CopaPicado players={players} allRounds={rounds} hcp2026={hcpYear} picado={picado} isAdmin={isAdmin} initialYear={year} savePicado={savePicado} />}
        {view==="reglamento" && <Reglamento hcp2026={hcp2026} saveHcp2026={saveHcp2026} isAdmin={isAdmin} year={year} temporada={temporadas[year]} />}
        {view==="settings" && isAdmin && <Settings players={players} savePlayers={savePlayers} rounds={rounds} saveRounds={saveRounds} hcp2026={hcp2026} saveHcp2026={saveHcp2026} photoIndex={photoIndex} adminPin={adminPin} saveAdminPin={saveAdminPin} temporadas={temporadas} saveTemporada={saveTemporada} hcpPorAnio={hcpPorAnio} />}
        {view==="settings" && !isAdmin && <div style={S.empty}>🔒 Acceso restringido a administradores</div>}
      </div>
      </main>
    </div>
  );
}

// Puesto 1°, 2° y 3°: círculo numerado (oro viejo, plata, bronce)
function Medalla({ i }) {
  const c = ["#8a6508", "#6b7280", "#8c5a2b"][i];
  return (
    <span aria-label={`${i + 1}° lugar`} className="denso" style={{ display: "inline-flex", alignItems: "center", justifyContent: "center",
      width: 28, height: 28, borderRadius: "50%", backgroundColor: c, color: "#fff", fontSize: 15, fontWeight: 800, lineHeight: 1 }}>{i + 1}</span>
  );
}

// Nombre abreviado que no se confunde entre jugadores con el mismo nombre de pila: "Sergio B.".
// Si dos de la lista `otros` quedan iguales (Jorge Mandiola / Jorge Méndez), pasa a "J. Mandiola".
function nombreBreve(name = "", otros = []) {
  const corto = (n) => {
    const p = String(n || "").trim().split(/\s+/);
    return p.length > 1 ? `${p[0]} ${p[p.length - 1].charAt(0)}.` : (p[0] || "");
  };
  const partes = String(name).trim().split(/\s+/);
  const base = corto(name);
  if (partes.length > 1 && otros.filter(o => corto(o) === base).length > 1) {
    return `${partes[0].charAt(0)}. ${partes[partes.length - 1]}`;
  }
  return base;
}

// ======== ÍCONOS ========
// Un solo set de íconos de trazo para la navegación. Heredan el color del texto (currentColor).
const ICONOS = {
  inicio: <><path d="M3.5 11.5 12 4l8.5 7.5" /><path d="M5.5 10v9.5h13V10" /><path d="M10 19.5v-5h4v5" /></>,
  campana: <><path d="M6 16.5V11a6 6 0 0 1 12 0v5.5l1.5 2h-15z" /><path d="M10 21h4" /><path d="M12 3v2" /></>,
  ranking: <><path d="M8 4h8v5a4 4 0 0 1-8 0V4z" /><path d="M8 6H5v1a3 3 0 0 0 3 3" /><path d="M16 6h3v1a3 3 0 0 1-3 3" /><path d="M12 13v4" /><path d="M8.5 20h7" /><path d="M10 17h4" /></>,
  rondas: <><rect x="4" y="5.5" width="16" height="14.5" rx="2" /><path d="M4 10h16" /><path d="M8.5 3.5v4" /><path d="M15.5 3.5v4" /></>,
  tarjeta: <><rect x="5" y="3.5" width="14" height="17" rx="2" /><path d="M12 8.5v7" /><path d="M8.5 12h7" /></>,
  mas: <><circle cx="5.5" cy="12" r="1.6" fill="currentColor" stroke="none" /><circle cx="12" cy="12" r="1.6" fill="currentColor" stroke="none" /><circle cx="18.5" cy="12" r="1.6" fill="currentColor" stroke="none" /></>,
  jugadores: <><circle cx="9" cy="8.5" r="3.2" /><path d="M3 19.5c.6-3.4 3-5.2 6-5.2s5.4 1.8 6 5.2" /><circle cx="17" cy="9.5" r="2.4" /><path d="M16.8 14.4c2.3.3 3.8 1.8 4.2 4.6" /></>,
  estadisticas: <><path d="M4 4v16h16" /><path d="M8.5 16v-4" /><path d="M12.5 16V8" /><path d="M16.5 16v-6" /></>,
  comparar: <><path d="M7 20V5" /><path d="M3.5 8.5 7 5l3.5 3.5" /><path d="M17 4v15" /><path d="M13.5 15.5 17 19l3.5-3.5" /></>,
  picado: <><path d="M8 21V3.5" /><path d="M8 4.5 18 8 8 11.5" /><path d="M4.5 21h8" /></>,
  reglamento: <><path d="M5 4.5h11a3 3 0 0 1 3 3V20H8a3 3 0 0 1-3-3V4.5z" /><path d="M9 9h6" /><path d="M9 12.5h6" /></>,
  premio: <><circle cx="12" cy="9" r="5" /><path d="M9 13.2 7.5 20.5 12 18l4.5 2.5L15 13.2" /></>,
  cuotas: <><rect x="3.5" y="6" width="17" height="12" rx="2" /><circle cx="12" cy="12" r="2.6" /><path d="M6.8 10v4" /><path d="M17.2 10v4" /></>,
  compartir: <><path d="M12 15V4" /><path d="M8 7.5 12 4l4 3.5" /><path d="M6 12v6.5a1.5 1.5 0 0 0 1.5 1.5h9a1.5 1.5 0 0 0 1.5-1.5V12" /></>,
  mensaje: <><path d="M4 5.5h16v11H11l-4.5 3.5v-3.5H4z" /><path d="M8 9.5h8" /><path d="M8 12.8h5" /></>,
  config: <><path d="M4 7h8" /><path d="M16 7h4" /><circle cx="14" cy="7" r="2" /><path d="M4 12h2" /><path d="M10 12h10" /><circle cx="8" cy="12" r="2" /><path d="M4 17h10" /><path d="M18 17h2" /><circle cx="16" cy="17" r="2" /></>,
  volver: <path d="M14.5 5 8 12l6.5 7" />,
  chevron: <path d="M9 5l7 7-7 7" />,
  abajo: <path d="M5 9l7 7 7-7" />,
};
function Icono({ n, size = 24, sw = 1.9, style }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={sw}
      strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false" style={{ flexShrink: 0, ...style }}>
      {ICONOS[n]}
    </svg>
  );
}

// Encabezado de pantalla
function Encabezado({ titulo, sub, children }) {
  return (
    <div style={{ display: "flex", alignItems: "flex-start", gap: 12, marginBottom: 18 }}>
      <div style={{ flex: 1, minWidth: 0 }}><h1 style={S.title}>{titulo}</h1>{sub ? <p style={{ ...S.sub, margin: "4px 0 0" }}>{sub}</p> : null}</div>
      {children}
    </div>
  );
}
// Título de tarjeta: cabecera de lado a lado con línea dorada. px/py = relleno de la tarjeta que lo contiene
function Banda({ sub, accion, px = 16, py = 16, mb = 12, children }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 4, minHeight: 54, margin: `-${py}px -${px}px ${mb}px`, padding: `8px ${px}px`, backgroundColor: "#f2f3f5", borderBottom: "3px solid #b98a2b", borderRadius: "13px 13px 0 0" }}>
      <div style={{ flex: 1, minWidth: 0 }}>
        <h2 style={{ ...S.cardTitle, fontSize: 20, fontWeight: 800, letterSpacing: "-0.025em", lineHeight: 1.2, margin: 0 }}>{children}</h2>
        {sub ? <div style={{ fontSize: 13, color: "#374151", marginTop: 1 }}>{sub}</div> : null}
      </div>
      {accion}
    </div>
  );
}

// Pestañas de la barra inferior y secciones que cuelgan de "Más"
const TABS_RAIZ = ["dashboard", "ranking", "rounds", "manual", "mas"];
const SUB_MAS = ["players", "stats", "compare", "picado", "reglamento", "settings", "resumen", "cuotas", "mensaje"];
const raizDe = (v, actual) => TABS_RAIZ.includes(v) ? v : SUB_MAS.includes(v) ? "mas" : actual;

// "Más": pantalla completa con filas grandes (antes era un panel lateral)
function MasView({ nav, yo, yoNombre, isAdmin, letra, setLetra, onLogout, resumen }) {
  const filas = [
    ["picado", "picado", "Copa del Picado", "El torneo de fin de año"],
    ["players", "jugadores", "Jugadores", "Lista alfabética y ficha de cada uno"],
    ["stats", "estadisticas", "Estadísticas", "Handicap y rendimiento del grupo"],
    ["compare", "comparar", "Comparar y duelos", "Quién le gana a quién, lado a lado"],
    ["resumen", "premio", "Resumen de la temporada", "Premios y números del año"],
    ["reglamento", "reglamento", "Reglamento", "Las reglas de la copa"],
    ...(isAdmin ? [["mensaje", "mensaje", "Enviar mensaje", "A todo el grupo o a los de una salida"]] : []),
    ...(isAdmin ? [["cuotas", "cuotas", "Cuotas", "Quién pagó la cuota del año"]] : []),
    ...(isAdmin ? [["settings", "config", "Configuración", "Jugadores, temporadas, fotos y PIN"]] : []),
  ];
  return (
    <div style={S.view}>
      <Encabezado titulo="Más" sub="El resto de la copa y tus ajustes" />
      <div style={{ ...S.card, padding: "4px 14px" }}>
        {filas.map(([id, ic, titulo, desc], i) => (
          <button key={id} onClick={() => nav(id)}
            style={{ display: "flex", alignItems: "center", gap: 14, width: "100%", minHeight: 72, padding: "10px 0", border: "none", borderTop: i ? "1px solid #d5dae0" : "none", background: "none", cursor: "pointer", textAlign: "left", color: "#16202b" }}>
            <span style={{ width: 46, height: 46, borderRadius: 12, backgroundColor: "#e7ebee", color: "#1a472a", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}><Icono n={ic} size={27} /></span>
            <span style={{ flex: 1, minWidth: 0 }}>
              <span style={{ display: "block", fontSize: 18, fontWeight: 700 }}>{titulo}</span>
              <span style={{ display: "block", fontSize: 14.5, color: "#374151", marginTop: 1 }}>{desc}</span>
            </span>
            <span style={{ color: "#374151", display: "flex" }}><Icono n="chevron" size={22} sw={2.2} /></span>
          </button>
        ))}
      </div>
      <AvisosCard yo={yo} isAdmin={isAdmin} />
      <div style={S.card}>
        <Banda>Tamaño de letra</Banda>
        <div style={{ display: "flex", gap: 10 }}>
          {[["normal", "Normal", 17], ["grande", "Grande", 21]].map(([k, l, fs]) => (
            <button key={k} onClick={() => setLetra(k)} aria-pressed={letra === k}
              style={{ flex: 1, minHeight: 64, borderRadius: 12, cursor: "pointer", fontWeight: 700, fontSize: fs,
                border: `2px solid ${letra === k ? "#1a472a" : "#6b7280"}`, backgroundColor: letra === k ? "#e7ebee" : "#fff", color: "#16202b" }}>
              {letra === k ? "✓ " : ""}{l}
            </button>
          ))}
        </div>
      </div>
      {yoNombre && <div style={{ ...S.card, display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12 }}>
        <div style={{ minWidth: 0 }}>
          <div style={{ fontSize: 14.5, color: "#374151" }}>En este teléfono eres</div>
          <div style={{ fontSize: 18, fontWeight: 700 }}>{yoNombre}</div>
        </div>
        <button style={{ ...S.btn, ...S.btnS, fontSize: 16 }} onClick={() => nav("quien")}>Cambiar</button>
      </div>}
      <div style={{ ...S.card, display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12 }}>
        <div>
          <div style={{ fontSize: 14.5, color: "#374151" }}>Entraste como</div>
          <div style={{ fontSize: 18, fontWeight: 700 }}>{isAdmin ? "Administrador" : "Jugador"}</div>
        </div>
        <button style={{ ...S.btn, ...S.btnS, fontSize: 16 }}
          onClick={() => { if (window.confirm("¿Salir de la app?")) onLogout(); }}>Salir</button>
      </div>
      <div style={{ textAlign: "center", fontSize: 14.5, color: "#374151", padding: "4px 0 8px" }}>{resumen}<br />Las Lomas de La Dehesa</div>
    </div>
  );
}

// ======== FUNCIONES 2027 ========
// Resumen sin foto de una tarjeta enviada: es lo que ven los jugadores mientras el admin la revisa
function resumenSolicitud(r) {
  return {
    id: r.id,
    roundName: r.roundName || "",
    date: r.date || "",
    playerIds: Array.isArray(r.playerIds) && r.playerIds.length ? r.playerIds : (r.playerId ? [r.playerId] : []),
    submittedAt: r.submittedAt || "",
  };
}
function hoyISO() {
  const h = new Date();
  return `${h.getFullYear()}-${String(h.getMonth() + 1).padStart(2, "0")}-${String(h.getDate()).padStart(2, "0")}`;
}
const fechaLarga = (d) => fechaLocal(String(d || "").slice(0, 10)).toLocaleDateString("es-CL", { day: "numeric", month: "long" });

// 1 · Estado de mi tarjeta: en revisión (enviada y aún no cargada) o cargada en los últimos 10 días
function EstadoMiTarjeta({ yo, pendingIndex, rounds, puntos }) {
  const enRevision = Object.values(pendingIndex || {}).filter(e => e && Array.isArray(e.playerIds) && e.playerIds.includes(yo));
  const ahora = Date.now();
  const cargadas = (rounds || []).filter(r => {
    const l = r.scores?.[yo] && r.scores_log?.[yo]?.loadedAt;
    if (!l) return false;
    const dt = ahora - new Date(l).getTime();
    return dt > -86400000 && dt < 10 * 86400000;
  });
  if (!enRevision.length && !cargadas.length) return null;
  const pastilla = { borderRadius: 13, padding: "4px 11px", fontSize: 14.5, lineHeight: 1.35 };
  const corta = (d) => fechaLocal(String(d).slice(0, 10)).toLocaleDateString("es-CL", { day: "numeric", month: "short" });
  return (
    <div className="estado-tarjeta" style={{ display: "flex", flexWrap: "wrap", gap: 6, alignSelf: "center" }}>
      {enRevision.map(e => (
        <span key={e.id} role="status" style={{ ...pastilla, backgroundColor: "#f8f1dc", border: "1px solid #e4d5a6", color: "#4a3604" }}>
          <b>En revisión:</b> {e.roundName}{e.date ? ` (${corta(e.date)})` : ""}
        </span>
      ))}
      {cargadas.map(r => (
        <span key={r.id} role="status" style={{ ...pastilla, backgroundColor: "#eef5ef", border: "1px solid #cfe1d4", color: "#1f4d30" }}>
          <b>✓ Cargada:</b> {r.name}{puntos?.[r.name] != null ? ` · ${puntos[r.name]} puntos` : ""}
        </span>
      ))}
    </div>
  );
}

// Lista de todas las tarjetas enviadas que el admin aún no carga (pantalla Enviar tarjeta)
// Tarjetas guardadas en este teléfono que todavía no llegan al administrador
function TarjetasPorEnviar({ players }) {
  const cola = useCola();
  const [probando, setProbando] = useState(false);
  const [nota, setNota] = useState(null);
  if (!cola.length) return null;
  const nombre = (pid) => players.find(p => p.id === pid)?.name || pid;
  const probar = async () => {
    setProbando(true); setNota(null);
    await Promise.race([Promise.all(cola.map(e => enviarDeCola(e).catch(() => {}))), new Promise(r => setTimeout(r, 8000))]);
    setProbando(false);
    if (leerCola().length) setNota("Todavía no sale. Puedes cerrar la app: se envía sola cuando la abras con señal.");
  };
  return (
    <div style={{ ...S.card, backgroundColor: "#fdf6e3", borderColor: "#d9b65c" }}>
      <h2 style={{ ...S.cardTitle, margin: "0 0 2px" }}>{cola.length === 1 ? "Tarjeta por enviar" : `Tarjetas por enviar (${cola.length})`}</h2>
      <div style={{ fontSize: 15.5, color: "#374151", marginBottom: 6 }}>{cola.length === 1 ? "Está guardada en este teléfono. Se envía sola cuando haya señal; no la mandes de nuevo." : "Están guardadas en este teléfono. Se envían solas cuando haya señal; no las mandes de nuevo."}</div>
      {cola.map((e, i) => (
        <div key={e.id} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10, padding: "8px 0", borderTop: i ? "1px solid #e6dcc0" : "none" }}>
          <div style={{ minWidth: 0 }}>
            <div style={{ fontSize: 16.5, fontWeight: 700, color: "#16202b" }}>{e.roundName || "Tarjeta"}{e.date ? ` · ${fechaLarga(e.date)}` : ""}</div>
            <div style={{ fontSize: 15.5, color: "#374151" }}>{(e.playerIds || []).map(nombre).join(", ")}</div>
          </div>
          {!enVuelo[e.id] && <button style={{ ...S.link, minHeight: 44, color: "#9b2c2c", flexShrink: 0 }} onClick={() => { if (confirm("¿Borrar esta tarjeta sin enviarla? Se pierden la foto y los golpes.")) guardarCola(leerCola().filter(x => x.id !== e.id)); }}>Borrar</button>}
        </div>
      ))}
      {nota && <div role="status" style={{ fontSize: 15, fontWeight: 600, color: "#7a5a06", marginTop: 4 }}>{nota}</div>}
      <button style={{ ...S.btn, ...S.btnS, width: "100%", marginTop: 8 }} disabled={probando} onClick={probar}>{probando ? "Enviando…" : "Enviar ahora"}</button>
    </div>
  );
}
function TarjetasEnRevision({ pendingIndex, players }) {
  const lista = Object.values(pendingIndex || {}).filter(e => e && e.id).sort((a, b) => String(b.submittedAt).localeCompare(String(a.submittedAt)));
  if (!lista.length) return null;
  const nombre = (pid) => players.find(p => p.id === pid)?.name || pid;
  return (
    <div style={{ ...S.card, backgroundColor: "#fbf7ea", borderColor: "#d9c48f" }}>
      <h2 style={{ ...S.cardTitle, margin: "0 0 2px" }}>Tarjetas en revisión ({lista.length})</h2>
      <div style={{ fontSize: 14.5, color: "#374151", marginBottom: 8 }}>Ya fueron enviadas; no hace falta mandarlas de nuevo.</div>
      {lista.map((e, i) => (
        <div key={e.id} style={{ padding: "8px 0", borderTop: i ? "1px solid #e6dcc0" : "none" }}>
          <div style={{ fontSize: 16.5, fontWeight: 700, color: "#16202b" }}>{e.roundName || "Tarjeta"}{e.date ? ` · ${fechaLarga(e.date)}` : ""}</div>
          <div style={{ fontSize: 15.5, color: "#374151" }}>{(e.playerIds || []).map(nombre).join(", ")}</div>
        </div>
      ))}
    </div>
  );
}

// "Jugaron 1 de 23" en la temporada en curso; en las anteriores, cuántos jugaron
function cuantosJugaron(r, n, players, year) {
  const actual = (anioDeFecha(hoyISO()) || new Date().getFullYear()) === year && !/^adic/i.test(r.name) && rondasAnio(year).includes(r.name);
  return actual ? `Jugaron ${n} de ${players.length}` : `${n} ${n === 1 ? "jugador" : "jugadores"}`;
}
// Quiénes no han jugado una ronda, en una línea que se despliega (para los jugadores, al final de la ronda)
function FaltanEnRonda({ round, players, year }) {
  const [abierto, setAbierto] = useState(false);
  if ((anioDeFecha(hoyISO()) || new Date().getFullYear()) !== year || /^adic/i.test(round.name) || !rondasAnio(year).includes(round.name)) return null;
  const faltan = players.filter(p => !round.scores?.[p.id]).sort((a, b) => a.name.localeCompare(b.name, "es"));
  if (!faltan.length) return null;
  return (
    <div style={{ ...S.card, padding: "6px 14px" }}>
      <button aria-expanded={abierto} onClick={() => setAbierto(!abierto)} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10, width: "100%", minHeight: 46, padding: 0, border: "none", backgroundColor: "transparent", fontFamily: "inherit", fontSize: 16, color: "#1f2937", textAlign: "left", cursor: "pointer" }}>
        <span>Jugaron {players.length - faltan.length} de {players.length}</span>
        <span style={{ fontWeight: 700, color: "#1a472a", whiteSpace: "nowrap" }}>{abierto ? "Ocultar" : "Ver quiénes faltan"}</span>
      </button>
      {abierto && <div style={{ fontSize: 16, lineHeight: 1.5, color: "#1f2937", padding: "2px 0 8px" }}>{faltan.map(p => p.name).join(", ")}</div>}
    </div>
  );
}

// 6 · Por qué uno queda arriba en un empate. Sigue el mismo orden del reglamento (Art. 16) que usa
// el ranking: suma de las 3 mejores tarjetas, luego de las 2 mejores, luego la mejor. Sólo explica; no ordena.
function explicarDesempate(arriba, abajo) {
  for (let k = 3; k >= 1; k--) {
    const s = (p) => (p.best7Net || []).slice(0, k).reduce((x, v) => x + v, 0);
    if (s(arriba) !== s(abajo)) {
      return k === 1 ? `tener la mejor tarjeta (${s(arriba)} contra ${s(abajo)})` : `la suma de sus ${k} mejores tarjetas (${s(arriba)} contra ${s(abajo)})`;
    }
  }
  return "orden de lista: el desempate del reglamento (3, 2 y 1 mejores tarjetas) también da igual";
}

// Imagen para compartir: se ofrece el menú de compartir del teléfono; si no existe, se descarga
async function compartirLienzo(c, nombre, titulo) {
  const blob = await new Promise(r => c.toBlob(r, "image/png"));
  const file = new File([blob], nombre, { type: "image/png" });
  if (navigator.canShare && navigator.canShare({ files: [file] })) {
    try { await navigator.share({ files: [file], title: titulo }); return; } catch (e) { if (e?.name === "AbortError") return; }
  }
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob); a.download = nombre; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}
const FUENTE = "'DM Sans', system-ui, sans-serif";

// 5 · Compartir el ranking como imagen (para el grupo de WhatsApp)
async function compartirRanking(rankings, year, modo) {
  const gross = modo === "gross";
  const filas = (gross ? [...rankings].sort((a, b) => b.totalGross - a.totalGross) : rankings).filter(p => p.tarjetas > 0).slice(0, 30);
  const W = 1080, rowH = 64, top = 250, H = top + filas.length * rowH + 110;
  const c = document.createElement("canvas");
  c.width = W; c.height = H;
  const x = c.getContext("2d");
  x.fillStyle = "#eef0f2"; x.fillRect(0, 0, W, H);
  x.fillStyle = "#1a472a"; x.fillRect(0, 0, W, 180);
  x.fillStyle = "#fff"; x.font = `800 54px ${FUENTE}`; x.fillText(`Ranking ${year}${gross ? " · Gross" : ""}`, 56, 88);
  x.font = `400 30px ${FUENTE}`; x.fillStyle = "#dfe9e2";
  x.fillText(`Copa Grosspi · al ${new Date().toLocaleDateString("es-CL", { day: "numeric", month: "long", year: "numeric" })}`, 56, 140);
  x.fillStyle = "#374151"; x.font = `700 24px ${FUENTE}`;
  x.fillText("#", 56, top - 24); x.fillText("JUGADOR", 130, top - 24);
  x.textAlign = "right"; x.fillText("TARJETAS", 860, top - 24); x.fillText("PUNTOS", 1020, top - 24); x.textAlign = "left";
  filas.forEach((p, i) => {
    const y = top + i * rowH;
    x.fillStyle = i % 2 ? "#eef0f2" : "#ffffff"; x.fillRect(32, y, W - 64, rowH);
    x.fillStyle = "#16202b"; x.font = `700 30px ${FUENTE}`;
    x.fillText(String(i + 1), 56, y + 42);
    x.font = `${i < 3 ? "700" : "500"} 30px ${FUENTE}`;
    x.fillText(p.name, 130, y + 42);
    x.textAlign = "right"; x.font = `500 28px ${FUENTE}`; x.fillStyle = "#374151";
    x.fillText(String(p.tarjetas), 860, y + 42);
    x.fillStyle = "#1a472a"; x.font = `800 32px ${FUENTE}`; x.fillText(String(gross ? p.totalGross : p.totalNet), 1020, y + 42);
    x.textAlign = "left";
  });
  x.fillStyle = "#374151"; x.font = `400 22px ${FUENTE}`;
  x.fillText(`Suma de las mejores ${mejoresAnio(year)} tarjetas · Las Lomas de La Dehesa`, 56, H - 44);
  await compartirLienzo(c, `Ranking_${year}${gross ? "_gross" : ""}.png`, `Ranking ${year}`);
}

// 7 · Cuotas: lista simple de quién pagó la cuota anual. La marca el admin (tesorero).
// ===== Mensajes del administrador =====
const MENSAJE_DIAS = 3, MENSAJE_MAX = 200;
const MENSAJES_VISTOS = "grosspi:mensajesVistos";
const mensajesVigentes = (mensajes) => Object.values(mensajes || {}).filter(m => m && m.id && m.texto && Date.now() - Date.parse(m.at || 0) < MENSAJE_DIAS * 86400000)
  .sort((a, b) => String(b.at).localeCompare(String(a.at)));
const cuandoMensaje = (iso) => {
  const d = new Date(iso), dia = (x) => `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, "0")}-${String(x.getDate()).padStart(2, "0")}`;
  const cual = dia(d) === hoyISO() ? "hoy" : dia(d) === dia(new Date(Date.now() - 86400000)) ? "ayer" : fechaCorta(dia(d));
  return `${cual}, ${d.getHours()}:${String(d.getMinutes()).padStart(2, "0")}`;
};
// En Inicio: cada uno lo cierra con un toque; a los 3 días se va solo
function MensajesInicio({ mensajes, yo }) {
  const [vistos, setVistos] = useState(() => lsGet(MENSAJES_VISTOS, []) || []);
  const lista = mensajesVigentes(mensajes).filter(m => !vistos.includes(m.id) && (!m.para || (yo && Object.values(m.para).includes(yo)))).slice(0, 2); // de a dos, para no llenar Inicio
  if (!lista.length) return null;
  const cerrar = (id) => { const v = [...vistos, id].slice(-40); setVistos(v); lsSet(MENSAJES_VISTOS, v); };
  return lista.map(m => (
    <div key={m.id} style={{ ...S.card, padding: "10px 6px 10px 14px", borderLeft: "4px solid #b98a2b", display: "flex", alignItems: "flex-start", gap: 6 }}>
      <div style={{ flex: 1, minWidth: 0, padding: "2px 0" }}>
        <div style={{ fontSize: 16.5, fontWeight: 600, color: "#111827", lineHeight: 1.4, whiteSpace: "pre-line", overflowWrap: "anywhere" }}>{m.texto}</div>
        <div style={{ fontSize: 14.5, color: "#374151", marginTop: 2 }}>{m.para ? m.titulo : "Administrador"} · {cuandoMensaje(m.at)}</div>
      </div>
      <button aria-label="Cerrar este mensaje" onClick={() => cerrar(m.id)} style={{ width: 44, height: 44, flexShrink: 0, border: "none", background: "none", color: "#374151", fontSize: 20, fontWeight: 700, cursor: "pointer" }}>✕</button>
    </div>
  ));
}
function MensajeView({ players, salidas, mensajes, pin }) {
  const [texto, setTexto] = useState("");
  const [salida, setSalida] = useState("");
  const [revisar, setRevisar] = useState(false);
  const [ocupado, setOcupado] = useState(null);
  const [msg, setMsg] = useState(null);
  const [subs, setSubs] = useState(null); // personas con avisos activos; null = no se sabe
  const idRef = useRef(null); // un mismo id mientras se reintenta el mismo mensaje
  useEffect(() => { fbGetStrict(AVISOS_SUBS).then(v => setSubs([...new Set(Object.values(v || {}).map(x => x && x.pid).filter(Boolean))])).catch(() => setSubs(null)); }, []);
  const todos = players.map(p => p.name), nombre = (pid) => nombreBreve(players.find(p => p.id === pid)?.name || pid, todos);
  const proximas = Object.values(salidas || {}).filter(s => s && s.id && s.date >= hoyISO() && jugadoresSalida(s).length)
    .sort((a, b) => (a.date + String(a.hora || "99:99").padStart(5, "0")).localeCompare(b.date + String(b.hora || "99:99").padStart(5, "0")));
  const elegida = proximas.find(s => s.id === salida) || null;
  const destino = elegida ? jugadoresSalida(elegida) : players.map(p => p.id);
  const conAviso = subs ? destino.filter(pid => subs.includes(pid)).length : null;
  const limpio = texto.trim(), titulo = elegida ? `Sobre tu salida del ${fechaCorta(elegida.date)}` : "Mensaje de la Copa Grosspi";
  const enviar = async () => {
    setOcupado("enviar"); setMsg(null);
    if (!idRef.current) idRef.current = "msj" + Date.now();
    const a = lsGet(AVISOS_KEY, null), ctl = new AbortController(), corte = setTimeout(() => ctl.abort(), 25000);
    try {
      const r = await fetch("/api/mensaje", { method: "POST", signal: ctl.signal, headers: { "Content-Type": "application/json" }, body: JSON.stringify({ pin, id: idRef.current, texto: limpio, salida: elegida ? elegida.id : undefined, de: a ? a.hash : undefined }) });
      const j = await r.json().catch(() => ({}));
      if (j.error === "PIN") setMsg({ ok: false, t: "El PIN de administrador cambió. Sal de la app y vuelve a entrar como administrador." });
      else if (j.error === "SALIDA") setMsg({ ok: false, t: "Esa salida ya no existe. Elige otra vez a quién va." });
      else if (!r.ok) throw new Error("FALLO");
      else {
        setMsg({ ok: true, t: j.repetido ? "Ese mensaje ya se había enviado." : `Mensaje enviado. ${j.enviados ? `Salió a ${j.enviados} ${j.enviados === 1 ? "teléfono" : "teléfonos"} y queda en Inicio por ${MENSAJE_DIAS} días.` : `Queda en Inicio por ${MENSAJE_DIAS} días.`}` });
        idRef.current = null; setTexto(""); setSalida(""); setRevisar(false);
      }
    } catch { setMsg({ ok: false, t: "No se pudo confirmar el envío. Revisa la señal y toca Enviar otra vez: no se manda dos veces." }); }
    finally { clearTimeout(corte); setOcupado(null); }
  };
  const quitar = async (m) => {
    if (!confirm("¿Quitar este mensaje de Inicio? El aviso que ya llegó a los teléfonos no se puede retirar.")) return;
    setOcupado(m.id); setMsg(null);
    try { await fbUpdateStrict({ [`${DB.mensajes}/${m.id}`]: null }); } catch (e) { setMsg({ ok: false, t: errorGuardar(e) }); } finally { setOcupado(null); }
  };
  const enviados = mensajesVigentes(mensajes);
  const rotulo = { display: "block", fontSize: 16, fontWeight: 700, color: "#1f2937", marginBottom: 6 };
  return (
    <div style={S.view}>
      <Encabezado titulo="Enviar mensaje" sub="Llega como aviso al celular y queda en Inicio por 3 días." />
      {msg && <div role="status" style={{ padding: "12px 14px", borderRadius: 10, marginBottom: 14, fontSize: 16, fontWeight: 600, backgroundColor: msg.ok ? "#f1f7f2" : "#fef2f2", color: msg.ok ? "#065f46" : "#991b1b", border: `1px solid ${msg.ok ? "#a9cdb5" : "#e0b4ae"}` }}>{msg.t}</div>}
      {MODO_PRUEBA ? <div style={S.card}>En modo prueba no se envían mensajes.</div> : !revisar ? (
        <div style={S.card}>
          <label style={rotulo} htmlFor="msj-para">Para</label>
          <select id="msj-para" value={elegida ? salida : ""} onChange={e => { setSalida(e.target.value); idRef.current = null; }} style={{ ...S.input, marginBottom: 14 }}>
            <option value="">Todo el grupo</option>
            {proximas.map(s => <option key={s.id} value={s.id}>Salida {fechaCorta(s.date)}{horaCorta(s.hora) ? `, ${horaCorta(s.hora)} hrs` : ""} ({jugadoresSalida(s).map(nombre).join(", ")})</option>)}
          </select>
          <label style={rotulo} htmlFor="msj-texto">Mensaje</label>
          <textarea id="msj-texto" value={texto} maxLength={MENSAJE_MAX} rows={4} placeholder="Ej: El sábado la cancha abre a las 9:00." onChange={e => { setTexto(e.target.value); idRef.current = null; }}
            style={{ ...S.input, fontFamily: "inherit", fontSize: 17, lineHeight: 1.4, resize: "vertical" }} />
          <div style={{ fontSize: 14.5, color: "#374151", textAlign: "right", margin: "4px 0 12px" }}>{texto.length} de {MENSAJE_MAX}</div>
          <button style={{ ...S.btn, ...S.btnP, width: "100%", minHeight: 52, fontSize: 17, opacity: limpio ? 1 : 0.5 }} disabled={!limpio} onClick={() => { setMsg(null); setRevisar(true); try { window.scrollTo(0, 0); } catch {} }}>Revisar antes de enviar</button>
        </div>
      ) : (
        <div style={S.card}>
          <Banda>Así va a llegar</Banda>
          <div style={{ display: "flex", gap: 12, alignItems: "flex-start", backgroundColor: "#eceef1", borderRadius: 16, padding: "12px 14px", marginBottom: 14 }}>
            <img src="/icons/icon-96x96.png" alt="" width={40} height={40} style={{ borderRadius: 10, flexShrink: 0 }} />
            <div style={{ minWidth: 0 }}>
              <div style={{ fontSize: 16, fontWeight: 700, color: "#111827" }}>{titulo}</div>
              <div style={{ fontSize: 16, color: "#1f2937", lineHeight: 1.4, whiteSpace: "pre-line", overflowWrap: "anywhere" }}>{limpio}</div>
            </div>
          </div>
          <div style={{ fontSize: 16, color: "#1f2937", lineHeight: 1.45, marginBottom: 14 }}>
            Para <b>{elegida ? juntar(destino.map(nombre)) : `todo el grupo (${destino.length} jugadores).`}</b>
            {conAviso !== null && (conAviso === destino.length ? " Todos tienen los avisos activados." : conAviso ? ` ${conAviso} ${conAviso === 1 ? "tiene" : "tienen"} los avisos activados; el resto lo ve al abrir la app.` : " Nadie de ellos tiene los avisos activados: lo ven al abrir la app.")}
          </div>
          <div style={{ display: "flex", gap: 8 }}>
            <button style={{ ...S.btn, ...S.btnS, flex: 1 }} disabled={!!ocupado} onClick={() => setRevisar(false)}>Corregir</button>
            <button style={{ ...S.btn, ...S.btnP, flex: 1.6, minHeight: 52, fontSize: 17 }} disabled={!!ocupado} onClick={enviar}>{ocupado === "enviar" ? "Enviando…" : "Enviar"}</button>
          </div>
        </div>
      )}
      {enviados.length > 0 && <div style={S.card}>
        <Banda sub="Los que siguen a la vista en Inicio">Enviados</Banda>
        {enviados.map((m, i) => (
          <div key={m.id} style={{ display: "flex", alignItems: "center", gap: 10, padding: "9px 0", borderTop: i ? "1px solid #d5dae0" : "none" }}>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontSize: 16, color: "#111827", lineHeight: 1.35, whiteSpace: "pre-line", overflowWrap: "anywhere" }}>{m.texto}</div>
              <div style={{ fontSize: 14.5, color: "#374151" }}>{m.para ? `A ${Object.values(m.para).map(nombre).join(", ")}` : "A todos"} · {cuandoMensaje(m.at)}</div>
            </div>
            <button style={{ ...S.btn, ...S.btnS, padding: "8px 14px", minHeight: 44, flexShrink: 0 }} disabled={!!ocupado} onClick={() => quitar(m)}>Quitar</button>
          </div>
        ))}
      </div>}
    </div>
  );
}
function CuotasView({ players, year, cuotas, saveCuota }) {
  const [msg, setMsg] = useState(null);
  const [ocupado, setOcupado] = useState(null);
  const delAnio = cuotas?.[year] || {};
  const lista = [...players].sort((a, b) => a.name.localeCompare(b.name, "es"));
  const pagaron = lista.filter(p => delAnio[p.id]).length;
  const marcar = async (p, valor) => {
    if (!valor && !window.confirm(`¿Dejar la cuota ${year} de ${p.name} como pendiente?`)) return;
    setOcupado(p.id); setMsg(null);
    try { await saveCuota(year, p.id, valor); }
    catch { setMsg(`No se pudo guardar la cuota de ${p.name}. Revisa la conexión e intenta de nuevo.`); }
    finally { setOcupado(null); }
  };
  return (
    <div style={S.view}>
      <div style={S.hdr}>
        <h1 style={S.title}>Cuotas {year}</h1>
        <p style={S.sub}>Pagaron <b>{pagaron}</b> de {lista.length}{lista.length - pagaron ? ` · faltan ${lista.length - pagaron}` : " · todos al día"}. Solo el admin ve esta lista.</p>
      </div>
      <div aria-hidden="true" style={{ height: 10, borderRadius: 5, backgroundColor: "#d5dae0", overflow: "hidden", marginBottom: 14 }}>
        <div style={{ width: `${lista.length ? (pagaron / lista.length) * 100 : 0}%`, height: "100%", backgroundColor: "#1a472a" }} />
      </div>
      {msg && <div role="alert" style={{ padding: "10px 14px", borderRadius: 8, marginBottom: 12, fontSize: 15.5, fontWeight: 600, backgroundColor: "#fef2f2", color: "#991b1b", border: "1px solid #e0b4ae" }}>{msg}</div>}
      <div style={{ ...S.card, padding: "4px 14px" }}>
        {lista.map((p, i) => {
          const fecha = delAnio[p.id];
          return (
            <div key={p.id} style={{ display: "flex", alignItems: "center", gap: 10, minHeight: 66, padding: "8px 0", borderTop: i ? "1px solid #d5dae0" : "none" }}>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontWeight: 700, fontSize: 17, color: "#16202b" }}>{p.name}</div>
                <div style={{ fontSize: 14.5, color: fecha ? "#1f6f43" : "#374151", fontWeight: fecha ? 600 : 400 }}>
                  {fecha ? `Pagó${/^\d{4}-\d{2}-\d{2}$/.test(String(fecha)) ? ` el ${fechaLarga(fecha)}` : ""}` : "Pendiente"}
                </div>
              </div>
              <button disabled={ocupado === p.id} onClick={() => marcar(p, fecha ? null : hoyISO())} aria-pressed={!!fecha}
                style={{ ...S.btn, minHeight: 48, minWidth: 132, padding: "10px 12px", borderRadius: 10, fontSize: 16, fontWeight: 700, whiteSpace: "nowrap",
                  border: `1px solid ${fecha ? "#1a472a" : "#6b7280"}`, backgroundColor: fecha ? "#1a472a" : "#fff", color: fecha ? "#fff" : "#1f2937", opacity: ocupado === p.id ? 0.6 : 1 }}>
                {fecha ? "✓ Pagada" : "Marcar pagada"}
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// 8 · Resumen de la temporada: premios y números del año, y una lámina por jugador para compartir.
// Todo sale de los puntos, golpes y HCP que la app ya muestra; aquí sólo se cuentan y comparan.
function datosResumen(rankings, rounds, players, year, hcpData) {
  const activos = rankings.filter(p => p.tarjetas > 0);
  const porJugador = {};
  const hoyoSuma = Array(18).fill(0), hoyoN = Array(18).fill(0);
  let tarjetas = 0;
  (rounds || []).forEach(r => Object.entries(r.scores || {}).forEach(([pid, holes]) => {
    if (!Array.isArray(holes)) return;
    tarjetas++;
    const s = porJugador[pid] || (porJugador[pid] = { eagles: 0, birdies: 0, pares: 0, bogeys: 0, dobles: 0, hoyos: 0, suma: Array(18).fill(0), n: Array(18).fill(0) });
    holes.forEach((g, i) => {
      if (!(g > 0) || i > 17) return;
      const d = g - COURSE.pars[i];
      if (d <= -2) s.eagles++; else if (d === -1) s.birdies++; else if (d === 0) s.pares++; else if (d === 1) s.bogeys++; else s.dobles++;
      s.hoyos++; s.suma[i] += g; s.n[i]++;
      hoyoSuma[i] += d; hoyoN[i]++;
    });
  }));
  // Mejores valores, con todos los que empatan
  const mejores = (items, valor) => {
    const v = items.map(valor).filter(n => n != null && !Number.isNaN(n));
    if (!v.length) return null;
    const max = Math.max(...v);
    return { valor: max, quienes: items.filter(it => valor(it) === max) };
  };
  const tarjetasDe = (campo) => activos.flatMap(p => Object.entries(p[campo] || {}).map(([ronda, pts]) => ({ p, ronda, pts })));
  const hcpIni = (p) => year >= 2026 ? (hcpData?.[p.id]?.inicial ?? p.handicap) : null;
  const baja = (p) => { const i = hcpIni(p); return i != null && p.currentHcp != null ? i - p.currentHcp : null; };
  const hoyos = hoyoN.map((n, i) => n ? { hoyo: i + 1, par: COURSE.pars[i], dif: hoyoSuma[i] / n } : null).filter(Boolean);
  const bajaMax = mejores(activos, baja);
  const birdiesMax = mejores(activos, p => (porJugador[p.id]?.birdies || 0) + (porJugador[p.id]?.eagles || 0));
  return {
    activos, porJugador, tarjetas, hcpIni, baja,
    podio: activos.slice(0, 3),
    gross: [...activos].sort((a, b) => b.totalGross - a.totalGross)[0] || null,
    mejorNeta: mejores(tarjetasDe("netByMonth"), t => t.pts),
    mejorGross: mejores(tarjetasDe("grossByMonth"), t => t.pts),
    birdies: birdiesMax && birdiesMax.valor > 0 ? birdiesMax : null,
    pares: mejores(activos, p => porJugador[p.id]?.pares ?? null),
    bajaHcp: bajaMax && bajaMax.valor > 0 ? bajaMax : null,
    asistencia: mejores(activos, p => p.tarjetas),
    hoyoDificil: hoyos.length ? hoyos.reduce((a, b) => b.dif > a.dif ? b : a) : null,
    hoyoFacil: hoyos.length ? hoyos.reduce((a, b) => b.dif < a.dif ? b : a) : null,
  };
}
const listaNombres = (arr, max = 3) => arr.length <= max ? arr.join(", ") : `${arr.slice(0, max).join(", ")} y ${arr.length - max} más`;
const conSigno = (n) => `${n > 0 ? "+" : ""}${n.toFixed(2)}`;

// Premios del año como lista de {titulo, quien, detalle}
function premiosResumen(d, year) {
  const n = mejoresAnio(year);
  const out = [];
  // valor + unidad: el número grande de la tarjeta; detalle: la misma frase, para la imagen de compartir
  const add = (grupo, titulo, quien, valor, unidad, corta) => out.push({ grupo, titulo, quien, valor: String(valor), unidad: corta || unidad, detalle: `${valor} ${unidad}` });
  const nombres = (arr) => listaNombres(arr.map(p => p.name));
  d.podio.forEach((p, i) => add("podio", ["Campeón neto", "2° lugar neto", "3er lugar neto"][i], p.name, p.totalNet, `puntos (mejores ${n})`, "puntos"));
  if (d.gross) add("marcas", "Mejor gross del año", d.gross.name, d.gross.totalGross, `puntos gross (mejores ${n})`, "puntos gross");
  if (d.mejorNeta) add("marcas", "Mejor tarjeta neta", listaNombres(d.mejorNeta.quienes.map(t => `${t.p.name} (${rondaCorta(t.ronda)})`)), d.mejorNeta.valor, "puntos");
  if (d.mejorGross) add("marcas", "Mejor tarjeta gross", listaNombres(d.mejorGross.quienes.map(t => `${t.p.name} (${rondaCorta(t.ronda)})`)), d.mejorGross.valor, "puntos gross");
  if (d.birdies) add("marcas", "Más birdies", nombres(d.birdies.quienes), d.birdies.valor, d.birdies.valor === 1 ? "birdie en el año" : "birdies en el año", d.birdies.valor === 1 ? "birdie" : "birdies");
  if (d.pares) add("marcas", "Más pares", nombres(d.pares.quienes), d.pares.valor, "pares en el año", "pares");
  if (d.bajaHcp) add("marcas", "Mayor baja de HCP", listaNombres(d.bajaHcp.quienes.map(p => `${p.name} (${d.hcpIni(p)} → ${p.currentHcp})`)), d.bajaHcp.valor, d.bajaHcp.valor === 1 ? "golpe menos" : "golpes menos");
  if (d.asistencia) add("marcas", "Más tarjetas jugadas", nombres(d.asistencia.quienes), d.asistencia.valor, "tarjetas");
  if (d.hoyoDificil) add("cancha", "Hoyo más difícil del grupo", `Hoyo ${d.hoyoDificil.hoyo} · par ${d.hoyoDificil.par}`, conSigno(d.hoyoDificil.dif), "golpes sobre el par en promedio", "sobre el par");
  if (d.hoyoFacil) add("cancha", "Hoyo más fácil del grupo", `Hoyo ${d.hoyoFacil.hoyo} · par ${d.hoyoFacil.par}`, conSigno(d.hoyoFacil.dif), "golpes sobre el par en promedio", "sobre el par");
  return out;
}

// Números de un jugador para su lámina
function laminaJugador(p, d, year) {
  const pos = d.activos.indexOf(p) + 1;
  const s = d.porJugador[p.id] || { eagles: 0, birdies: 0, pares: 0, bogeys: 0, dobles: 0, hoyos: 0, suma: [], n: [] };
  const mejor = Object.entries(p.netByMonth || {}).sort((a, b) => b[1] - a[1])[0] || null;
  const hoyos = (s.n || []).map((n, i) => n ? { hoyo: i + 1, par: COURSE.pars[i], dif: s.suma[i] / n - COURSE.pars[i] } : null).filter(Boolean);
  return {
    pos, s, mejor,
    hcpIni: d.hcpIni(p), hcpFin: p.currentHcp,
    mejorHoyo: hoyos.length ? hoyos.reduce((a, b) => b.dif < a.dif ? b : a) : null,
    peorHoyo: hoyos.length ? hoyos.reduce((a, b) => b.dif > a.dif ? b : a) : null,
  };
}

function lienzo(W, H, titulo, sub) {
  const c = document.createElement("canvas");
  c.width = W; c.height = H;
  const x = c.getContext("2d");
  x.fillStyle = "#eef0f2"; x.fillRect(0, 0, W, H);
  x.fillStyle = "#1a472a"; x.fillRect(0, 0, W, 210);
  x.fillStyle = "#dfe9e2"; x.font = `600 30px ${FUENTE}`; x.fillText(sub, 56, 78);
  x.fillStyle = "#fff"; x.font = `800 60px ${FUENTE}`;
  let t = titulo; while (x.measureText(t).width > W - 112 && t.length > 8) t = t.slice(0, -2);
  x.fillText(t === titulo ? t : t + "…", 56, 152);
  return { c, x };
}
// Texto que se parte en líneas dentro de un ancho; devuelve la y siguiente
function parrafo(x, texto, px, y, ancho, alto) {
  const palabras = String(texto).split(" ");
  let linea = "";
  palabras.forEach(w => {
    const prueba = linea ? linea + " " + w : w;
    if (x.measureText(prueba).width > ancho && linea) { x.fillText(linea, px, y); y += alto; linea = w; } else linea = prueba;
  });
  if (linea) { x.fillText(linea, px, y); y += alto; }
  return y;
}

async function compartirPremios(premios, year) {
  const W = 1080;
  // Se dibuja una vez en un lienzo de prueba para saber el alto y luego en el definitivo
  const dibujar = (x) => {
    let y = 270;
    premios.forEach((pr, i) => {
      x.fillStyle = "#374151"; x.font = `700 26px ${FUENTE}`; x.fillText(pr.titulo.toUpperCase(), 56, y + 30);
      x.fillStyle = "#16202b"; x.font = `800 38px ${FUENTE}`;
      y = parrafo(x, pr.quien, 56, y + 78, W - 112, 46);
      x.fillStyle = "#1a472a"; x.font = `500 30px ${FUENTE}`; x.fillText(pr.detalle, 56, y - 6);
      y += 30;
      if (i < premios.length - 1) { x.fillStyle = "#d1d5db"; x.fillRect(56, y, W - 112, 2); }
      y += 14;
    });
    return y;
  };
  const H = dibujar(document.createElement("canvas").getContext("2d")) + 90;
  const { c, x } = lienzo(W, H, `Temporada ${year}`, "Copa Grosspi · Premios y números del año");
  dibujar(x);
  x.fillStyle = "#374151"; x.font = `400 22px ${FUENTE}`; x.fillText("Las Lomas de La Dehesa", 56, H - 40);
  await compartirLienzo(c, `Resumen_${year}.png`, `Resumen ${year}`);
}

async function compartirLamina(p, d, year) {
  const L = laminaJugador(p, d, year);
  const W = 1080, H = 1350, n = mejoresAnio(year);
  const { c, x } = lienzo(W, H, p.name, `Copa Grosspi · Temporada ${year}`);
  x.fillStyle = "#1a472a"; x.font = `800 150px ${FUENTE}`; x.fillText(`${L.pos}°`, 56, 400);
  const wPos = x.measureText(`${L.pos}°`).width;
  x.fillStyle = "#16202b"; x.font = `700 44px ${FUENTE}`; x.fillText(`de ${d.activos.length} jugadores`, 86 + wPos, 340);
  x.fillStyle = "#1a472a"; x.font = `800 52px ${FUENTE}`; x.fillText(`${p.totalNet} puntos`, 86 + wPos, 400);
  x.fillStyle = "#374151"; x.font = `400 28px ${FUENTE}`; x.fillText(p.tarjetas >= n ? `suma de sus mejores ${n} tarjetas` : "suma de todas sus tarjetas", 56, 452);
  const cajas = [
    ["Tarjetas jugadas", String(p.tarjetas)],
    ["Promedio neto", p.avgNet ? p.avgNet.toFixed(1) : "—"],
    ["HCP", L.hcpIni != null && L.hcpFin != null ? `${L.hcpIni} → ${L.hcpFin}` : String(L.hcpFin ?? p.handicap ?? "—")],
    ["Mejor tarjeta", L.mejor ? `${L.mejor[1]} pts` : "—", L.mejor ? rondaCorta(L.mejor[0]) : ""],
  ];
  cajas.forEach(([lbl, val, nota], i) => {
    const bx = 56 + (i % 2) * 496, by = 500 + Math.floor(i / 2) * 210;
    x.fillStyle = "#ffffff"; x.fillRect(bx, by, 472, 186);
    x.fillStyle = "#374151"; x.font = `700 26px ${FUENTE}`; x.fillText(lbl.toUpperCase(), bx + 28, by + 52);
    x.fillStyle = "#1a472a"; x.font = `800 70px ${FUENTE}`; x.fillText(val, bx + 28, by + 136);
    if (nota) { const wv = x.measureText(val).width; x.fillStyle = "#374151"; x.font = `500 30px ${FUENTE}`; x.fillText(`en ${nota}`, bx + 44 + wv, by + 136); }
  });
  const res = [["Birdies o mejor", L.s.birdies + L.s.eagles, "#1f6f43"], ["Pares", L.s.pares, "#1f2937"], ["Bogeys", L.s.bogeys, "#2f5f9e"], ["Dobles o más", L.s.dobles, "#9b2c2c"]];
  x.fillStyle = "#16202b"; x.font = `700 32px ${FUENTE}`; x.fillText("Sus hoyos del año", 56, 980);
  res.forEach(([lbl, val, col], i) => {
    const bx = 56 + i * 248;
    x.fillStyle = col; x.font = `800 64px ${FUENTE}`; x.fillText(String(val), bx, 1062);
    x.fillStyle = "#374151"; x.font = `500 24px ${FUENTE}`; x.fillText(lbl, bx, 1100);
  });
  x.fillStyle = "#16202b"; x.font = `500 30px ${FUENTE}`;
  if (L.mejorHoyo) x.fillText(`Su mejor hoyo: el ${L.mejorHoyo.hoyo} (par ${L.mejorHoyo.par}), ${conSigno(L.mejorHoyo.dif)} sobre el par`, 56, 1180);
  if (L.peorHoyo) x.fillText(`El que más le cuesta: el ${L.peorHoyo.hoyo} (par ${L.peorHoyo.par}), ${conSigno(L.peorHoyo.dif)} sobre el par`, 56, 1228);
  x.fillStyle = "#374151"; x.font = `400 22px ${FUENTE}`; x.fillText("Las Lomas de La Dehesa", 56, H - 40);
  await compartirLienzo(c, `${p.name.replace(/[^A-Za-zÁÉÍÓÚÜÑáéíóúüñ0-9]+/g, "_")}_${year}.png`, `${p.name} · ${year}`);
}

function ResumenTemporada({ rankings, rounds, players, year, hcpData }) {
  const d = useMemo(() => datosResumen(rankings, rounds, players, year, hcpData), [rankings, rounds, players, year, hcpData]);
  const premios = useMemo(() => premiosResumen(d, year), [d, year]);
  const [sel, setSel] = useState(() => lsGet(YO_KEY, null));
  const p = d.activos.find(q => q.id === sel) || null;
  const L = p ? laminaJugador(p, d, year) : null;
  const fin = temporadaDe(year)?.fin || (year === 2026 ? "2026-12-07" : `${year}-12-31`);
  const enCurso = hoyISO() <= fin;
  if (!d.activos.length) return (
    <div style={S.view}>
      <div style={S.hdr}><h1 style={S.title}>Resumen {year}</h1></div>
      <div style={{ ...S.card, ...S.empty }}>Aún no hay tarjetas en {year}.</div>
    </div>
  );
  const dato = { fontSize: 15.5, color: "#374151" };
  const etiqueta = { fontSize: 13, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.03em" };
  return (
    <div style={S.view}>
      <div style={{ ...S.hdr, display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 12, flexWrap: "wrap" }}>
        <div>
          <h1 style={S.title}>Resumen {year}</h1>
          <p style={S.sub}>{enCurso ? "Temporada en curso: así va hasta hoy. " : ""}{d.activos.length} jugadores · {(rounds || []).length} rondas · {d.tarjetas} tarjetas</p>
        </div>
        <button style={{ ...S.btn, ...S.btnS, display: "inline-flex", alignItems: "center", gap: 6, padding: "10px 14px" }}
          onClick={() => compartirPremios(premios, year).catch(() => {})}><Icono n="compartir" size={20} /> Compartir</button>
      </div>

      {/* Podio: el campeón en verde oscuro; 2° y 3° en blanco */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(230px,1fr))", gap: 12, marginBottom: 20 }}>
        {d.podio.map((p, i) => (
          <div key={p.id} style={{ display: "flex", alignItems: "center", gap: 14, borderRadius: 14, padding: i === 0 ? "18px 18px" : "14px 18px",
            backgroundColor: i === 0 ? "#1a472a" : "#fff", color: i === 0 ? "#fff" : "#16202b", border: `1px solid ${i === 0 ? "#1a472a" : "#c9cfd5"}` }}>
            <Medalla i={i} />
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ ...etiqueta, color: i === 0 ? "#dfe9e2" : "#374151" }}>{["Campeón neto", "2° lugar", "3er lugar"][i]}</div>
              <div style={{ fontSize: i === 0 ? 22 : 19, fontWeight: 800, lineHeight: 1.2 }}>{p.name}</div>
            </div>
            <div style={{ textAlign: "right", flexShrink: 0 }}>
              <div style={{ fontSize: i === 0 ? 36 : 30, fontWeight: 800, lineHeight: 1, color: i === 0 ? "#fff" : "#1a472a" }}>{p.totalNet}</div>
              <div style={{ fontSize: 14.5, color: i === 0 ? "#dfe9e2" : "#374151", marginTop: 3 }}>puntos</div>
            </div>
          </div>
        ))}
      </div>

      {[["marcas", "Marcas del año"], ["cancha", "La cancha"]].map(([g, titulo]) => {
        const items = premios.filter(pr => pr.grupo === g);
        if (!items.length) return null;
        return (
          <div key={g} style={{ marginBottom: 20 }}>
            <h2 style={{ ...S.cardTitle, margin: "0 2px 10px" }}>{titulo}</h2>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(280px,1fr))", gap: 12 }}>
              {items.map(pr => (
                <div key={pr.titulo} style={{ ...S.card, marginBottom: 0, padding: "14px 16px", display: "flex", alignItems: "center", gap: 12 }}>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ ...etiqueta, color: "#374151", marginBottom: 2 }}>{pr.titulo}</div>
                    <div style={{ fontSize: 18, fontWeight: 800, color: "#16202b", lineHeight: 1.25 }}>{pr.quien}</div>
                  </div>
                  <div style={{ textAlign: "right", flexShrink: 0, maxWidth: 104 }}>
                    <div style={{ fontSize: 30, fontWeight: 800, color: "#1f2933", lineHeight: 1 }}>{pr.valor}</div>
                    <div style={{ fontSize: 14.5, color: "#374151", lineHeight: 1.2, marginTop: 3 }}>{pr.unidad}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        );
      })}

      <div style={S.card}>
        <Banda>Lámina por jugador</Banda>
        <div style={{ fontSize: 14.5, color: "#374151", marginBottom: 10 }}>Elige un jugador para ver su año y compartirlo como imagen.</div>
        <select style={{ ...S.input, maxWidth: 460 }} value={p ? p.id : ""} onChange={e => setSel(e.target.value || null)} aria-label="Jugador">
          <option value="">Elegir jugador…</option>
          {[...d.activos].sort((a, b) => a.name.localeCompare(b.name, "es")).map(q => <option key={q.id} value={q.id}>{q.name}</option>)}
        </select>
        {p && L && (
          <div style={{ marginTop: 14, maxWidth: 560 }}>
            <div style={{ fontSize: 20, fontWeight: 800, color: "#111827" }}>{p.name}</div>
            <div style={{ display: "flex", alignItems: "baseline", gap: 10, flexWrap: "wrap" }}>
              <div style={{ fontSize: 40, fontWeight: 800, color: "#8a6508", lineHeight: 1.1 }}>{L.pos}°</div>
              <div style={{ fontSize: 16.5, color: "#374151" }}>de {d.activos.length} · <b style={{ color: "#1f2933" }}>{p.totalNet} puntos</b></div>
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8, marginTop: 10 }}>
              {[["Tarjetas", p.tarjetas, ""], ["Promedio neto", p.avgNet ? p.avgNet.toFixed(1) : "—", ""],
                ["HCP", L.hcpIni != null && L.hcpFin != null ? `${L.hcpIni} → ${L.hcpFin}` : (L.hcpFin ?? p.handicap ?? "—"), L.hcpIni != null ? "inicial → actual" : ""],
                ["Mejor tarjeta", L.mejor ? `${L.mejor[1]} pts` : "—", L.mejor ? rondaCorta(L.mejor[0]) : ""]].map(([lbl, val, nota]) => (
                <div key={lbl} style={{ backgroundColor: "#f7f3e9", borderRadius: 10, padding: "10px 12px" }}>
                  <div style={{ fontSize: 13, fontWeight: 700, color: "#374151", textTransform: "uppercase", letterSpacing: "0.03em" }}>{lbl}</div>
                  <div style={{ fontSize: 24, fontWeight: 800, color: "#1f2933" }}>{val}</div>
                  {nota ? <div style={{ fontSize: 14.5, color: "#374151" }}>{nota}</div> : null}
                </div>
              ))}
            </div>
            <div style={{ ...dato, marginTop: 12 }}>
              <b>{L.s.birdies + L.s.eagles}</b> birdies o mejor · <b>{L.s.pares}</b> pares · <b>{L.s.bogeys}</b> bogeys · <b>{L.s.dobles}</b> dobles o más
            </div>
            {L.mejorHoyo && <div style={{ ...dato, marginTop: 4 }}>Su mejor hoyo: el <b>{L.mejorHoyo.hoyo}</b> (par {L.mejorHoyo.par}), {conSigno(L.mejorHoyo.dif)} sobre el par.</div>}
            {L.peorHoyo && <div style={{ ...dato, marginTop: 2 }}>El que más le cuesta: el <b>{L.peorHoyo.hoyo}</b> (par {L.peorHoyo.par}), {conSigno(L.peorHoyo.dif)} sobre el par.</div>}
            <button style={{ ...S.btn, ...S.btnP, width: "100%", marginTop: 14, fontSize: 17, display: "inline-flex", alignItems: "center", justifyContent: "center", gap: 8 }}
              onClick={() => compartirLamina(p, d, year).catch(() => {})}><Icono n="compartir" size={22} /> Compartir la lámina de {p.name.split(" ")[0]}</button>
          </div>
        )}
      </div>
    </div>
  );
}

// ======== DISEÑO MÓVIL 2027 ========
// Mientras se carga una tarjeta se esconde la barra inferior (el teclado usa ese espacio)
function useModoCarga() {
  useEffect(() => {
    if (typeof document === "undefined") return;
    document.body.classList.add("cargando");
    return () => document.body.classList.remove("cargando");
  }, []);
}

const YO_KEY = "grosspi:yo";

// Ranking en filas compactas (celular): sin deslizar; el detalle por ronda se abre al tocar
function RankingCompacto({ rankings, nav, year, limite, modo = "net", hcpData, movimiento }) {
  const [abierto, setAbierto] = useState(null);
  const n = mejoresAnio(year);
  const lista = modo === "gross"
    ? [...rankings].sort((a, b) => b.totalGross - a.totalGross)
    : rankings;
  const visibles = (limite ? lista.slice(0, limite) : lista).filter(p => p.tarjetas > 0 || !limite);
  return (
    <div>
      {visibles.map((p, i) => {
        const pts = modo === "gross" ? p.totalGross : p.totalNet;
        const porRonda = modo === "gross" ? p.grossByMonth : p.netByMonth;
        const cuentan = modo === "gross" ? p.best7GrossLabels : p.best7NetLabels;
        const open = abierto === p.id;
        const alternar = () => setAbierto(open ? null : p.id);
        // Flecha de movimiento y empates: sólo en el ranking neto, que es el oficial
        const mov = modo === "net" && movimiento ? movimiento.m[p.id] : null;
        const empata = (q) => modo === "net" && q && q.tarjetas > 0 && p.tarjetas > 0 && q.totalNet === p.totalNet;
        const arriba = empata(lista[i - 1]) ? lista[i - 1] : null;
        const abajo = empata(lista[i + 1]) ? lista[i + 1] : null;
        return (
          <div key={p.id} style={{ borderBottom: "1px solid #c9cfd5" }}>
            <div role="button" tabIndex={0} aria-expanded={open} onClick={alternar}
              onKeyDown={e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); alternar(); } }}
              style={{ display: "flex", alignItems: "center", gap: 10, padding: "10px 2px", minHeight: 64, cursor: "pointer" }}>
              <div style={{ width: 32, textAlign: "center" }}>
                <div style={{ fontWeight: 800, color: "#1f2937", fontSize: i < 3 ? 22 : 17 }}>{i < 3 ? <Medalla i={i} /> : i + 1}</div>
                {mov ? (
                  <div className="denso" aria-label={mov > 0 ? `Subió ${mov} ${mov === 1 ? "puesto" : "puestos"}` : `Bajó ${-mov} ${mov === -1 ? "puesto" : "puestos"}`}
                    style={{ fontSize: 12.5, fontWeight: 800, lineHeight: 1.1, marginTop: 2, whiteSpace: "nowrap", color: mov > 0 ? "#1f6f43" : "#9b2c2c" }}>
                    {mov > 0 ? "▲" : "▼"}{Math.abs(mov)}
                  </div>
                ) : null}
              </div>
              <Iniciales name={p.name} id={p.id} className="ini-fila" />
              <div style={{ flex: 1, minWidth: 0 }}>
                <NombreJugador name={p.name} />
                <div style={{ fontSize: 14.5, color: "#374151", whiteSpace: "nowrap" }}>HCP {p.currentHcp ?? hcpData?.[p.id]?.inicial ?? p.handicap ?? "—"} · {p.tarjetas} <span className="t-larga">{p.tarjetas === 1 ? "tarjeta" : "tarjetas"}</span><span className="t-corta">tarj.</span>{arriba || abajo ? <span className="emp-linea"> · empate</span> : ""}</div>
              </div>
              <div style={{ textAlign: "right" }}>
                <div style={{ fontWeight: 800, color: "#1f2933", fontSize: 21, lineHeight: 1.1 }}>{pts}</div>
                {(arriba || abajo) && <div className="emp-pts" style={{ fontSize: 14.5, color: "#374151" }}>empate</div>}
              </div>
              <span style={{ color: "#374151", display: "flex", transform: open ? "rotate(180deg)" : "none", transition: "transform 0.15s" }}><Icono n="abajo" size={22} sw={2.2} /></span>
            </div>
            {open && (
              <div style={{ backgroundColor: "#f1f3f5", borderRadius: 10, padding: 10, margin: "0 0 10px" }}>
                <div style={{ fontSize: 14.5, color: "#374151", marginBottom: 8 }}>
                  Ronda y puntos{p.tarjetas > n ? ` · en verde las ${n} que cuentan` : ""}
                </div>
                <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                  {Object.entries(porRonda || {}).sort((a, b) => ordenRonda(a[0]) - ordenRonda(b[0])).map(([rn, v]) => {
                    const cuenta = cuentan ? cuentan.has(rn) : true;
                    return (
                      <span key={rn} style={{ display: "inline-flex", alignItems: "stretch", fontSize: 15.5, borderRadius: 8, overflow: "hidden",
                        backgroundColor: cuenta ? "#1a472a" : "#fff", color: cuenta ? "#fff" : "#374151", border: `1px solid ${cuenta ? "#1a472a" : "#6b7280"}` }}>
                        <span style={{ padding: "5px 7px", fontWeight: 600, backgroundColor: cuenta ? "#374151" : "#d9dee3" }}>{rondaCorta(rn)}</span>
                        <span style={{ padding: "5px 8px", minWidth: 32, textAlign: "center", fontWeight: 800, borderLeft: `1px solid ${cuenta ? "rgba(255,255,255,0.6)" : "#6b7280"}` }}>{v}</span>
                      </span>
                    );
                  })}
                  {!Object.keys(porRonda || {}).length && <span style={{ fontSize: 15.5, color: "#374151" }}>Sin tarjetas este año.</span>}
                </div>
                {(arriba || abajo) && (
                  <div style={{ fontSize: 15.5, color: "#1f2937", marginTop: 10, lineHeight: 1.4 }}>
                    {arriba && <div><b>Empate en {p.totalNet} puntos con {arriba.name}</b>, que queda arriba por {explicarDesempate(arriba, p)}.</div>}
                    {abajo && <div><b>Empate en {p.totalNet} puntos con {abajo.name}</b>: queda arriba por {explicarDesempate(p, abajo)}.</div>}
                  </div>
                )}
                <button style={{ ...S.btn, ...S.btnS, width: "100%", marginTop: 10, fontSize: 16 }} onClick={() => nav("player-detail", { pid: p.id })}>
                  Ver ficha de {p.name}
                </button>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

// Clasificación de una sola fecha, con los puntos que ya trae el ranking (no recalcula nada)
function RankingFecha({ rankings, rn, modo, year, nav, rounds }) {
  const campo = modo === "gross" ? "grossByMonth" : "netByMonth";
  const cuentanK = modo === "gross" ? "best7GrossLabels" : "best7NetLabels";
  const filas = rankings.filter(p => p[campo] && p[campo][rn] != null)
    .map(p => ({ p, pts: p[campo][rn], cuenta: p[cuentanK] ? p[cuentanK].has(rn) : true }))
    .sort((a, b) => b.pts - a.pts);
  const ronda = (rounds || []).find(r => (r.name || "Ronda") === rn);
  const hayDescartes = filas.some(f => !f.cuenta);
  return (
    <div>
      <div style={{ fontSize: 15.5, color: "#374151", marginBottom: 8 }}>
        <b style={{ color: "#16202b" }}>{rn}</b> · {filas.length} {filas.length === 1 ? "jugador" : "jugadores"}
        {hayDescartes ? ` · “no cuenta” = hoy queda fuera de sus mejores ${mejoresAnio(year)}` : ""}
      </div>
      <div style={{ ...S.card, padding: "4px 12px" }}>
        {filas.map((f, i) => {
          const pos = filas.findIndex(x => x.pts === f.pts) + 1;
          return (
            <div key={f.p.id} style={{ display: "flex", alignItems: "center", gap: 10, padding: "9px 2px", minHeight: 58, borderBottom: i < filas.length - 1 ? "1px solid #c9cfd5" : "none" }}>
              <div style={{ width: 32, textAlign: "center", fontWeight: 800, color: "#1f2937", fontSize: 17 }}>{pos <= 3 ? <Medalla i={pos - 1} /> : pos}</div>
              <Iniciales name={f.p.name} id={f.p.id} className="ini-fila" />
              <div style={{ flex: 1, minWidth: 0 }}>
                <NombreJugador name={f.p.name} />
                {!f.cuenta && <div style={{ fontSize: 14.5, color: "#374151" }}>no cuenta</div>}
              </div>
              <div style={{ fontWeight: 800, color: f.cuenta ? "#1a472a" : "#374151", fontSize: 21 }}>{f.pts}</div>
            </div>
          );
        })}
        {!filas.length && <div style={{ padding: "14px 2px", fontSize: 15.5, color: "#374151" }}>Sin tarjetas en esta fecha.</div>}
      </div>
      {ronda && (
        <button style={{ ...S.btn, ...S.btnS, width: "100%", fontSize: 16 }} onClick={() => nav("round-detail", { rid: ronda.id })}>
          Ver las tarjetas de {rn}
        </button>
      )}
    </div>
  );
}

function RankingView({ rankings, nav, year, hcpData, movimiento, rounds }) {
  const [modo, setModo] = useState("net");
  const [fecha, setFecha] = useState(null); // null = ranking general
  useEffect(() => { setFecha(null); }, [year]);
  const chipOn = { backgroundColor: "#1a472a", color: "#fff", borderColor: "#1a472a" };
  const hayTarjetas = rankings.some(p => p.tarjetas > 0);
  const fechas = ordenarRondas([...new Set(rankings.flatMap(p => Object.keys(p.netByMonth || {})))]);
  const sel = fecha && fechas.includes(fecha) ? fecha : null;
  return (
    <div style={S.view}>
      <Encabezado titulo={esVerano(year) ? "Ranking del Abierto" : `Ranking ${year}`} sub={sel ? "Resultado de una sola fecha. Para volver, elige “Ranking general del año”." : `Suma de las mejores ${mejoresAnio(year)} tarjetas. Toca un jugador para ver sus rondas.`} />
      <div style={{ display: "flex", gap: 8, marginBottom: 10, alignItems: "center", flexWrap: "wrap" }}>
        {[["net", "Neto"], ["gross", "Gross"]].map(([k, l]) => (
          <button key={k} style={{ ...S.chip, ...(modo === k ? chipOn : {}) }} onClick={() => setModo(k)}>{l}</button>
        ))}
        {hayTarjetas && !sel && (
          <button style={{ ...S.btn, ...S.btnS, marginLeft: "auto", display: "inline-flex", alignItems: "center", gap: 6, padding: "10px 14px" }}
            onClick={() => compartirRanking(rankings, year, modo).catch(() => {})}>
            <Icono n="compartir" size={20} /> Compartir
          </button>
        )}
      </div>
      {fechas.length > 0 && (
        <label style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 12 }}>
          <span style={{ fontSize: 15.5, fontWeight: 700, color: "#1f2937", flexShrink: 0 }}>Ver</span>
          <select aria-label="Ranking general o una fecha" value={sel || ""} onChange={e => setFecha(e.target.value || null)}
            style={{ ...S.input, flex: "1 1 auto", minWidth: 0, maxWidth: 340, fontWeight: 600, backgroundColor: "#fff", color: "#1f2937" }}>
            <option value="">Ranking general del año</option>
            {fechas.map(rn => <option key={rn} value={rn}>Solo {rn}</option>)}
          </select>
        </label>
      )}
      {sel ? <RankingFecha rankings={rankings} rn={sel} modo={modo} year={year} nav={nav} rounds={rounds} /> : <>
        {modo === "net" && movimiento && Object.values(movimiento.m).some(Boolean) && (
          <div style={{ fontSize: 14.5, color: "#374151", marginBottom: 8 }}>
            <b style={{ color: "#1f6f43" }}>▲</b> <b style={{ color: "#9b2c2c" }}>▼</b> Puestos que subió o bajó cada uno con la última ronda cargada ({movimiento.desde}).
          </div>
        )}
        <div style={{ ...S.card, padding: "4px 12px" }}>
          <RankingCompacto rankings={rankings} nav={nav} year={year} modo={modo} hcpData={hcpData} movimiento={movimiento} />
        </div>
      </>}
    </div>
  );
}

// Mi temporada: la pantalla del jugador. Se elige el nombre una vez y queda en el teléfono.
function MiTemporada({ rankings, year, players, nav, isAdmin, hcpData, pendingIndex, rounds }) {
  const yo = lsGet(YO_KEY, null);

  // Sólo el administrador puede llegar aquí sin nombre: a los jugadores se les pide al entrar
  if (!yo || !players.some(p => p.id === yo)) {
    return (
      <div style={{ ...S.card, display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
        <div style={{ flex: "1 1 180px", fontSize: 15.5 }}><b>¿También juegas?</b> Elige tu nombre para ver tu temporada.</div>
        <button style={{ ...S.btn, ...S.btnS }} onClick={() => nav("quien")}>Elegir mi nombre</button>
      </div>
    );
  }

  const idx = rankings.findIndex(p => p.id === yo);
  const me = rankings[idx];
  const nombre = players.find(p => p.id === yo)?.name || "";
  if (!me) return null;
  const n = mejoresAnio(year);
  const jugados = me.tarjetas;
  const conTarjetas = rankings.filter(p => p.tarjetas > 0).length;
  const tercero = rankings[2];
  const dif = idx > 2 && tercero ? tercero.totalNet - me.totalNet : null;
  const entradas = Object.entries(me.netByMonth || {}).sort((a, b) => ordenRonda(a[0]) - ordenRonda(b[0]));
  const maxV = Math.max(36, ...entradas.map(([, v]) => v));
  const descartadas = entradas.filter(([rn]) => me.best7NetLabels && !me.best7NetLabels.has(rn));
  const quedan = Math.max(0, rondasAnio(year).length - jugados);
  const finTemp = temporadaDe(year)?.fin || (year === 2026 ? "2026-12-07" : `${year}-12-31`);
  const cerrada = new Date().toISOString().slice(0, 10) > finTemp;
  const conBarras = entradas.length > 6;
  const minimo = jugados >= n ? Math.min(...me.best7Net) : null;
  const frase = cerrada || !jugados ? null
    : minimo != null ? <>Para sumar necesitas <b>{minimo + 1} o más</b></>
    : <>{n - jugados === 1 ? "Falta" : "Faltan"} <b>{n - jugados}</b> para completar las {n}</>;
  const datos = [
    ["HCP", me.currentHcp ?? hcpData?.[yo]?.inicial ?? me.handicap ?? "—", ""],
    ["Tarjetas", jugados, ""],
    cerrada ? ["Promedio", me.avgNet ? me.avgNet.toFixed(1) : "—", ""] : ["Faltan", quedan, quedan === 1 ? "fecha" : "fechas"],
  ];
  return (
    <div style={{ ...S.card, paddingTop: 0, paddingBottom: 12, overflow: "hidden" }}>
      <Banda py={0} mb={10}
        sub={<b style={{ fontWeight: 600 }}>{esVerano(year) ? "Mi Abierto de Verano" : `Temporada ${year}`}{cerrada ? (esVerano(year) ? " · terminado" : " · cerrada") : ""}</b>} accion={<button style={{ ...S.link, fontSize: 13, padding: "4px 0 4px 8px", minHeight: 40, whiteSpace: "nowrap" }} onClick={() => nav("quien")}>Cambiar</button>}>{nombre}</Banda>
      <div style={{ display: "flex", marginBottom: 6 }}><EstadoMiTarjeta yo={yo} pendingIndex={pendingIndex} rounds={rounds} puntos={me.netByMonth} /></div>
      <div style={{ display: "flex", flexWrap: "wrap", alignItems: "flex-end", gap: "10px 32px" }}>
        {/* Puesto y datos, en líneas */}
        <div style={{ flex: "1 1 300px", minWidth: 0 }}>
          <div style={{ display: "flex", alignItems: "baseline", gap: 10, flexWrap: "wrap" }}>
            <div style={{ fontSize: 32, fontWeight: 800, color: "#8a6508", lineHeight: 1.1 }}>{jugados ? `${idx + 1}°` : "—"}</div>
            <div style={{ fontSize: 13, color: "#374151", flex: "1 1 180px", minWidth: 0 }}>
              {jugados ? <>de {conTarjetas} · <b style={{ color: "#1f2933" }}>{me.totalNet} pts</b></> : "Aún sin tarjetas este año"}
              {dif != null && dif >= 0 && <> · {dif === 0 ? "igual que el 3°" : `a ${dif} ${dif === 1 ? "pt" : "pts"} del 3°`}</>}
            </div>
          </div>
          <div className="denso mt-datos" style={{ display: "flex", flexWrap: "wrap", gap: 6, marginTop: 10 }}>
            {datos.map(([l, v, nota]) => (
              <span key={l} style={{ display: "inline-flex", alignItems: "baseline", gap: 7, whiteSpace: "nowrap", backgroundColor: "#f8f5ee", border: "1px solid #e6dfcf", borderRadius: 8, padding: "4px 10px" }}>
                <span style={{ fontSize: 12.5, fontWeight: 700, color: "#374151", textTransform: "uppercase", letterSpacing: "0.04em" }}>{l}</span>
                <span><b style={{ fontSize: 18, color: "#1f2933" }}>{v}</b>{nota ? <span style={{ fontSize: 14, color: "#374151" }}> {nota}</span> : null}</span>
              </span>
            ))}
          </div>
        </div>
        {/* Puntos por ronda: barras bajas si son muchas */}
        {conBarras && (
          <div style={{ flex: "1 1 300px", minWidth: 0, maxWidth: 560 }}>
            <div style={{ display: "flex", gap: 4, alignItems: "flex-end", height: 32 }}>
              {entradas.map(([rn, v]) => {
                const cuenta = !me.best7NetLabels || me.best7NetLabels.has(rn);
                return <div key={rn} title={`${rn}: ${v} pts`} style={{ flex: "1 1 0", height: `${Math.max(8, (v / maxV) * 100)}%`, borderRadius: "3px 3px 0 0", backgroundColor: cuenta ? "#1a472a" : "#d9d3c4" }} />;
              })}
            </div>
            <div className="denso" style={{ display: "flex", gap: 4, fontSize: 12, color: "#374151", marginTop: 2, lineHeight: 1.25 }}>
              {entradas.map(([rn, v]) => <span key={rn} style={{ flex: "1 1 0", textAlign: "center", overflow: "hidden", whiteSpace: "nowrap" }}>{rondaCorta(rn)}<br /><b>{v}</b></span>)}
            </div>
          </div>
        )}
      </div>
      {((!conBarras && entradas.length > 0) || frase) && (
        <div className="mt-linea" style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "5px 7px", marginTop: 10 }}>
          {!conBarras && entradas.map(([rn, v]) => {
            const cuenta = !me.best7NetLabels || me.best7NetLabels.has(rn);
            return <span key={rn} title={`${rn}: ${v} pts${cuenta ? "" : " (no cuenta)"}`} style={{ fontSize: 14.5, lineHeight: 1.3, padding: "2px 8px", borderRadius: 7, whiteSpace: "nowrap", backgroundColor: cuenta ? "#e7ebee" : "#f3f1ec", color: cuenta ? "#1a472a" : "#374151" }}>{rondaCorta(rn)} <b>{v}</b></span>;
          })}
          {frase && <span style={{ fontSize: 15, color: "#374151", lineHeight: 1.3 }}>{frase}</span>}
        </div>
      )}
      {!cerrada && (
        <button style={{ ...S.btn, ...S.btnP, width: "100%", maxWidth: 420, marginTop: 10, padding: "12px", fontSize: 17 }} onClick={() => nav("manual")}>
          {isAdmin ? "＋ Cargar tarjeta" : "＋ Enviar mi tarjeta"}
        </button>
      )}
    </div>
  );
}

// Palmarés: campeón de la Copa Grosspi y de la Copa del Picado por año terminado
function Palmares({ filas }) {
  if (!filas.length) return null;
  return (
    <div style={S.card}>
      <Banda>Palmarés</Banda>
      <div style={S.tblWrap}><table style={S.tbl}><thead><tr>
        <th style={{ ...S.th, textAlign: "left" }}>Año</th><th style={{ ...S.th, textAlign: "left", whiteSpace: "normal" }}>Copa Grosspi</th><th style={{ ...S.th, textAlign: "left", whiteSpace: "normal" }}>Copa del Picado</th>
      </tr></thead><tbody>
        {filas.map(f => (
          <tr key={f.y} style={S.tr}>
            <td style={{ ...S.td, textAlign: "left", fontWeight: 700 }}>{f.y}</td>
            <td style={{ ...S.td, textAlign: "left", whiteSpace: "normal" }}>{f.grosspi ? <><b>{f.grosspi.name}</b> <span style={{ color: "#374151", fontSize: 11 }}>{f.grosspi.pts} pts</span></> : "—"}</td>
            <td style={{ ...S.td, textAlign: "left", whiteSpace: "normal" }}>{f.picado ? <><b>{f.picado.name}</b> <span style={{ color: "#374151", fontSize: 11 }}>{f.picado.pts} pts</span></> : "—"}</td>
          </tr>
        ))}
      </tbody></table></div>
    </div>
  );
}

// Compartir la fecha: arma una imagen con la clasificación para mandarla al chat del grupo
async function compartirRonda(round, board) {
  const filas = board.slice(0, 24);
  const W = 1080, rowH = 64, top = 230, H = top + filas.length * rowH + 110;
  const c = document.createElement("canvas");
  c.width = W; c.height = H;
  const x = c.getContext("2d");
  x.fillStyle = "#eef0f2"; x.fillRect(0, 0, W, H);
  x.fillStyle = "#1a472a"; x.fillRect(0, 0, W, 170);
  x.fillStyle = "#fff"; x.font = "800 52px system-ui, sans-serif"; x.fillText(round.name || "Ronda", 56, 86);
  x.font = "400 30px system-ui, sans-serif"; x.fillStyle = "#dfe9e2";
  const fecha = round.date ? new Date(round.date + "T12:00:00").toLocaleDateString("es-CL", { day: "numeric", month: "long", year: "numeric" }) : "";
  x.fillText(`Copa Grosspi · ${fecha}`, 56, 136);
  x.fillStyle = "#374151"; x.font = "600 24px system-ui, sans-serif";
  x.fillText("#", 56, top - 24); x.fillText("JUGADOR", 130, top - 24);
  x.textAlign = "right"; x.fillText("HCP", 720, top - 24); x.fillText("GOLPES", 860, top - 24); x.fillText("NETO", 1020, top - 24); x.textAlign = "left";
  filas.forEach((e, i) => {
    const y = top + i * rowH;
    x.fillStyle = i % 2 ? "#eef0f2" : "#ffffff"; x.fillRect(32, y, W - 64, rowH);
    x.fillStyle = "#16202b"; x.font = "700 30px system-ui, sans-serif";
    x.fillText(String(i + 1), 56, y + 42);
    x.font = (i < 3 ? "700 " : "500 ") + "30px system-ui, sans-serif";
    x.fillText(e.player?.name || "", 130, y + 42);
    x.textAlign = "right"; x.font = "500 28px system-ui, sans-serif"; x.fillStyle = "#374151";
    x.fillText(String(e.hcp ?? ""), 720, y + 42); x.fillText(String(e.totalStrokes ?? ""), 860, y + 42);
    x.fillStyle = "#1a472a"; x.font = "800 32px system-ui, sans-serif"; x.fillText(String(e.netPts), 1020, y + 42);
    x.textAlign = "left";
  });
  x.fillStyle = "#374151"; x.font = "400 22px system-ui, sans-serif";
  x.fillText("Stableford neto · Las Lomas de La Dehesa", 56, H - 44);
  const blob = await new Promise(r => c.toBlob(r, "image/png"));
  const nombre = `${(round.name || "ronda").replace(/[^A-Za-z0-9]+/g, "_")}.png`;
  const file = new File([blob], nombre, { type: "image/png" });
  if (navigator.canShare && navigator.canShare({ files: [file] })) {
    try { await navigator.share({ files: [file], title: round.name }); return; } catch (e) { if (e?.name === "AbortError") return; }
  }
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob); a.download = nombre; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}

// Columnas fijas al desplazar la tabla del ranking hacia el lado (posición y nombre)
const FIJA_1 = { position: "sticky", left: 0, zIndex: 2, width: 36, minWidth: 36 };
const FIJA_2 = { position: "sticky", left: 36, zIndex: 2, boxShadow: "6px 0 6px -6px rgba(0,0,0,0.15)" };
// "T3 - Mayo" → "T3" · "Adicional 1" → "A1" (el nombre completo queda en el tooltip)
function rondaCorta(m) {
  const t = String(m || "");
  if (/^adic/i.test(t)) return "A" + (t.match(/\d+/)?.[0] || "");
  if (esFechaVerano(t)) return "V" + (t.match(/\d+/)?.[0] || "");
  return t.split(" - ")[0];
}
// Orden de presentación de las rondas: T1…T10 (o Mar…Dic en 2025) y las adicionales al final.
// Sólo ordena lo que se muestra; los puntos y las tarjetas que cuentan no cambian.
const MESES_CORTOS = ["Mar","Abr","May","Jun","Jul","Ago","Sep","Oct","Nov","Dic"];
function ordenRonda(label) {
  const t = String(label || "");
  const tn = t.match(/^T(\d+)/i);
  if (tn) return Number(tn[1]);
  const mi = MESES_CORTOS.indexOf(t);
  if (mi >= 0) return mi + 1;
  const ad = t.match(/^adic(?:ional)?\s*(\d+)/i);
  if (ad) return 100 + Number(ad[1]);
  const ve = t.match(/^v(?:erano)?\s*(\d+)/i);
  if (ve) return Number(ve[1]);
  return 50;
}
const ordenarRondas = (arr) => [...arr].sort((a, b) => ordenRonda(a) - ordenRonda(b));

// ======== DASHBOARD ========
// Copa del Picado: aviso en Inicio cuando la fecha está cerca (el resto del año vive en "Más")
function AvisoPicado({ ed, year, nav }) {
  if (!ed || !ed.date) return null;
  const h = new Date();
  const hoy = new Date(h.getFullYear(), h.getMonth(), h.getDate(), 12);
  const dias = Math.round((fechaLocal(ed.date) - hoy) / 86400000);
  const fin = ed.status === "finalizada";
  if (dias > 7 || dias < -2) return null; // el resto del año se entra por "Más"
  const fecha = fechaLocal(ed.date).toLocaleDateString("es-CL", { day: "numeric", month: "short" });
  const texto = fin ? "ver resultados"
    : dias > 1 ? `${fecha} · en ${dias} días`
    : dias === 1 ? `mañana, ${fecha}`
    : dias === 0 ? "se juega hoy"
    : `se jugó el ${fecha}`;
  return (
    <button onClick={() => nav("picado")}
      style={{ display: "inline-flex", alignItems: "center", gap: 6, padding: "6px 8px 6px 12px", minHeight: 40, maxWidth: "100%", borderRadius: 20,
        border: "1px solid #c9cfd5", backgroundColor: "#fff", color: "#374151", fontSize: 14.5, cursor: "pointer", textAlign: "left" }}>
      <span style={{ color: "#8a6508", display: "flex" }}><Icono n="picado" size={18} /></span>
      <span><b style={{ color: "#16202b" }}>Copa del Picado</b> · {texto}</span>
      <span style={{ color: "#374151", display: "flex" }}><Icono n="chevron" size={16} sw={2.2} /></span>
    </button>
  );
}

// Pronóstico del fin de semana en la cancha (Open-Meteo, sin clave). Si no hay conexión o el servicio
// no responde, la tarjeta simplemente no aparece. Se guarda 3 horas en el teléfono para no pedirlo cada vez.
const CLIMA_URL = "https://api.open-meteo.com/v1/forecast?latitude=-33.33&longitude=-70.52&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=America%2FSantiago&forecast_days=8";
const CLIMA_KEY = "grosspi:clima";
function climaTexto(c) {
  if (c === 0) return "Despejado";
  if (c === 1 || c === 2) return "Parcial";
  if (c === 3) return "Nublado";
  if (c === 45 || c === 48) return "Niebla";
  if (c >= 51 && c <= 57) return "Llovizna";
  if ((c >= 61 && c <= 67) || (c >= 80 && c <= 82)) return "Lluvia";
  if ((c >= 71 && c <= 77) || c === 85 || c === 86) return "Nieve";
  if (c >= 95) return "Tormenta";
  return "—";
}
function IconoClima({ c, size = 30 }) {
  const t = climaTexto(c);
  const sol = <><circle cx="12" cy="12" r="4.2" /><path d="M12 2.5v2.4M12 19.1v2.4M2.5 12h2.4M19.1 12h2.4M5.3 5.3l1.7 1.7M17 17l1.7 1.7M5.3 18.7L7 17M17 7l1.7-1.7" /></>;
  const nube = <path d="M7 18.5a4 4 0 0 1-.6-7.95A5.5 5.5 0 0 1 17 9.6a4.5 4.5 0 0 1 .5 8.9z" />;
  const gotas = <path d="M9 20.5l-.8 1.8M13 20.5l-.8 1.8M17 20.5l-.8 1.8" />;
  let d = nube, color = "#374151";
  if (t === "Despejado") { d = sol; color = "#8a6508"; }
  else if (t === "Parcial") { d = <><circle cx="8" cy="8" r="3" /><path d="M8 2.6v1.4M2.6 8H4M4.2 4.2l1 1M11.8 4.2l-1 1" /><path d="M9.5 19.5a3.5 3.5 0 0 1-.5-6.96A4.8 4.8 0 0 1 18.2 12a3.8 3.8 0 0 1 .3 7.5z" /></>; color = "#6b5a1e"; }
  else if (t === "Lluvia" || t === "Llovizna" || t === "Tormenta") { d = <><path d="M7 16.5a4 4 0 0 1-.6-7.95A5.5 5.5 0 0 1 17 7.6a4.5 4.5 0 0 1 .5 8.9z" />{gotas}</>; color = "#2f5f9e"; }
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ flexShrink: 0 }}>{d}</svg>;
}
// Recuadro con el pronóstico de un día: estado arriba y, abajo, máxima, mínima y lluvia en columnas
function DetalleClima({ cl, style }) {
  const n = (v, u) => (typeof v === "number" ? `${Math.round(v)}${u}` : "—");
  const t = climaTexto(cl.c), llueve = typeof cl.ll === "number" && cl.ll >= 40;
  const datos = [["Máxima", n(cl.mx, "°")], ["Mínima", n(cl.mn, "°")], ["Lluvia", n(cl.ll, "%"), llueve]];
  return (
    <div style={{ backgroundColor: "#f7f3e9", border: "1px solid #e6dcc6", borderRadius: 10, padding: "10px 12px", ...style }}>
      <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
        <IconoClima c={cl.c} size={36} />
        <div style={{ minWidth: 0 }}>
          <div style={{ fontSize: 17, fontWeight: 800, color: "#111827", lineHeight: 1.25 }}>{t === "Parcial" ? "Parcialmente nublado" : t === "—" ? "Pronóstico" : t}</div>
          <div style={{ fontSize: 14.5, color: "#374151" }}>Las Lomas · <a href="https://open-meteo.com/" target="_blank" rel="noopener noreferrer" style={{ color: "#374151", whiteSpace: "nowrap" }}>Open-Meteo</a></div>
        </div>
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", marginTop: 10, paddingTop: 9, borderTop: "1px solid #e0d3ae" }}>
        {datos.map(([lb, v, azul], i) => (
          <div key={lb} style={{ textAlign: "center", borderLeft: i ? "1px solid #e0d3ae" : "none" }}>
            <div style={{ fontSize: 14.5, fontWeight: 600, color: "#374151" }}>{lb}</div>
            <div style={{ fontSize: 21, fontWeight: 800, lineHeight: 1.25, color: azul ? "#2f5f9e" : "#111827" }}>{v}</div>
          </div>
        ))}
      </div>
    </div>
  );
}
function usePronostico() {
  const [datos, setDatos] = useState(null);
  useEffect(() => {
    let vivo = true;
    const guardado = lsGet(CLIMA_KEY, null);
    const edad = guardado && guardado.t ? Date.now() - guardado.t : Infinity;
    if (guardado && guardado.d && edad < 24 * 3600 * 1000) setDatos(guardado.d);
    if (edad < 3 * 3600 * 1000) return;
    const ctl = typeof AbortController !== "undefined" ? new AbortController() : null;
    const corte = setTimeout(() => ctl && ctl.abort(), 8000);
    fetch(CLIMA_URL, ctl ? { signal: ctl.signal } : undefined)
      .then(r => (r.ok ? r.json() : null))
      .then(j => {
        const d = j && j.daily;
        if (!vivo || !d || !Array.isArray(d.time) || !d.time.length) return;
        lsSet(CLIMA_KEY, { t: Date.now(), d });
        setDatos(d);
      })
      .catch(() => {})
      .finally(() => clearTimeout(corte));
    return () => { vivo = false; clearTimeout(corte); if (ctl) ctl.abort(); };
  }, []);
  return datos;
}
function PronosticoFinde({ d, dentro }) {
  const [abierto, setAbierto] = useState(false);
  if (!d) return null;
  const hoy = (() => { try { return new Intl.DateTimeFormat("en-CA", { timeZone: "America/Santiago" }).format(new Date()); } catch { return d.time[0]; } })();
  const dias = d.time.map((f, i) => {
    const [y, m, dd] = f.split("-").map(Number);
    return { f, i, dd, dow: new Date(y, m - 1, dd).getDay() };
  }).filter(x => x.f >= hoy);
  const elegidos = [dias.find(x => x.dow === 6), dias.find(x => x.dow === 0)].filter(Boolean).sort((a, b) => (a.f < b.f ? -1 : 1));
  if (!elegidos.length) return null;
  const num = (v) => (typeof v === "number" ? Math.round(v) : null);
  if (dentro && !abierto) return (
    <div style={{ marginTop: 10, textAlign: "center" }}>
      <button style={{ ...S.link, fontSize: 15 }} aria-expanded={false} onClick={() => setAbierto(true)}>Ver el pronóstico del fin de semana</button>
    </div>
  );
  return (
    <div style={dentro ? { marginTop: 12, paddingTop: 10, borderTop: "1px solid #c9cfd5" } : { ...S.card, padding: "12px 14px" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 8, marginBottom: 8 }}>
        <div style={{ fontSize: 14.5, color: "#374151", fontWeight: 700 }}>{dentro ? "Pronóstico en Las Lomas" : "Las Lomas · pronóstico del fin de semana"}</div>
        {dentro && <button style={{ ...S.link, fontSize: 14.5 }} aria-expanded={true} onClick={() => setAbierto(false)}>Ocultar</button>}
      </div>
      <div style={{ display: "grid", gridTemplateColumns: `repeat(${elegidos.length}, minmax(0, 1fr))`, gap: 8 }}>
        {elegidos.map(x => {
          const c = d.weather_code?.[x.i], mx = num(d.temperature_2m_max?.[x.i]), mn = num(d.temperature_2m_min?.[x.i]), ll = num(d.precipitation_probability_max?.[x.i]);
          return (
            <div key={x.f} style={{ display: "flex", alignItems: "flex-start", gap: 10, padding: "8px 10px", borderRadius: 10, backgroundColor: "#f7f3e9", border: "1px solid #e6dcc6", minWidth: 0 }}>
              <IconoClima c={c} />
              <div style={{ minWidth: 0 }}>
                <div style={{ fontWeight: 700, fontSize: 16, color: "#16202b" }}>{x.f === hoy ? "Hoy " : ""}{x.dow === 6 ? "sáb" : "dom"} {x.dd}</div>
                <div style={{ fontSize: 15.5, color: "#1f2937" }}>{mx != null && mn != null ? <><b>{mx}°</b> / {mn}°</> : "—"}</div>
                <div style={{ fontSize: 14.5, color: "#374151" }}>{/Lluvia|Llovizna|Tormenta/.test(climaTexto(c)) && ll != null ? `${climaTexto(c)} ${ll}%` : `${climaTexto(c)}${ll != null && ll >= 20 ? ` · lluvia ${ll}%` : ""}`}</div>
              </div>
            </div>
          );
        })}
      </div>
      {<div style={{ fontSize: 14.5, color: "#374151", marginTop: 6 }}>
        Datos de <a href="https://open-meteo.com/" target="_blank" rel="noopener noreferrer" style={{ color: "#1a472a" }}>Open-Meteo</a>
      </div>}
    </div>
  );
}

// ======== SALIDAS AGENDADAS Y TARJETA EN VIVO ========
const MAX_GRUPO = 4;
const VIVO_BORRADOR_KEY = "grosspi:vivoBorrador";
// Quién anota la fila de cada jugador: su id, o "-" si todavía nadie. quienN sube en 1 cada vez que alguien la toma.
const duenoVivo = (v, pid) => (v && v.quien && v.quien[pid]) || (v && v.anotador) || "-";
const nVivo = (v, pid) => Number(v && v.quienN && v.quienN[pid]) || 0;
const anotadoresVivo = (v) => [...new Set((v.playerIds || []).map(pid => duenoVivo(v, pid)).filter(d => d && d !== "-"))];
const juntar = (xs) => (xs.length <= 1 ? xs.join("") : `${xs.slice(0, -1).join(", ")} y ${xs[xs.length - 1]}`);
// Deja este teléfono anotando en la tarjeta `v`: sigue con las filas que ya llevaba y toma las de `pedir`.
function unirseVivo(v, yo, pedir, guardarVivo, nombre) {
  if (!v || !yo) return false;
  const local = lsGet(VIVO_BORRADOR_KEY, null);
  const mismo = !!(local && local.id === v.id);
  if (local && local.id && !mismo && !confirm("En este teléfono hay otra tarjeta a medias. ¿Cambiar a esta?")) return false;
  const deLocal = mismo ? (local.mias || local.sel || []) : [];
  const yaMias = v.playerIds.filter(pid => duenoVivo(v, pid) === yo || deLocal.includes(pid));
  const nuevas = (pedir || []).filter(pid => v.playerIds.includes(pid) && !yaMias.includes(pid));
  const ajenas = nuevas.filter(pid => duenoVivo(v, pid) !== "-");
  if (ajenas.length) {
    const quienes = juntar([...new Set(ajenas.map(pid => duenoVivo(v, pid)))].map(nombre));
    const que = ajenas.length === 1 ? (ajenas[0] === yo ? "tu tarjeta" : `la tarjeta de ${nombre(ajenas[0])}`) : "esas tarjetas";
    if (!confirm(`${quienes} está anotando ${que}. ¿Seguir anotando tú desde este teléfono?`)) return false;
  }
  const mias = v.playerIds.filter(pid => yaMias.includes(pid) || nuevas.includes(pid));
  if (!mias.length) return false;
  const miasN = {}, grid = {};
  mias.forEach(pid => {
    const eraLocal = deLocal.includes(pid);
    miasN[pid] = nuevas.includes(pid) ? nVivo(v, pid) + 1 : ((eraLocal && local.miasN && local.miasN[pid]) || nVivo(v, pid) || 1);
    grid[pid] = eraLocal && local.grid && local.grid[pid] ? local.grid[pid] : filaVivo(v.grid && v.grid[pid]);
  });
  lsSet(VIVO_BORRADOR_KEY, { ...(mismo ? local : {}), id: v.id, date: v.date, sel: v.playerIds, baseRound: v.roundName || "", playerRound: v.playerRound || {}, hcpFed: v.hcpFed || (mismo && local.hcpFed) || {},
    anotador: v.anotador || yo, soy: yo, base: mismo ? local.base !== false : true, mias, miasN, grid });
  if (nuevas.length) {
    const campos = { updatedAt: new Date().toISOString() };
    nuevas.forEach(pid => { campos[`quien/${pid}`] = yo; campos[`quienN/${pid}`] = miasN[pid]; });
    guardarVivo(v.id, campos).catch(() => {}); // si no hay señal, la tarjeta lo vuelve a subir sola
  }
  return true;
}
// Botones para anotar en una tarjeta en juego: seguir, anotar lo mío, o anotar por todos
function AccionesVivo({ v, yo, onAbrir, completa }) {
  if (!yo || !(v.anotador === yo || v.playerIds.includes(yo) || anotadoresVivo(v).includes(yo))) return null;
  const llevo = v.playerIds.filter(pid => duenoVivo(v, pid) === yo);
  // Están todos los hoyos: lo único que falta es el último paso (revisar y enviar al administrador)
  if (completa) return (
    <div style={{ marginTop: 8 }}>
      <div style={{ fontSize: 15, color: "#1f2937", marginBottom: 6 }}>Falta el último paso: <b>revisar y enviar la tarjeta</b>. Mientras no se envíe, no cuenta.</div>
      <button style={{ ...S.btn, ...S.btnP, width: "100%", whiteSpace: "normal" }} onClick={() => onAbrir(llevo.length ? [] : v.playerIds)}>Revisar y enviar la tarjeta</button>
    </div>
  );
  if (llevo.length) return <button style={{ ...S.btn, ...S.btnP, width: "100%", marginTop: 8 }} onClick={() => onAbrir([])}>Seguir anotando</button>;
  const juego = v.playerIds.includes(yo);
  return (
    <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 8 }}>
      {juego && <button style={{ ...S.btn, ...S.btnP, flex: "1 1 150px", whiteSpace: "normal" }} onClick={() => onAbrir([yo])}>Anotar lo mío</button>}
      {v.playerIds.length > 1 && <button style={{ ...S.btn, ...S.btnS, flex: "1 1 150px", whiteSpace: "normal" }} onClick={() => onAbrir(v.playerIds)}>Anotar por todos</button>}
    </div>
  );
}
// En la base los hoyos sin jugar van como -1 (Firebase no guarda nulos dentro de una lista)
const filaVivo = (row) => Array.from({ length: 18 }, (_, i) => { const v = row == null ? null : row[i]; return v == null || v === "" || Number(v) < 0 ? null : Number(v); });
const vivoCompleta = (v) => !!(v && Array.isArray(v.playerIds) && v.playerIds.length && v.playerIds.every(pid => filaVivo(v.grid && v.grid[pid]).every(x => x !== null)));
const filaParaDB = (row) => filaVivo(row).map(v => (v == null ? -1 : v));
const horaCorta = (h) => (/^\d{1,2}:\d{2}$/.test(String(h || "")) ? String(h).replace(/^0/, "") : "");
const fechaCorta = (d) => { try { return new Date(d + "T12:00:00").toLocaleDateString("es-CL", { weekday: "short", day: "numeric", month: "short" }).replace(/[.,]/g, ""); } catch { return d; } };
const listaHoyos = (hs) => (Array.isArray(hs) && hs.length ? `${hs.length === 1 ? "hoyo" : "hoyos"} ${[...hs].sort((a, b) => a - b).join(", ")}` : "");
// Jugadores de una salida: los de origen más los que se sumaron, menos los que se bajaron. Cada "me sumo" o
// "me bajo" se guarda por separado, así dos personas a la vez no se pisan.
const jugadoresSalida = (s) => {
  const base = Array.isArray(s.playerIds) ? s.playerIds : [], c = s.cambios || {};
  return [...base.filter(p => c[p] !== "out"), ...Object.keys(c).filter(p => c[p] === "in" && !base.includes(p))];
};
// Botonera de 18 hoyos para marcar dónde está el error
function SelectorHoyos({ sel, onToggle }) {
  return (
    <div style={{ display: "grid", gridTemplateColumns: "repeat(6, 1fr)", gap: 6, margin: "8px 0 10px" }}>
      {Array.from({ length: 18 }, (_, i) => i + 1).map(h => {
        const on = sel.includes(h);
        return <button key={h} aria-pressed={on} aria-label={`Hoyo ${h}`} onClick={() => onToggle(h)}
          style={{ minHeight: 46, borderRadius: 10, border: `1px solid ${on ? "#9b2c2c" : "#6b7280"}`, backgroundColor: on ? "#9b2c2c" : "#fff", color: on ? "#fff" : "#1f2937", fontSize: 16.5, fontWeight: 700, cursor: "pointer" }}>{h}</button>;
      })}
    </div>
  );
}
const errorGuardar = (e) => (e && e.message === "TIMEOUT" ? "Sin señal: no se pudo guardar. Intenta de nuevo." : "No se pudo guardar. Intenta de nuevo.");

const AMISTOSO = "Amistoso";
const MIN_GRUPO_VALIDO = 3; // reglamento: la tarjeta vale con al menos 3 jugadores Grosspi presentes
// Qué juega cada uno en una salida agendada: lo que se le indicó; si no, amistoso cuando la salida entera se agendó así
const rondaSalida = (s, pid) => (s && s.amistoso ? AMISTOSO : "");
const salidaAmistosa = (s) => !!(s && s.amistoso);

function SelectorHora({ valor, onCambio, disabled }) {
  const ok = /^\d{1,2}:\d{2}$/.test(String(valor || ""));
  const h = ok ? Number(String(valor).split(":")[0]) : null, mi = ok ? String(valor).split(":")[1] : "00";
  const horas = []; for (let x = 6; x <= 19; x++) horas.push(x);
  if (h != null && !horas.includes(h)) horas.push(h); // una hora ya guardada fuera del rango se muestra igual
  const est = { ...S.input, width: "auto", minWidth: 104, minHeight: 50, fontSize: 18, fontWeight: 700, backgroundColor: "#fff", color: "#1f2937" };
  const pon = (hh, mm) => onCambio(hh === "" || hh == null ? "" : `${String(hh).padStart(2, "0")}:${mm}`);
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
      <select aria-label="Hora de salida" disabled={disabled} value={h == null ? "" : String(h)} style={est} onChange={e => pon(e.target.value, mi)}>
        <option value="">Sin hora</option>
        {horas.map(x => <option key={x} value={x}>{x}</option>)}
      </select>
      <span style={{ fontSize: 20, fontWeight: 700, color: "#1f2933" }}>:</span>
      <select aria-label="Minutos de la hora de salida" disabled={disabled || h == null} value={mi} style={{ ...est, minWidth: 84, opacity: h == null ? 0.5 : 1 }} onChange={e => pon(h, e.target.value)}>
        {Array.from({ length: 60 }, (_, i) => String(i).padStart(2, "0")).map(x => <option key={x} value={x}>{x}</option>)}
      </select>
      {h != null && <span style={{ fontSize: 15.5, fontWeight: 600, color: h >= 20 || h < 6 ? "#9b2c2c" : "#374151" }}>{h < 12 ? "de la mañana" : h === 12 ? "del mediodía" : h >= 20 ? "de la noche" : "de la tarde"}</span>}
    </div>
  );
}

function SalidasInicio({ salidas, players, guardarSalida, isAdmin, clima, year }) {
  const yo = lsGet(YO_KEY, null);
  const hoy = hoyISO();
  const ahoraHM = (() => { const h = new Date(); return `${String(h.getHours()).padStart(2, "0")}:${String(h.getMinutes()).padStart(2, "0")}`; })();
  const yaSalio = (s) => s.date === hoy && !!horaCorta(s.hora) && String(s.hora).padStart(5, "0") < ahoraHM; // hoy y ya pasó su hora
  const [form, setForm] = useState(null); // { date, sel }
  const [editando, setEditando] = useState(null); // id de la salida a la que se le están poniendo las rondas
  const [verTodas, setVerTodas] = useState(false);
  const [nota, setNota] = useState(null);
  const avisar = async (texto) => {
    setAviso(null); setNota(null);
    if (typeof navigator !== "undefined" && navigator.share) {
      try { await navigator.share({ text: texto }); return; } catch (e) { if (e && e.name === "AbortError") return; }
    }
    let copiado = false;
    try { await navigator.clipboard.writeText(texto); copiado = true; } catch {}
    try { window.open(`https://wa.me/?text=${encodeURIComponent(texto)}`, "_blank", "noopener"); } catch {}
    setNota(copiado ? "Mensaje copiado. Si no se abrió WhatsApp, ábrelo y pégalo en el grupo." : "Si no se abrió WhatsApp, avisa al grupo a mano.");
  };
  const [aviso, setAviso] = useState(null);
  const [ocupado, setOcupado] = useState(false);
  const lista = Object.values(salidas || {}).filter(s => s && s.id && s.date >= hoy && !yaSalio(s) && jugadoresSalida(s).length > 0)
    .sort((a, b) => (a.date + (a.hora || "99:99") + (a.creadoAt || "")).localeCompare(b.date + (b.hora || "99:99") + (b.creadoAt || "")));
  const nombre = (pid) => players.find(p => p.id === pid)?.name || pid;
  const todos = players.map(p => p.name);
  const breves = (pids) => pids.map(pid => nombreBreve(nombre(pid), todos)).join(", ");
  // Por defecto, el sábado que viene (hoy mismo si es sábado); cualquier otro día se elige en el calendario
  const sabado = (() => {
    const d = new Date(hoy + "T12:00:00");
    d.setDate(d.getDate() + ((6 - d.getDay() + 7) % 7));
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  })();
  const fechaLarga = (d) => { try { return new Date(d + "T12:00:00").toLocaleDateString("es-CL", { weekday: "long", day: "numeric", month: "long" }).replace(",", ""); } catch { return d; } };
  const rondasDe = (date) => rondasAnio(anioDeFecha(date) || year);
  // La ronda es de cada jugador (uno puede ir por la fecha del mes y otro por una adicional) y se pone después de agendar
  const rondaDe = rondaSalida;
  const rondaCorta = (rn) => String(rn || "").split(" - ")[0].replace("Adicional", "Adic.");
  const abrir = () => { const date = sabado || hoy; setAviso(null); setEditando(null); setForm({ date, hora: "", amistoso: false, sel: yo ? [yo] : [] }); };
  const ejecutar = async (fn) => {
    if (ocupado) return;
    setOcupado(true); setAviso(null);
    try { await fn(); } catch (e) { setAviso(errorGuardar(e)); } finally { setOcupado(false); }
  };
  const publicar = () => ejecutar(async () => {
    const id = "sal" + Date.now();
    await guardarSalida(id, { id, date: form.date, ...(horaCorta(form.hora) ? { hora: form.hora } : {}), ...(form.amistoso ? { amistoso: true } : {}), playerIds: form.sel, creadoPor: yo || (isAdmin ? "admin" : ""), creadoAt: new Date().toISOString() });
    mandarAviso("salida", id);
    setForm(null);
  });
  const sumarme = (s) => ejecutar(() => guardarSalida(`${s.id}/cambios/${yo}`, "in"));
  const bajarme = (s) => ejecutar(() => (jugadoresSalida(s).filter(x => x !== yo).length ? guardarSalida(`${s.id}/cambios/${yo}`, "out") : guardarSalida(s.id, null)));
  const climaDe = (date) => { const i = clima && Array.isArray(clima.time) ? clima.time.indexOf(date) : -1; return i < 0 ? null : { c: clima.weather_code?.[i], mx: clima.temperature_2m_max?.[i], mn: clima.temperature_2m_min?.[i], ll: clima.precipitation_probability_max?.[i] }; };
  const [climaAbierto, setClimaAbierto] = useState(null);
  const chipOn = { backgroundColor: "#1a472a", color: "#fff", borderColor: "#1a472a" };
  const btnChico = { ...S.btn, ...S.btnS, padding: "8px 14px", minHeight: 44, fontSize: 15.5 };
  const btnFila = { ...btnChico, flex: "1 1 0", minWidth: 0, maxWidth: 240, padding: "8px 6px", textAlign: "center", justifyContent: "center", whiteSpace: "nowrap" };
  return (
    <div id="salidas" style={{ ...S.card, padding: "12px 14px" }}>
      <Banda px={14} py={12} mb={0}>Salidas agendadas</Banda>
      {aviso && <div role="alert" style={{ marginTop: 8, padding: "8px 12px", borderRadius: 8, backgroundColor: "#fef2f2", border: "1px solid #e0b4ae", color: "#991b1b", fontSize: 15.5, fontWeight: 600 }}>{aviso}</div>}
      {form && (
        <div style={{ marginTop: 10, padding: 12, borderRadius: 10, backgroundColor: "#f1f3f5", border: "1px solid #c9cfd5" }}>
          <div style={{ fontWeight: 700, fontSize: 16, marginBottom: 6 }}>¿Qué día?</div>
          <input type="date" aria-label="Día de la salida" min={hoy} value={form.date}
            style={{ ...S.input, display: "block", width: "100%", boxSizing: "border-box", minHeight: 50, backgroundColor: "#fff", color: "#1f2937", textAlign: "left", WebkitAppearance: "none", appearance: "none" }}
            onChange={e => { const d = e.target.value; if (d && d >= hoy) setForm(f => ({ ...f, date: d })); }} />
          <div style={{ fontSize: 15.5, color: "#1a472a", fontWeight: 700, margin: "6px 0 2px" }}>{fechaLarga(form.date).replace(/^./, c => c.toUpperCase())}</div>
          <div style={{ fontSize: 14.5, color: "#374151", marginBottom: 8 }}>Toca la fecha para elegir otro día.</div>
          {climaDe(form.date) && <DetalleClima cl={climaDe(form.date)} style={{ margin: "0 0 14px", backgroundColor: "#fff" }} />}
          <div style={{ fontWeight: 700, fontSize: 16, marginBottom: 6 }}>¿A qué hora salen?</div>
          <SelectorHora valor={form.hora} onCambio={v => setForm(f => ({ ...f, hora: v }))} />
          {yaSalio(form) && <div role="alert" style={{ fontSize: 15, fontWeight: 600, color: "#8a6508", marginTop: 6 }}>Esa hora ya pasó hoy: la salida no se va a ver en la lista. Revisa el día o la hora.</div>}
          <div style={{ fontSize: 14.5, color: "#374151", margin: "4px 0 12px" }}>Si todavía no tienen hora, déjala en «Sin hora»: se puede poner después con «Editar».</div>
          <div style={{ fontWeight: 700, fontSize: 16, marginBottom: 6 }}>¿Qué van a jugar?</div>
          <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginBottom: 4 }}>
            <button aria-pressed={!form.amistoso} style={{ ...S.chip, fontSize: 15.5, padding: "8px 14px", ...(!form.amistoso ? chipOn : {}) }} onClick={() => setForm(f => ({ ...f, amistoso: false }))}>{etiquetaCopa(form.date)}</button>
            <button aria-pressed={!!form.amistoso} style={{ ...S.chip, fontSize: 15.5, padding: "8px 14px", ...(form.amistoso ? chipOn : {}) }} onClick={() => setForm(f => ({ ...f, amistoso: true }))}>Amistoso</button>
          </div>
          <div style={{ fontSize: 14.5, color: "#374151", marginBottom: 12 }}>{form.amistoso ? "No cuenta para la copa: es sólo para avisar que van a jugar." : `Todo el grupo juega por la copa. La tarjeta vale con al menos ${MIN_GRUPO_VALIDO} jugadores; los demás se pueden sumar después.`}</div>
          <div style={{ fontWeight: 700, fontSize: 16, marginBottom: 6 }}>¿Quiénes van? <span style={{ fontWeight: 500, color: "#374151" }}>· {form.sel.length} de {MAX_GRUPO}</span></div>
          <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginBottom: 12 }}>
            {[...players].sort((a, b) => a.name.localeCompare(b.name, "es")).map(p => {
              const on = form.sel.includes(p.id), lleno = !on && form.sel.length >= MAX_GRUPO;
              return (
                <button key={p.id} disabled={lleno} aria-pressed={on} style={{ ...S.chip, fontSize: 15.5, padding: "8px 12px", ...(on ? chipOn : {}), opacity: lleno ? 0.7 : 1 }}
                  onClick={() => setForm(f => ({ ...f, sel: on ? f.sel.filter(x => x !== p.id) : [...f.sel, p.id] }))}>{nombreBreve(p.name, todos)}</button>
              );
            })}
          </div>
          <div style={{ display: "flex", gap: 8 }}>
            <button style={{ ...S.btn, ...S.btnS }} onClick={() => setForm(null)}>Cancelar</button>
            <button style={{ ...S.btn, ...S.btnP, flex: 1, opacity: !form.sel.length || ocupado ? 0.45 : 1 }} disabled={!form.sel.length || ocupado} onClick={publicar}>{ocupado ? "Guardando…" : form.amistoso ? "Publicar amistoso" : "Publicar salida"}</button>
          </div>
        </div>
      )}
      {nota && <div role="status" style={{ marginTop: 8, padding: "8px 12px", borderRadius: 8, backgroundColor: "#fbf7ea", border: "1px solid #d9c48f", color: "#1f2937", fontSize: 15.5 }}>{nota}</div>}
      {!form && !lista.length && <div style={{ fontSize: 15.5, color: "#374151", marginTop: 4 }}>Nadie ha agendado una salida todavía.</div>}
      {(verTodas ? lista : lista.slice(0, 2)).map((s, iS) => {
        const jug = jugadoresSalida(s);
        const dentro = !!yo && jug.includes(yo), cupos = Math.max(0, MAX_GRUPO - jug.length), cl = climaDe(s.date);
        const amist = salidaAmistosa(s);
        const conRonda = jug.filter(pid => rondaDe(s, pid)), puedeRondas = isAdmin || (!!yo && (jug.includes(yo) || s.creadoPor === yo));
        const texto = `Copa Grosspi: ${amist ? "amistoso" : "salida"} el ${fechaCorta(s.date)}${horaCorta(s.hora) ? ` a las ${horaCorta(s.hora)} hrs` : ""}. Van: ${jug.map(nombre).join(", ")}. ${cupos > 0 ? (cupos === 1 ? "Queda 1 cupo." : `Quedan ${cupos} cupos.`) : "Completa."} https://grosspi.vercel.app`;
        return (
          <div key={s.id} style={{ padding: iS || form || aviso ? "16px 0 4px" : "10px 0 4px", borderTop: iS || form || aviso ? "1px solid #b4bcc5" : "none", marginTop: iS || form || aviso ? 14 : 0 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
              <div style={{ fontWeight: 800, fontSize: 18.5, letterSpacing: "-0.01em", color: "#111827", whiteSpace: "nowrap" }}>{(s.date === hoy ? "Hoy" : fechaCorta(s.date)).replace(/^./, c => c.toUpperCase())}{horaCorta(s.hora) ? <> · {horaCorta(s.hora)}<span style={{ fontWeight: 600, fontSize: 15.5, color: "#374151" }}> hrs</span></> : null}</div>
              {cl && <button aria-expanded={climaAbierto === s.id} aria-label={`Pronóstico: ${climaTexto(cl.c)}${typeof cl.mx === "number" ? `, ${Math.round(cl.mx)} grados` : ""}. ${climaAbierto === s.id ? "Ocultar" : "Ver"} el detalle`}
                onClick={() => setClimaAbierto(a => (a === s.id ? null : s.id))}
                style={{ display: "flex", alignItems: "center", gap: 4, fontFamily: "inherit", fontSize: 15.5, color: "#374151", whiteSpace: "nowrap", flexShrink: 0, minHeight: 40, padding: "4px 10px 4px 8px", borderRadius: 999, border: "1px solid #e6dcc6", backgroundColor: climaAbierto === s.id ? "#f7f3e9" : "#fff", cursor: "pointer" }}>
                <IconoClima c={cl.c} size={22} />{typeof cl.mx === "number" ? `${Math.round(cl.mx)}°` : ""}
                <span aria-hidden="true" style={{ fontSize: 18, fontWeight: 700, color: "#1a472a", lineHeight: 1, marginLeft: 3 }}>{climaAbierto === s.id ? "–" : "+"}</span>
              </button>}
            </div>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, margin: "5px 0 9px" }}><span style={{ fontSize: 14.5, fontWeight: 700, borderRadius: 999, padding: "2px 10px", whiteSpace: "nowrap", ...(amist ? { color: "#5b4a1c", backgroundColor: "#f4eedd", border: "1px solid #e0d3ae" } : { color: "#1a472a", backgroundColor: "#e3efe6", border: "1px solid #9dbda8" }) }}>{amist ? "Amistoso" : etiquetaCopa(s.date)}</span> <span style={{ fontSize: 15.5, fontWeight: 700, whiteSpace: "nowrap", color: cupos > 0 ? "#1f6f43" : "#374151" }}>{cupos > 0 ? (cupos === 1 ? "Queda 1 cupo" : `Quedan ${cupos} cupos`) : "Completa"}</span></div>
            <div style={{ fontSize: 16, fontWeight: 600, color: "#111827", lineHeight: 1.45 }}>
              {jug.map((pid, i) => <React.Fragment key={pid}><span style={{ whiteSpace: "nowrap" }}>{nombreBreve(nombre(pid), todos)}{i < jug.length - 1 ? <span aria-hidden="true" style={{ color: "#6b7280", fontWeight: 800 }}> ·</span> : null}</span>{" "}</React.Fragment>)}
            </div>
            {!amist && jug.length < MIN_GRUPO_VALIDO && <div style={{ fontSize: 14.5, color: "#7a5a06", fontWeight: 600 }}>{jug.length === MIN_GRUPO_VALIDO - 1 ? "Falta 1 jugador" : `Faltan ${MIN_GRUPO_VALIDO - jug.length} jugadores`}: la tarjeta vale con al menos {MIN_GRUPO_VALIDO}.</div>}
            {cl && climaAbierto === s.id && <DetalleClima cl={cl} style={{ marginTop: 10 }} />}
            {editando === s.id && puedeRondas && (
              <div style={{ marginTop: 8, padding: 12, borderRadius: 10, backgroundColor: "#f1f3f5", border: "1px solid #c9cfd5" }}>
                <div style={{ fontWeight: 700, fontSize: 16, marginBottom: 6 }}>Hora de salida</div>
                <div style={{ marginBottom: 12 }}><SelectorHora valor={s.hora} disabled={ocupado} onCambio={v => ejecutar(() => guardarSalida(`${s.id}/hora`, horaCorta(v) ? v : null))} /></div>
                <div style={{ fontWeight: 700, fontSize: 16, marginBottom: 8 }}>¿Qué van a jugar?</div>
                <div style={{ display: "flex", gap: 8, marginBottom: 6 }}>
                  <button aria-pressed={!amist} disabled={ocupado} style={{ ...S.chip, flex: 1, fontSize: 15.5, padding: "10px 8px", ...(!amist ? chipOn : {}) }}
                    onClick={() => { if (amist) ejecutar(() => guardarSalida(`${s.id}/amistoso`, null)); }}>{etiquetaCopa(s.date)}</button>
                  <button aria-pressed={amist} disabled={ocupado} style={{ ...S.chip, flex: 1, fontSize: 15.5, padding: "10px 8px", ...(amist ? chipOn : {}) }}
                    onClick={() => { if (!amist) ejecutar(() => guardarSalida(`${s.id}/amistoso`, true)); }}>Amistoso</button>
                </div>
                <div style={{ fontSize: 14.5, color: "#374151", marginBottom: 10 }}>{amist ? "No cuenta para la copa." : "Todo el grupo juega por la copa."} Se guarda al elegir.</div>
                <button style={{ ...S.btn, ...S.btnP, width: "100%" }} onClick={() => setEditando(null)}>Listo</button>
                {(isAdmin || (yo && s.creadoPor === yo)) && <button style={{ ...S.link, display: "block", width: "100%", minHeight: 44, marginTop: 6, color: "#9b2c2c", textAlign: "center" }} disabled={ocupado}
                  onClick={() => { if (confirm("¿Borrar esta salida?")) { setEditando(null); ejecutar(() => guardarSalida(s.id, null)); } }}>Borrar esta salida</button>}
              </div>
            )}
            <div style={{ display: "flex", alignItems: "stretch", gap: 7, flexWrap: "nowrap", marginTop: 12 }}>
              {yo && !dentro && cupos > 0 && <button style={{ ...btnFila, backgroundColor: "#1a472a", color: "#fff", borderColor: "#1a472a" }} disabled={ocupado} onClick={() => sumarme(s)}>Me sumo</button>}
              {dentro && <button style={btnFila} disabled={ocupado} onClick={() => bajarme(s)}>Me bajo</button>}
              {puedeRondas && editando !== s.id && <button style={btnFila} onClick={() => { setForm(null); setEditando(s.id); }}>Editar</button>}
              <button style={{ ...btnFila, flexGrow: puedeRondas && editando !== s.id ? 1.2 : 1 }} onClick={() => avisar(texto)}>Compartir</button>
            </div>
          </div>
        );
      })}
      {!yo && !isAdmin && lista.length > 0 && <div style={{ fontSize: 14.5, color: "#374151", marginTop: 8 }}>Elige tu nombre en “Mi temporada” para poder sumarte.</div>}
      {lista.length > 2 && <button style={{ ...S.link, display: "block", width: "100%", minHeight: 44, marginTop: 6, textAlign: "center" }} aria-expanded={verTodas} onClick={() => setVerTodas(t => !t)}>{verTodas ? "Ver menos" : `Ver las ${lista.length} salidas`}</button>}
      {!form && !(verTodas ? lista : lista.slice(0, 2)).some(s => climaDe(s.date)) && <PronosticoFinde d={clima} dentro />}
      {!form && <div style={{ margin: "12px -14px -12px", padding: "12px 14px", backgroundColor: "#eceef1", borderTop: "1px solid #c9cfd5", borderRadius: "0 0 13px 13px" }}>
        <button style={{ ...S.btn, ...S.btnS, width: "100%", minHeight: 52, backgroundColor: "#fff", color: "#1a472a", border: "2px solid #1a472a", fontSize: 16.5, fontWeight: 700 }} onClick={abrir}>+ Agendar salida</button>
      </div>}
    </div>
  );
}

// En Inicio: tarjetas que se están anotando hoy (las ven todos) y, para el que no anotó lo suyo, el resultado
// que le pusieron cuando la tarjeta ya se envió. No se le pide confirmar: sólo puede avisar de un error.
function EnVivoInicio({ enVivo, players, guardarVivo, nav, hcpDe, isAdmin }) {
  const yo = lsGet(YO_KEY, null);
  const hoy = hoyISO();
  const [abierta, setAbierta] = useState(null);
  const [aviso, setAviso] = useState(null);
  const [objetando, setObjetando] = useState(null); // { id, hoyos }
  const todas = Object.values(enVivo || {}).filter(v => v && v.id && Array.isArray(v.playerIds));
  const mia = (v) => !!yo && (v.anotador === yo || v.playerIds.includes(yo) || anotadoresVivo(v).includes(yo));
  // Las de hoy las ven todos; las de días anteriores que no se enviaron, sólo quienes las pueden terminar
  const jugando = todas.filter(v => v.estado === "jugando" && (v.date === hoy || mia(v)));
  const porConfirmar = yo ? todas.filter(v => v.estado === "enviada" && v.playerIds.includes(yo) && duenoVivo(v, yo) !== yo) : [];
  if (!jugando.length && !porConfirmar.length) return null;
  const nombre = (pid) => players.find(p => p.id === pid)?.name || pid;
  const res = (v, pid) => { const f = filaVivo(v.grid && v.grid[pid]); const r = picadoResult(f, hcpDe ? conFed(hcpDe(pid, v.date), v.hcpFed && v.hcpFed[pid]) ?? 0 : 0); return { f, r, jugados: 18 - r.vacios }; };
  const marcar = async (v, campo, hoyos) => {
    setAviso(null);
    try { await guardarVivo(v.id, { [`${campo}/${yo}`]: campo === "objeta" ? { at: new Date().toISOString(), hoyos: hoyos || [] } : new Date().toISOString() }); setObjetando(null); }
    catch (e) { setAviso(errorGuardar(e)); }
  };
  // Anotar desde este teléfono: lo mío, lo de todos, o seguir con lo que ya llevaba
  const abrir = (v, pedir) => { if (unirseVivo(v, yo, pedir, guardarVivo, nombre)) nav("manual"); };
  return (
    <>
      {aviso && <div role="alert" style={{ ...S.card, backgroundColor: "#fef2f2", borderColor: "#e0b4ae", color: "#991b1b", fontWeight: 600, fontSize: 15.5 }}>{aviso}</div>}
      {porConfirmar.map(v => {
        const { r } = res(v, yo);
        const avise = v.objeta && v.objeta[yo];
        return (
          <div key={v.id} style={{ ...S.card, borderLeft: "4px solid #b7791f", padding: "12px 14px" }}>
            <div style={{ fontSize: 14.5, color: "#374151", fontWeight: 600 }}>Tu tarjeta de {v.date === hoy ? "hoy" : fechaCorta(v.date)}{v.roundName ? ` · ${v.roundName}` : ""}</div>
            <div style={{ fontSize: 18, fontWeight: 800, color: "#16202b", margin: "2px 0 2px" }}>{r.strokes} golpes · {r.net} puntos</div>
            <div style={{ fontSize: 15.5, color: "#374151", marginBottom: avise ? 2 : 8 }}>La anotó {nombre(duenoVivo(v, yo))}. Falta que el administrador la cargue.</div>
            {avise ? (
              <div style={{ fontSize: 15.5, fontWeight: 600, color: "#9b2c2c" }}>Le avisaste al administrador de un error{listaHoyos(avise.hoyos) ? ` en ${listaHoyos(avise.hoyos)}` : ""}.</div>
            ) : objetando && objetando.id === v.id ? (
              <div style={{ fontSize: 15.5, color: "#1f2937" }}>
                <div style={{ fontWeight: 700 }}>¿En qué hoyo está el error? Toca uno o más.</div>
                <SelectorHoyos sel={objetando.hoyos} onToggle={(h) => setObjetando(o => ({ ...o, hoyos: o.hoyos.includes(h) ? o.hoyos.filter(x => x !== h) : [...o.hoyos, h] }))} />
                <div style={{ display: "flex", gap: 8 }}>
                  <button style={{ ...S.btn, ...S.btnS }} onClick={() => setObjetando(null)}>Volver</button>
                  <button style={{ ...S.btn, ...S.btnP, flex: 1, backgroundColor: "#9b2c2c", whiteSpace: "normal" }} onClick={() => marcar(v, "objeta", objetando.hoyos)}>Avisar al administrador</button>
                </div>
              </div>
            ) : (
              <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
                <div style={{ flex: "1 1 150px", fontSize: 14.5, color: "#374151" }}>Si está bien, no tienes que hacer nada.</div>
                <button style={{ ...S.btn, ...S.btnS, minHeight: 46 }} onClick={() => setObjetando({ id: v.id, hoyos: [] })}>Hay un error</button>
              </div>
            )}
          </div>
        );
      })}
      {jugando.length > 0 && (
        <div style={{ ...S.card, padding: "10px 14px" }}>
          {jugando.map((v, i) => {
            const filas = v.playerIds.map(pid => ({ pid, ...res(v, pid) }));
            const hoyo = Math.max(0, ...filas.map(x => x.jugados)), ver = abierta === v.id;
            const completa = filas.length > 0 && filas.every(x => x.jugados === 18);
            const breve = (pid) => nombreBreve(nombre(pid), players.map(p => p.name));
            return (
              <div key={v.id} style={i ? { borderTop: "1px solid #d9dee3", marginTop: 8, paddingTop: 8 } : undefined}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: 14.5, color: "#374151", fontWeight: 600, display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
                      {completa
                        ? <><span style={{ width: 9, height: 9, borderRadius: "50%", backgroundColor: "#8a6508", flexShrink: 0 }} /> <span style={{ color: "#8a6508" }}>{v.date === hoy ? "Ronda terminada" : `Ronda del ${fechaCorta(v.date)}`} · falta enviarla</span></>
                        : v.date === hoy
                        ? <><span style={{ width: 9, height: 9, borderRadius: "50%", backgroundColor: "#a8322d", flexShrink: 0 }} /> En juego ahora{hoyo ? ` · ${hoyo === 18 ? "terminando" : `hoyo ${hoyo}`}` : ""}</>
                        : <>Tarjeta del {fechaCorta(v.date)} sin enviar</>}
                    </div>
                    <div style={{ fontSize: 15.5, color: "#1f2937" }}>
                      {filas.map((x, j) => <React.Fragment key={x.pid}>{j > 0 ? " · " : ""}<span style={{ whiteSpace: "nowrap" }}>{breve(x.pid)} <b>{x.jugados ? x.r.net : "–"}</b></span></React.Fragment>)}
                    </div>
                  </div>
                  <button style={{ ...S.link, whiteSpace: "nowrap" }} aria-expanded={ver} onClick={() => setAbierta(ver ? null : v.id)}>{ver ? "Ocultar" : "Ver tarjeta"}</button>
                </div>
                {isAdmin && completa ? (
                  <div style={{ marginTop: 8 }}>
                    <div style={{ fontSize: 15, color: "#1f2937", marginBottom: 6 }}>Están los 18 hoyos de todos y nadie la envió. Puedes revisarla y cargarla tú.</div>
                    <button style={{ ...S.btn, ...S.btnP, width: "100%", whiteSpace: "normal" }} onClick={() => { VIVO_PARA_CARGAR = v.id; nav("manual"); }}>Revisar y cargar esta tarjeta</button>
                  </div>
                ) : <AccionesVivo v={v} yo={yo} completa={completa} onAbrir={(pedir) => abrir(v, pedir)} />}
                {ver && (
                  <div style={{ marginTop: 6 }}>
                    <div style={{ fontSize: 14.5, color: "#374151" }}>{v.roundName ? `${v.roundName} · ` : ""}{v.date === hoy ? (completa ? `Están los 18 hoyos de todos. Falta que ${juntar(anotadoresVivo(v).map(nombre))} toque «Terminar la ronda» y la envíe al administrador. Aún no cuenta para el ranking.` : `${anotadoresVivo(v).length > 1 ? "Anotan" : "Anota"} ${juntar(anotadoresVivo(v).map(nombre))}. Aún no cuenta para el ranking.`) : "Falta terminarla y enviarla al administrador."}</div>
                    {filas.map(({ pid, f, r, jugados }) => (
                      <div key={pid} style={{ padding: "8px 0", borderTop: "1px solid #d9dee3", marginTop: 8 }}>
                        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                          <Iniciales name={nombre(pid)} id={pid} />
                          <div style={{ flex: 1, minWidth: 0 }}>
                            <div style={{ fontWeight: 700, fontSize: 16.5 }}>{nombre(pid)}</div>
                            <div style={{ fontSize: 14.5, color: "#374151" }}>{jugados ? `${jugados === 18 ? "Terminó" : `Hoyo ${jugados} de 18`} · ${r.strokes} golpes` : duenoVivo(v, pid) === "-" ? "Nadie le anota todavía" : "Aún no parte"}</div>
                          </div>
                          <div style={{ fontWeight: 800, color: "#1f2933", fontSize: 21, whiteSpace: "nowrap" }}>{r.net} <span style={{ fontSize: 14.5, fontWeight: 600, color: "#374151" }}>pts</span></div>
                        </div>
                        {jugados > 0 && <div style={{ marginTop: 8 }}><TarjetaHoyos golpes={f} /></div>}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </>
  );
}

// Anotar en vivo: el que anota elige al grupo, llena la tarjeta hoyo a hoyo con el teclado de siempre
// y al final cada jugador confirma su resultado. Cada cambio queda en el teléfono y se sube al tener señal.
function TarjetaEnVivo({ players, allRounds, enVivo, guardarVivo, enviarSolicitudes, hcpData, volver, salidas }) {
  const yo = lsGet(YO_KEY, null);
  const hoy = hoyISO();
  // El borrador vale aunque sea de un día anterior: si no se envió, se puede terminar y enviar después
  const leerBorrador = () => { const b = lsGet(VIVO_BORRADOR_KEY, null); return b && b.id && Array.isArray(b.sel) && b.grid ? b : null; };
  const borradorInicial = leerBorrador();
  const [b, setB] = useState(borradorInicial); // { id, date, sel, baseRound, playerRound, grid, anotador }
  const [paso, setPaso] = useState(borradorInicial ? "anotar" : "grupo");
  const [sel, setSel] = useState(yo ? [yo] : []);
  const [deSalida, setDeSalida] = useState(null); // id de la salida agendada de la que viene el grupo marcado
  const tocado = useRef(false); // el usuario ya cambió el grupo a mano: no se le vuelve a sugerir encima
  const [photo, setPhoto] = useState(null);
  const [sync, setSync] = useState("ok"); // ok | subiendo | pendiente
  const [enviando, setEnviando] = useState(false);
  const [aviso, setAviso] = useState(null);
  const [listo, setListo] = useState(null);
  const [nota, setNota] = useState(null);
  const [anoto, setAnoto] = useState(null); // a quién le anota este teléfono al crear la tarjeta; null = a todos
  const sucio = useRef(false), subiendo = useRef(false), bRef = useRef(b);
  bRef.current = b;

  const nameOf = (pid) => players.find(p => p.id === pid)?.name || pid;
  const todos = players.map(p => p.name);
  const fechaTarjeta = (b && b.date) || hoy;
  const yr = anioDeFecha(fechaTarjeta) || new Date().getFullYear();
  const roundsAnio = useMemo(() => (allRounds || []).filter(r => roundYear(r) === yr), [allRounds, yr]);
  const nombresAnio = rondasAnio(yr);
  const hcpApp = useCallback((pid) => (hcpData ? calcDynamicHcp(pid, "__after__" + fechaTarjeta, allRounds, players, hcpData) : null), [hcpData, fechaTarjeta, allRounds, players]);
  const fedTarjeta = b && b.hcpFed;
  const hcpDe = useCallback((pid) => conFed(hcpApp(pid), fedTarjeta && fedTarjeta[pid]), [hcpApp, fedTarjeta]);
  const pideFed = yr >= HCP_2027_DESDE;
  // Reglamento 2027, Art. 13: la tarjeta firmada es el medio de verificación, también al anotar en vivo.
  // El Abierto de Verano es de prueba: ahí la foto sigue siendo opcional.
  const fotoObligatoria = yr >= HCP_2027_DESDE && !esVerano(yr);
  const [fedIni, setFedIni] = useState({});
  const sug = useMemo(() => sugerirRondas({ date: hoy, selected: sel, roundsAnio, nombres: nombresAnio }), [hoy, sel, roundsAnio, nombresAnio]);
  const [rondaManual, setRondaManual] = useState("");
  const baseRound = (sug && sug.base) || rondaManual;
  const yaEnVivo = Object.values(enVivo || {}).filter(v => v && v.estado === "jugando" && v.date === hoy && Array.isArray(v.playerIds));
  // Sólo bloquea una tarjeta con movimiento en las últimas 6 horas; una abandonada no deja a nadie fuera
  const ocupado = (pid) => yaEnVivo.some(v => v.playerIds.includes(pid) && Date.now() - (Date.parse(v.updatedAt || "") || 0) < 6 * 3600 * 1000);

  // Sube el borrador completo; si falla queda marcado y se reintenta solo
  const subir = useCallback(async () => {
    const cur = bRef.current;
    if (!cur || subiendo.current) return;
    subiendo.current = true; sucio.current = false; setSync("subiendo");
    try {
      // Los datos fijos de la tarjeta se suben hasta que una subida resulte; después sólo van los golpes,
      // para no pisar a quien haya tomado la tarjeta desde otro teléfono
      const campos = cur.base ? { updatedAt: new Date().toISOString() }
        : { id: cur.id, date: cur.date, roundName: cur.baseRound, playerIds: cur.sel, playerRound: cur.playerRound || null, hcpFed: cur.hcpFed && Object.keys(cur.hcpFed).length ? cur.hcpFed : null, anotador: cur.anotador || "", estado: "jugando", updatedAt: new Date().toISOString(),
            ...(cur.quien0 ? { quien: cur.quien0, quienN: cur.quienN0 } : {}) };
      // Sólo las filas que anota este teléfono: las demás las sube quien las lleva
      const misFilas = cur.mias || cur.sel, soyYo = cur.soy || cur.anotador || "";
      misFilas.forEach(pid => {
        campos[`grid/${pid}`] = filaParaDB(cur.grid[pid]);
        if (cur.base && soyYo) { campos[`quien/${pid}`] = soyYo; campos[`quienN/${pid}`] = (cur.miasN && cur.miasN[pid]) || 1; }
      });
      await guardarVivo(cur.id, campos);
      if (!cur.base && bRef.current && bRef.current.id === cur.id) { const conBase = { ...bRef.current, base: true }; bRef.current = conBase; setB(conBase); lsSet(VIVO_BORRADOR_KEY, conBase); }
      setSync(sucio.current ? "pendiente" : "ok");
    } catch { sucio.current = true; setSync("pendiente"); }
    finally { subiendo.current = false; }
    // Si se anotó algo mientras subía, se sube de nuevo en seguida
    if (sucio.current && typeof navigator !== "undefined" && navigator.onLine !== false) setTimeout(() => { if (sucio.current && subirRef.current) subirRef.current(); }, 3000);
  }, [guardarVivo]);
  const subirRef = useRef(null);
  subirRef.current = subir;
  useEffect(() => {
    if (paso !== "anotar" && paso !== "cierre") return;
    const t = setInterval(() => { if (sucio.current) subir(); }, 15000);
    const alVolver = () => { if (sucio.current) subir(); };
    window.addEventListener("online", alVolver);
    return () => { clearInterval(t); window.removeEventListener("online", alVolver); };
  }, [paso, subir]);
  const guardarLocal = (nuevo) => { setB(nuevo); bRef.current = nuevo; lsSet(VIVO_BORRADOR_KEY, nuevo); sucio.current = true; };
  const temporizador = useRef(null);
  const setCelda = (pid, h, v) => {
    const cur = bRef.current;
    const row = [...(cur.grid[pid] || Array(18).fill(null))]; row[h] = v;
    guardarLocal({ ...cur, grid: { ...cur.grid, [pid]: row } });
    clearTimeout(temporizador.current);
    temporizador.current = setTimeout(subir, 1200);
  };
  useEffect(() => () => clearTimeout(temporizador.current), []);

  // Salidas agendadas para hoy: si estoy en una, ese grupo viene marcado; las demás se ofrecen con un toque
  const salidasHoy = Object.values(salidas || {}).filter(s => s && s.id && s.date === hoy && jugadoresSalida(s).length > 0);
  const miSalida = yo ? salidasHoy.find(s => jugadoresSalida(s).includes(yo) && rondaSalida(s, yo) !== AMISTOSO) : null;
  const grupoDe = (s) => jugadoresSalida(s).filter(pid => rondaSalida(s, pid) !== AMISTOSO && (pid === yo || !ocupado(pid))).slice(0, MAX_GRUPO);
  const usarSalida = (s) => { tocado.current = true; setSel(grupoDe(s)); setDeSalida(s.id); setAnoto(null); };
  const miSalidaId = miSalida ? miSalida.id : "";
  useEffect(() => {
    if (!miSalida || tocado.current || bRef.current || miVivo) return;
    setSel(grupoDe(miSalida)); setDeSalida(miSalida.id);
  }, [miSalidaId]); // eslint-disable-line react-hooks/exhaustive-deps
  const filasInicio = sel.filter(pid => !anoto || anoto.includes(pid));
  const empezar = () => {
    if (!sel.length || !baseRound) return;
    const soyYo = yo || sel[0];
    if (!filasInicio.length) return;
    const nuevo = { id: "vivo" + Date.now(), date: hoy, sel, baseRound, playerRound: (sug && sug.excepciones) || {}, hcpFed: pideFed ? fedLimpio(sel, fedIni) : {}, anotador: soyYo, soy: soyYo,
      mias: filasInicio, miasN: Object.fromEntries(filasInicio.map(pid => [pid, 1])),
      quien0: Object.fromEntries(sel.map(pid => [pid, filasInicio.includes(pid) ? soyYo : "-"])), quienN0: Object.fromEntries(sel.map(pid => [pid, 1])),
      grid: Object.fromEntries(sel.map(pid => [pid, Array(18).fill(null)])) };
    guardarLocal(nuevo); setPaso("anotar"); setAviso(null);
    setTimeout(subir, 50);
  };
  const descartar = async () => {
    const id = b && b.id;
    const otros = remoto ? anotadoresVivo(remoto).filter(d => d !== soy) : [];
    if (otros.length ? !confirm(`¿Dejar de anotar en este teléfono? La tarjeta sigue: también anota ${juntar(otros.map(nameOf))}.`) : !confirm("¿Descartar esta tarjeta en vivo? Se borra lo anotado.")) return;
    try { localStorage.removeItem(VIVO_BORRADOR_KEY); } catch {}
    setB(null); bRef.current = null; setPaso("grupo");
    if (id && !otros.length) guardarVivo(id, null).catch(() => {});
  };
  // Otros teléfonos pueden estar anotando filas de esta misma tarjeta: esas se leen de lo ya subido
  const remoto = b ? (enVivo || {})[b.id] : null;
  const soy = (b && (b.soy || b.anotador)) || yo || "";
  const mias = b ? (b.mias || b.sel) : [];
  const duenoDe = (pid) => (mias.includes(pid) ? soy : remoto ? duenoVivo(remoto, pid) : "-");
  const filaDe = (pid) => (b ? filaVivo(mias.includes(pid) ? b.grid[pid] : remoto && remoto.grid && remoto.grid[pid]) : filaVivo(null));
  const gridVista = b ? Object.fromEntries(b.sel.map(pid => [pid, filaDe(pid)])) : {};
  const vacios = (pid) => filaDe(pid).map((v, i) => (v === null ? i + 1 : 0)).filter(Boolean);
  const conJuego = b ? b.sel.filter(pid => vacios(pid).length < 18) : [];
  const completas = b ? b.sel.every(pid => vacios(pid).length === 0) : false;
  // Al completarse el último hoyo, pasa solo al paso de enviar (una vez: si vuelven a corregir, no salta de nuevo)
  const eraCompleta = useRef(null);
  const idTarjeta = b ? b.id : null;
  useEffect(() => {
    if (!idTarjeta) { eraCompleta.current = null; return; }
    if (eraCompleta.current === false && completas && paso === "anotar") { setPaso("cierre"); try { window.scrollTo(0, 0); } catch {} }
    eraCompleta.current = completas;
  }, [completas, paso, idTarjeta]);
  const faltanHoyos = b ? b.sel.reduce((a, pid) => a + vacios(pid).length, 0) : 0;
  const faltanMias = mias.reduce((a, pid) => a + vacios(pid).length, 0);
  const variosAnotan = b ? b.sel.some(pid => duenoDe(pid) !== soy) : false;
  // Ya se envió, u otro teléfono tomó alguna de mis filas: este deja de anotarlas
  const firmaRemota = remoto ? JSON.stringify([remoto.quien || null, remoto.quienN || null, remoto.anotador || "", remoto.estado || ""]) : "";
  useEffect(() => {
    const cur = bRef.current;
    if (!cur || !remoto || enviando) return;
    const soltar = (texto) => { try { localStorage.removeItem(VIVO_BORRADOR_KEY); } catch {} setAviso(texto); setB(null); bRef.current = null; setPaso("grupo"); };
    if (remoto.estado === "enviada") { soltar("Esta tarjeta ya fue enviada al administrador."); return; }
    if (!cur.base) return;
    const yoSoy = cur.soy || cur.anotador || "", filas = cur.mias || cur.sel;
    const perdidas = [], reafirmar = [];
    filas.forEach(pid => {
      const d = duenoVivo(remoto, pid);
      if (d === yoSoy) return;
      if (d !== "-" && nVivo(remoto, pid) >= ((cur.miasN && cur.miasN[pid]) || 1)) perdidas.push([pid, d]); else reafirmar.push(pid);
    });
    if (perdidas.length) {
      const quedan = filas.filter(pid => !perdidas.some(x => x[0] === pid));
      const quienes = juntar([...new Set(perdidas.map(x => x[1]))].map(nameOf));
      if (!quedan.length) { soltar(`${quienes} tomó esta tarjeta y sigue anotándola desde su teléfono.`); return; }
      const nuevo = { ...cur, mias: quedan };
      setB(nuevo); bRef.current = nuevo; lsSet(VIVO_BORRADOR_KEY, nuevo);
      setNota(perdidas.length === 1 && perdidas[0][0] === perdidas[0][1] ? `${quienes} ahora anota lo suyo desde su teléfono.` : `${quienes} ahora anota a ${juntar(perdidas.map(x => nameOf(x[0])))} desde su teléfono.`);
    }
    // Mi aviso de que anoto una fila todavía no llegó (se tomó sin señal): se vuelve a subir
    if (reafirmar.length) { sucio.current = true; setTimeout(() => { if (subirRef.current) subirRef.current(); }, 800); }
  }, [firmaRemota]); // eslint-disable-line react-hooks/exhaustive-deps
  // Tomar desde este teléfono la fila de otro jugador de la misma tarjeta
  const anotarle = (pid) => {
    if (!remoto) { setAviso("Todavía no hay señal para ver la tarjeta. Prueba de nuevo en un momento."); return; }
    if (unirseVivo(remoto, soy, [pid], guardarVivo, nameOf)) { const d = leerBorrador(); setB(d); bRef.current = d; sucio.current = true; setTimeout(subir, 50); }
  };
  // Una tarjeta en juego de hoy donde ya estoy: mejor sumarse a esa que abrir otra
  const miVivo = !b && yo ? yaEnVivo.find(v => v.playerIds.includes(yo)) : null;
  const sumarme = (pedir) => { if (unirseVivo(miVivo, yo, pedir, guardarVivo, nameOf)) { const d = leerBorrador(); setB(d); bRef.current = d; setAviso(null); setPaso("anotar"); sucio.current = true; setTimeout(subir, 50); } };
  const roundOf = (pid) => (b && b.playerRound && b.playerRound[pid]) || (b && b.baseRound) || "";

  const enviar = async () => {
    if (!b || !conJuego.length || enviando) return;
    if (fotoObligatoria && !photo) { setAviso("Falta la foto de la tarjeta. Sácale la foto y después toca Enviar al administrador."); try { window.scrollTo(0, 0); } catch {} return; }
    if (!completas && !confirm("Hay hoyos sin anotar. Se envían sin puntos y el administrador verá la tarjeta como incompleta. ¿Enviar igual?")) return;
    setEnviando(true); setAviso(null);
    try {
      const fotoDB = photo ? await compressPhotoForDB(photo) : null;
      const grupos = {};
      conJuego.forEach(pid => { const rn = roundOf(pid); (grupos[rn] = grupos[rn] || []).push(pid); });
      const reqIds = [], entradas = [];
      let i = 0;
      const ahora = new Date().toISOString();
      for (const [rn, pids] of Object.entries(grupos)) {
        const id = `req-${b.id}-${++i}`; // id fijo: si hay que reintentar, reemplaza en vez de duplicar
        const nombres = pids.map(nameOf);
        const incompleta = Object.fromEntries(pids.filter(pid => vacios(pid).length).map(pid => [pid, vacios(pid)]));
        entradas.push({
          id, roundName: rn, date: b.date, playerIds: pids, playerNames: nombres.join(", "), playerId: pids[0], playerName: nombres.join(", "),
          scores: Object.fromEntries(pids.map(pid => [pid, filaDe(pid).map(v => Number(v) || 0)])),
          ...(Object.keys(fedLimpio(pids, b.hcpFed)).length ? { hcpFed: fedLimpio(pids, b.hcpFed) } : {}),
          ...(Object.keys(incompleta).length ? { incompleta } : {}),
          ...(fotoDB ? { photo: fotoDB } : {}), vivo: true, vivoId: b.id, anotador: b.anotador || "",
          submittedAt: ahora, status: "pending",
        });
        reqIds.push(id);
      }
      await enviarSolicitudes(entradas);
      const campos = { estado: "enviada", reqIds, updatedAt: ahora, playerIds: conJuego, roundName: b.baseRound, date: b.date, anotador: b.anotador || "", id: b.id };
      conJuego.forEach(pid => { if (mias.includes(pid)) campos[`grid/${pid}`] = filaParaDB(b.grid[pid]); });
      await guardarVivo(b.id, campos);
      try { localStorage.removeItem(VIVO_BORRADOR_KEY); } catch {}
      setListo(`Tarjeta enviada: ${conJuego.length} ${conJuego.length === 1 ? "jugador" : "jugadores"}. El administrador la revisará.`);
      setB(null); bRef.current = null; setPaso("grupo"); setPhoto(null);
      tocado.current = true; setSel([]); setDeSalida(null); setFedIni({});
    } catch (e) { setAviso(errorGuardar(e)); }
    finally { setEnviando(false); }
  };

  const chipOn = { backgroundColor: "#1a472a", color: "#fff", borderColor: "#1a472a" };
  const estadoSync = sync === "ok" ? ["Guardado y subido", "#1f6f43"] : sync === "subiendo" ? ["Subiendo…", "#374151"] : ["Guardado en el teléfono. Se sube al tener señal.", "#8a6508"];

  return (
    <div style={S.view}>
      <Encabezado titulo="Anotar mientras juego" sub={paso === "grupo" ? "Uno anota por todos, o cada uno anota lo suyo en su teléfono. El resto lo ve en Inicio." : paso === "anotar" ? "Un toque por hoyo. Puedes cerrar la app: lo anotado no se pierde." : "Revisen los resultados y envíen la tarjeta."} />
      {listo && <div style={{ backgroundColor: "#f1f7f2", border: "1px solid #a9cdb5", borderRadius: 10, padding: "14px 18px", marginBottom: 16, textAlign: "center", color: "#065f46", fontWeight: 700, fontSize: 17 }}>✅ {listo}</div>}
      {aviso && <div role="alert" style={{ backgroundColor: "#fef2f2", border: "1px solid #e0b4ae", borderRadius: 10, padding: "11px 16px", marginBottom: 12, color: "#991b1b", fontWeight: 600, fontSize: 15.5 }}>{aviso}</div>}

      {nota && paso !== "grupo" && <div style={{ backgroundColor: "#fbf7ea", border: "1px solid #d9c48f", borderRadius: 10, padding: "10px 14px", marginBottom: 12, color: "#1f2937", fontSize: 15.5 }}>{nota}</div>}
      {paso === "grupo" && miVivo && (
        <div style={{ ...S.card, borderLeft: "4px solid #1a472a" }}>
          <h2 style={{ ...S.cardTitle, margin: "0 0 2px" }}>Ya estás en una tarjeta en juego</h2>
          <div style={{ fontSize: 15.5, color: "#374151" }}><b>{miVivo.roundName}</b> · {juntar(miVivo.playerIds.map(pid => nameOf(pid)))}</div>
          <div style={{ fontSize: 14.5, color: "#374151" }}>No hace falta abrir otra: anota en esa.</div>
          <AccionesVivo v={miVivo} yo={yo} onAbrir={sumarme} />
        </div>
      )}
      {paso === "grupo" && !miVivo && salidasHoy.length > 0 && (
        <div style={{ ...S.card, padding: "12px 14px", backgroundColor: "#f1f3f5", borderColor: "#c9cfd5" }}>
          <div style={{ fontSize: 14.5, fontWeight: 700, color: "#374151", marginBottom: 2 }}>{salidasHoy.length === 1 ? "Salida agendada para hoy" : "Salidas agendadas para hoy"}</div>
          {salidasHoy.map(s => {
            const jug = jugadoresSalida(s), usada = deSalida === s.id && grupoDe(s).length === sel.length && grupoDe(s).every(pid => sel.includes(pid));
            const amist = salidaAmistosa(s), algunos = !amist && jug.some(pid => rondaSalida(s, pid) === AMISTOSO);
            return (
              <div key={s.id} style={{ display: "flex", alignItems: "center", gap: 8, padding: "6px 0" }}>
                <div style={{ flex: 1, minWidth: 0, fontSize: 15.5, color: "#1f2937" }}>
                  <b>{juntar(jug.map(pid => nombreBreve(nameOf(pid), todos)))}</b>
                  {usada && <div style={{ fontSize: 14.5, color: "#1f6f43", fontWeight: 600 }}>✓ Ya está marcado abajo. Puedes cambiarlo.</div>}
                  {amist && <div style={{ fontSize: 14.5, color: "#374151" }}>Amistoso: no se anota para la copa.</div>}
                  {algunos && <div style={{ fontSize: 14.5, color: "#374151" }}>{juntar(jug.filter(pid => rondaSalida(s, pid) === AMISTOSO).map(pid => nombreBreve(nameOf(pid), todos)))} va de amistoso: no se marca.</div>}
                </div>
                {!usada && !amist && grupoDe(s).length > 0 && <button style={{ ...S.btn, ...S.btnS, padding: "8px 14px", minHeight: 44, whiteSpace: "normal" }} onClick={() => usarSalida(s)}>Usar este grupo</button>}
              </div>
            );
          })}
        </div>
      )}
      {paso === "grupo" && (
        <>
          <div style={S.card}>
            <Banda accion={<b style={{ fontSize: 16, color: "#1a472a", whiteSpace: "nowrap" }}>{sel.length} de {MAX_GRUPO}</b>}>¿Quiénes juegan?</Banda>
            <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
              {[...players].sort((a, c) => a.name.localeCompare(c.name, "es")).map(p => {
                const on = sel.includes(p.id), no = !on && (sel.length >= MAX_GRUPO || ocupado(p.id));
                return (
                  <button key={p.id} disabled={no} aria-pressed={on} style={{ ...S.chip, fontSize: 15.5, padding: "8px 12px", ...(on ? chipOn : {}), opacity: no ? 0.7 : 1 }}
                    onClick={() => { tocado.current = true; setSel(s => (on ? s.filter(x => x !== p.id) : [...s, p.id])); }}>{nombreBreve(p.name, todos)}{ocupado(p.id) && !on ? " (ya en juego)" : ""}</button>
                );
              })}
            </div>
          </div>
          <div style={S.card}>
            <Banda>Ronda</Banda>
            {sug && sug.base ? (
              <div style={{ fontSize: 16 }}>
                <b>{sug.base}</b> · {fechaLarga(hoy)}
                {(sug.notas || []).map(n => (
                  <div key={n.pid} style={{ fontSize: 15.5, color: "#374151", marginTop: 4 }}>
                    {n.tipo === "verano" ? `${nameOf(n.pid)} va en su ${n.a}.` : n.tipo === "veranoLleno" ? `${nameOf(n.pid)} ya jugó las ${VERANO_RONDAS.length} fechas del Abierto: el administrador decide.` : n.tipo === "movido" ? `${nameOf(n.pid)} ya jugó la ${sug.base}: va como ${n.a}.` : n.tipo === "adicMes" ? `${nameOf(n.pid)} ya jugó la ${sug.base} y su adicional de este mes: el administrador decide.` : `${nameOf(n.pid)} ya jugó la ${sug.base} y no le quedan adicionales: el administrador decide.`}
                  </div>
                ))}
              </div>
            ) : (
              <select aria-label="Ronda" style={{ ...S.input, backgroundColor: "#fff" }} value={rondaManual} onChange={e => setRondaManual(e.target.value)}>
                <option value="">Elegir ronda…</option>
                {nombresAnio.map(rn => <option key={rn} value={rn}>{rn}</option>)}
              </select>
            )}
          </div>
          {sel.length > 1 && (
            <div style={S.card}>
              <Banda>¿Quién anota?</Banda>
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                <button aria-pressed={filasInicio.length === sel.length} style={{ ...S.btn, ...(filasInicio.length === sel.length ? S.btnP : S.btnS), flex: "1 1 150px", whiteSpace: "normal" }} onClick={() => setAnoto(null)}>Yo anoto por todos</button>
                {yo && sel.includes(yo) && <button aria-pressed={filasInicio.length === 1 && filasInicio[0] === yo} style={{ ...S.btn, ...(filasInicio.length === 1 && filasInicio[0] === yo ? S.btnP : S.btnS), flex: "1 1 150px", whiteSpace: "normal" }} onClick={() => setAnoto([yo])}>Cada uno anota lo suyo</button>}
              </div>
              <div style={{ fontSize: 15.5, color: "#374151", margin: "12px 0 6px" }}>O marca a quién le anotas tú:</div>
              <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                {sel.map(pid => {
                  const on = filasInicio.includes(pid);
                  return <button key={pid} aria-pressed={on} aria-label={`Anotarle a ${nameOf(pid)}`} style={{ ...S.chip, fontSize: 15.5, padding: "8px 12px", ...(on ? chipOn : {}) }}
                    onClick={() => setAnoto(on ? filasInicio.filter(x => x !== pid) : [...filasInicio, pid])}>{on ? "✓ " : ""}{nombreBreve(nameOf(pid), todos)}</button>;
                })}
              </div>
              <div style={{ fontSize: 14.5, color: "#374151", marginTop: 8 }}>
                {!filasInicio.length ? "Marca al menos a un jugador."
                  : filasInicio.length === sel.length ? "Tú anotas los golpes de todo el grupo."
                  : `${juntar(sel.filter(pid => !filasInicio.includes(pid)).map(pid => nombreBreve(nameOf(pid), todos)))} ${sel.length - filasInicio.length === 1 ? "anota" : "anotan"} lo suyo: abre la app en su teléfono y toca “Anotar lo mío” en Inicio.`}
              </div>
            </div>
          )}
          {pideFed && sel.length > 0 && <PreguntaHcpFed sel={sel} nameOf={(pid) => nombreBreve(nameOf(pid), todos)} hcpApp={hcpApp} valores={fedIni} setValor={(pid, v) => setFedIni(h => ({ ...h, [pid]: v }))} />}
          {sel.length > 0 && sel.length < MIN_GRUPO_VALIDO && (
            <div style={{ backgroundColor: "#fbf7ea", border: "1px solid #d9c48f", borderRadius: 10, padding: "10px 14px", marginBottom: 12, color: "#1f2937", fontSize: 15.5 }}>
              <b>Van {sel.length === 1 ? "1 jugador" : `${sel.length} jugadores`}.</b> El reglamento pide al menos {MIN_GRUPO_VALIDO} jugadores Grosspi presentes para que la tarjeta valga. Puedes seguir igual; lo revisa el administrador.
            </div>
          )}
          <StepNav onBack={volver} onNext={empezar} nextDisabled={!sel.length || !baseRound || !filasInicio.length} nextLabel="Empezar a anotar" />
        </>
      )}

      {paso === "anotar" && b && (
        <>
          {b.date < hoy && (
            <div style={{ ...S.card, backgroundColor: "#fbf7ea", borderColor: "#d9c48f", fontSize: 15.5, color: "#1f2937" }}>
              <b>Esta tarjeta es del {fechaLarga(b.date)} y no se envió.</b> Revísala, termínala y envíala al administrador; o descártala si ya no sirve.
            </div>
          )}
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, flexWrap: "wrap", marginBottom: 8 }}>
            <div style={{ fontSize: 15.5 }}><b>{b.baseRound}</b> · {fechaLarga(b.date)}</div>
            <div aria-live="polite" style={{ fontSize: 14.5, fontWeight: 600, color: estadoSync[1] }}>{estadoSync[0]}</div>
          </div>
          <div style={S.card}>
            <TecladoTarjeta key={mias.join("+")} sel={mias} grid={b.grid} onSet={setCelda} nameOf={nameOf} etiqueta={(pid) => (roundOf(pid) !== b.baseRound ? chipRonda(roundOf(pid)) : null)}
              resumen={<ResumenTarjeta sel={b.sel} grid={gridVista} nameOf={nameOf} hcpDe={hcpDe} hcpApp={hcpApp} />}
              onListo={() => { if (conJuego.length) { setPaso("cierre"); window.scrollTo(0, 0); } }}
              listoLabel={completas ? "Terminar la ronda →" : !conJuego.length ? "Anota el primer hoyo" : variosAnotan && !faltanMias ? `Terminar (al grupo le faltan ${faltanHoyos})` : `Terminar (faltan ${faltanHoyos})`} listoActivo={completas} ordenInicial="hoyo" />
          </div>
          {b.sel.length > 1 && (
            <div style={{ ...S.card, padding: "12px 14px" }}>
              <Banda px={14} py={12} mb={0}>Quién anota a quién</Banda>
              {b.sel.map((pid, iP) => {
                const d = duenoDe(pid), mia = mias.includes(pid);
                return (
                  <div key={pid} style={{ display: "flex", alignItems: "center", gap: 8, padding: "8px 0", borderTop: iP ? "1px solid #d9dee3" : "none" }}>
                    <div style={{ flex: 1, minWidth: 0, fontSize: 15.5 }}>
                      <b>{nameOf(pid)}</b>
                      <div style={{ fontSize: 14.5, color: d === "-" ? "#8a6508" : "#374151", fontWeight: d === "-" ? 600 : 400 }}>{mia ? (pid === soy ? "Anotas lo tuyo" : "Le anotas tú") : d === "-" ? "Nadie le anota todavía" : d === pid ? "Anota lo suyo en su teléfono" : `Le anota ${nombreBreve(nameOf(d), todos)}`}</div>
                    </div>
                    {!mia && <button style={{ ...S.btn, ...S.btnS, padding: "8px 14px", minHeight: 44 }} onClick={() => anotarle(pid)}>Anotarle yo</button>}
                  </div>
                );
              })}
            </div>
          )}
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <button style={{ ...S.btn, ...S.btnS, flex: "1 1 200px", whiteSpace: "normal" }} onClick={volver}>Ver el resto de la app</button>
            <button style={{ ...S.btn, ...S.btnS, color: "#9b2c2c", borderColor: "#e0b4ae" }} onClick={descartar}>Descartar</button>
          </div>
          <div style={{ fontSize: 14.5, color: "#374151", marginTop: 6 }}>Lo anotado queda guardado. Para seguir, vuelve a “Tarjeta”.</div>
        </>
      )}

      {paso === "cierre" && b && (
        <>
          <div style={S.card}>
            <Banda>Último paso: enviar la tarjeta</Banda>
            {fotoObligatoria && !photo ? (
              <>
                <div style={{ fontSize: 15.5, color: "#374151", marginBottom: 8 }}>Revisen los resultados. Primero va la <b>foto de la tarjeta firmada por dos jugadores</b>; después se envía. Mientras no se envíe, la tarjeta <b>no cuenta</b>.</div>
                <label style={{ ...S.btn, ...S.btnP, display: "flex", alignItems: "center", justifyContent: "center", width: "100%", minHeight: 54, fontSize: 18, marginBottom: 6, cursor: "pointer", boxSizing: "border-box" }}>
                  Sacar la foto de la tarjeta
                  <input type="file" accept="image/*" style={{ display: "none" }} onChange={async e => { const f = e.target.files[0]; if (f && f.type && f.type.startsWith("image/")) { setPhoto(await compressPhoto(f)); setAviso(null); } }} />
                </label>
              </>
            ) : (
              <>
                <div style={{ fontSize: 15.5, color: "#374151", marginBottom: 8 }}>Revisen los resultados y toca <b>Enviar al administrador</b>. Mientras no se envíe, la tarjeta <b>no cuenta</b>.</div>
                <button disabled={enviando} style={{ ...S.btn, ...S.btnP, width: "100%", minHeight: 54, fontSize: 18, marginBottom: 6 }} onClick={enviar}>{enviando ? "Enviando…" : "Enviar al administrador"}</button>
                {fotoObligatoria ? <div style={{ fontSize: 14.5, color: "#1f6f43", fontWeight: 600, marginBottom: 6 }}>La foto ya está puesta.</div>
                  : <div style={{ fontSize: 14.5, color: "#374151", marginBottom: 6 }}>Si tienen la foto de la tarjeta, agréguenla más abajo antes de enviar.</div>}
              </>
            )}
            {!completas && (
              <div role="alert" style={{ padding: "10px 12px", borderRadius: 8, backgroundColor: "#fbf7ea", border: "1px solid #d9c48f", fontSize: 15.5, color: "#1f2937", margin: "6px 0" }}>
                <b>Hay hoyos sin anotar.</b> Si se envía así, esos hoyos van sin puntos y el administrador verá la tarjeta como incompleta.
                {b.sel.filter(pid => vacios(pid).length).map(pid => (
                  <div key={pid} style={{ marginTop: 4 }}>{vacios(pid).length === 18 ? `${nameOf(pid)} no tiene hoyos anotados: no se envía.` : `A ${nameOf(pid)} le faltan ${vacios(pid).length}: ${listaHoyos(vacios(pid))}.${mias.includes(pid) ? "" : duenoDe(pid) === "-" ? " Nadie le está anotando." : duenoDe(pid) === pid ? " Los anota en su teléfono: espera a que termine." : ` Los anota ${nombreBreve(nameOf(duenoDe(pid)), todos)}: espera a que termine.`}`}</div>
                ))}
              </div>
            )}
            {conJuego.map(pid => {
              const r = picadoResult(filaDe(pid), hcpDe(pid) ?? 0), suyo = duenoDe(pid) === pid;
              return (
                <div key={pid} style={{ display: "flex", alignItems: "center", gap: 10, padding: "10px 0", borderTop: "1px solid #d9dee3" }}>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontWeight: 700, fontSize: 16.5 }}>{nameOf(pid)}</div>
                    <div style={{ fontSize: 15.5, color: "#1f2937" }}>{r.ida} + {r.vuelta} = <b>{r.strokes}</b> golpes · <b style={{ color: "#1f2933" }}>{r.net} pts</b></div>
                    <div style={{ fontSize: 14.5, color: "#374151" }}>{roundOf(pid)}</div>
                  </div>
                  {suyo && soy !== pid && <div style={{ fontSize: 14.5, fontWeight: 700, color: "#1f6f43", textAlign: "right" }}>Anotó lo suyo</div>}
                </div>
              );
            })}
          </div>
          <div style={S.card}>
            <Banda>Foto de la tarjeta <span style={{ fontWeight: 600, fontSize: 14.5, color: "#374151" }}>{fotoObligatoria ? "· necesaria para enviar" : "· opcional, recomendada"}</span></Banda>
            {photo ? (
              <div style={{ textAlign: "center" }}>
                <img src={photo} alt="Tarjeta" style={{ maxWidth: "100%", maxHeight: 260, borderRadius: 10, border: "1px solid #d5dae0" }} />
                <div><button style={{ ...S.btn, ...S.btnS, marginTop: 10 }} onClick={() => setPhoto(null)}>Quitar foto</button></div>
              </div>
            ) : (
              <label style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 8, padding: "16px 12px", borderRadius: 10, border: "2px dashed #c4cbd2", backgroundColor: "#f1f3f5", cursor: "pointer", fontSize: 16, fontWeight: 600, color: "#1a472a" }}>
                Sacar o elegir una foto
                <input type="file" accept="image/*" style={{ display: "none" }} onChange={async e => { const f = e.target.files[0]; if (f && f.type && f.type.startsWith("image/")) { setPhoto(await compressPhoto(f)); setAviso(null); } }} />
              </label>
            )}
            <div style={{ fontSize: 14.5, color: "#374151", marginTop: 8 }}>{fotoObligatoria ? "El reglamento pide la tarjeta firmada por dos jugadores: es lo que revisa el administrador." : "La foto es el respaldo del administrador si hay alguna duda."}</div>
          </div>
          <StepNav onBack={() => setPaso("anotar")} onNext={enviar} nextDisabled={enviando} nextLabel={enviando ? "Enviando…" : "Enviar al administrador"} />
        </>
      )}
    </div>
  );
}

// Novedades desde la última visita: tarjetas cargadas después de la vez anterior que se abrió la app
// en este teléfono. La fecha de la visita anterior se lee una sola vez por carga de la app.
const VISTO_KEY = "grosspi:visto";
let _visitaAnterior;
function visitaAnterior() {
  if (typeof window === "undefined") return null;
  if (_visitaAnterior === undefined) {
    _visitaAnterior = lsGet(VISTO_KEY, null);
    lsSet(VISTO_KEY, new Date().toISOString());
  }
  return _visitaAnterior;
}

function Novedades({ rounds, rankings, movimiento, nav }) {
  const [desde] = useState(visitaAnterior);
  const [oculto, setOculto] = useState(false);
  if (!desde || oculto) return null;
  const nuevas = rounds.map(r => ({
    r, n: Object.values(r.scores_log || {}).filter(l => l && l.loadedAt && l.loadedAt > desde).length,
    ult: Object.values(r.scores_log || {}).map(l => (l && l.loadedAt) || "").sort().pop() || "",
  })).filter(x => x.n > 0).sort((a, b) => (a.ult < b.ult ? 1 : -1));
  if (!nuevas.length) return null;
  const yo = lsGet(YO_KEY, null);
  const pos = yo ? rankings.filter(p => p.tarjetas > 0).findIndex(p => p.id === yo) + 1 : 0;
  const mov = yo && movimiento ? movimiento.m[yo] : 0;
  const total = nuevas.reduce((a, x) => a + x.n, 0);
  const donde = nuevas.length === 1 ? nuevas[0].r.name : `${nuevas.length} fechas`;
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 4, margin: "-8px 0 14px", maxWidth: 560 }}>
      <button onClick={() => nuevas.length === 1 ? nav("round-detail", { rid: nuevas[0].r.id }) : nav("ranking")}
        style={{ display: "inline-flex", alignItems: "center", gap: 8, padding: "7px 10px 7px 12px", minHeight: 44, borderRadius: 12, flex: "0 1 auto", minWidth: 0,
          border: "1px solid #c9cfd5", backgroundColor: "#fff", color: "#374151", fontSize: 14.5, cursor: "pointer", textAlign: "left", lineHeight: 1.3 }}>
        <span style={{ width: 9, height: 9, borderRadius: "50%", backgroundColor: "#a8322d", flexShrink: 0 }} />
        <span>
          <b style={{ color: "#16202b" }}>Nuevo desde tu última visita:</b> {total} {total === 1 ? "tarjeta cargada" : "tarjetas cargadas"} en {donde}
          {pos > 0 && mov ? <> · {mov > 0 ? "subiste" : "bajaste"} {Math.abs(mov)} {Math.abs(mov) === 1 ? "puesto" : "puestos"}, vas {pos}°</> : null}
        </span>
        <span style={{ color: "#374151", display: "flex" }}><Icono n="chevron" size={16} sw={2.2} /></span>
      </button>
      <button onClick={() => setOculto(true)} aria-label="Ocultar novedades"
        style={{ minWidth: 40, minHeight: 44, border: "none", backgroundColor: "transparent", color: "#374151", fontSize: 18, cursor: "pointer" }}>✕</button>
    </div>
  );
}

function Dashboard({mensajes, yoApp, rankings, rounds, nav, annual, players, year, hcp2026, isAdmin, palmares, picado, pendingIndex, movimiento, salidas, enVivo, guardarSalida, guardarVivo, allRounds, objeciones, temporadas, saveTemporada}) {
  const top5 = rankings.slice(0,5);
  const sortedRounds = [...rounds].sort((a,b) => new Date(b.date)-new Date(a.date));
  const months = year === 2025
    ? ordenarRondas([...new Set(['Mar','Abr','May','Jun','Jul','Ago','Sep','Oct','Nov','Dic', ...rankings.flatMap(p => Object.keys(p.netByMonth || {}))])])
    : null;
  // For 2026+, get month labels from rankings' netByMonth keys
  const dynamicMonths = year !== 2025 ? ordenarRondas([...new Set(rankings.flatMap(p => Object.keys(p.netByMonth)))]) : [];
  const clima = usePronostico();
  const hcpVivo = useCallback((pid, fecha) => (hcp2026 ? calcDynamicHcp(pid, "__after__" + fecha, allRounds || rounds, players, hcp2026) : null), [hcp2026, allRounds, rounds, players]);

  return (
    <div style={S.view}>
      <Encabezado titulo={nombreCampeonato(year)} sub={esVerano(year) ? `Amistoso de verano · no cuenta para la Copa ${year} · Mejores ${mejoresAnio(year)} tarjetas de ${rondasAnio(year).length}` : `Stableford Neto · Mejores ${mejoresAnio(year)} Tarjetas · Las Lomas de La Dehesa`} />
      <AvisoPicado ed={picado?.[year]} year={year} nav={nav} />
      {isAdmin && saveTemporada && <AjusteFechasVerano temporadas={temporadas} saveTemporada={saveTemporada} enInicio />}
      <Novedades rounds={rounds} rankings={rankings} movimiento={movimiento} nav={nav} />
      <MensajesInicio mensajes={mensajes} yo={yoApp} />
      <TarjetasPorEnviar players={players} />
      {isAdmin && <ObjecionesAdmin objeciones={objeciones} players={players} rounds={allRounds || rounds} nav={nav} />}
      <EnVivoInicio enVivo={enVivo} players={players} guardarVivo={guardarVivo} nav={nav} hcpDe={hcpVivo} isAdmin={isAdmin} />

      <MiTemporada rankings={rankings} year={year} players={players} nav={nav} isAdmin={isAdmin} hcpData={hcp2026} pendingIndex={pendingIndex} rounds={rounds} />
      <SalidasInicio salidas={salidas} players={players} guardarSalida={guardarSalida} isAdmin={isAdmin} clima={clima} year={year} />

      {year >= 2027 && !temporadaDe(year) && (
        <div style={{...S.card,borderLeft:"4px solid #b7791f",backgroundColor:"#fffbeb",fontSize:13,color:"#92400e"}}>
          <b>Temporada {year} sin configurar.</b> Mientras no se abra, los HCP iniciales parten en 20.
          {isAdmin ? <> Ábrela en <button style={{...S.link,fontSize:13,padding:0}} onClick={()=>nav("settings")}>Config → Temporadas</button>.</> : " El admin debe abrirla."}
        </div>
      )}
      {rounds.length === 0 && year >= 2026 && (
        <div style={{...S.card,textAlign:"center",padding:40}}>
          <div style={{fontSize:48,marginBottom:12}}>⛳</div>
          <h2 style={{color:"#1a472a",margin:"0 0 8px"}}>{esVerano(year) ? "El Abierto de Verano aún no tiene tarjetas" : `Campeonato ${year} aún sin rondas`}</h2>
          <p style={{color:"#374151",fontSize:14,marginBottom:16}}>Sube la foto de una tarjeta o ingresa los golpes para empezar.</p>
          <div style={{display:"flex",gap:8,justifyContent:"center",flexWrap:"wrap"}}>
            {isAdmin && <button style={{...S.btn,...S.btnP}} onClick={()=>nav("manual")}>📝 Cargar Ronda</button>}
          </div>
        </div>
      )}

      {/* Ranking compacto (celular) */}
      <div style={{...S.card,padding:"10px 12px"}} className="solo-movil">
        <Banda px={12} py={10} mb={4} accion={<button style={{...S.link,padding:"6px 0 6px 6px",minHeight:40,whiteSpace:"nowrap"}} onClick={()=>nav("ranking")}>Ver todos →</button>}>{esVerano(year) ? "Ranking del Abierto" : `Ranking ${year}`}</Banda>
        <RankingCompacto rankings={rankings} nav={nav} year={year} limite={10} hcpData={hcp2026} movimiento={movimiento} />
      </div>

      {/* Ranking */}
      <div style={S.card} className="solo-escritorio">
        <Banda sub={<>{rankings.some(p=>p.tarjetas>=mejoresAnio(year))
                ? `Suma de mejores ${mejoresAnio(year)} tarjetas · jugadores con menos de ${mejoresAnio(year)} suman todas`
                : `Suma de todas las tarjetas jugadas (aún no hay jugadores con ${mejoresAnio(year)}+)`}</>} accion={<button style={{...S.link,whiteSpace:"nowrap"}} onClick={()=>nav("players")}>Ver todos →</button>}>{esVerano(year) ? "Ranking del Abierto de Verano" : `Ranking Campeonato ${year}`}</Banda>
        <div style={S.tblWrap}>
          <table style={S.tbl}><thead><tr>
            <th style={{...S.th,...FIJA_1,backgroundColor:"#fff"}}>#</th><th style={{...S.th,...FIJA_2,textAlign:"left",backgroundColor:"#fff"}}>Jugador</th>
            <th style={{...S.th,color:"#8a6508"}} title="HCP actual (última ronda jugada)">HCP ★</th>
            <th style={S.th}>Tarj.</th>
            {(months || dynamicMonths).map(m => <th key={m} title={m} style={{...S.th,fontSize:10,minWidth:34}}>{rondaCorta(m)}</th>)}
            <th style={{...S.th,borderLeft:"2px solid #d1d5db"}}>PTS</th><th style={S.th}>Prom</th>
          </tr></thead>
          <tbody>
            {rankings.map((p,i) => {
              const colMonths = months || dynamicMonths;
              const displayHcp = p.currentHcp ?? (year >= 2026 ? (hcp2026[p.id]?.inicial ?? p.handicap) : p.handicap);
              return (
                <tr key={p.id} style={{...S.tr,cursor:"pointer"}} onClick={()=>nav("player-detail",{pid:p.id})}>
                  <td style={{...S.td,...FIJA_1,backgroundColor:"#fff"}}><span style={{...S.rank,...(i<3?S["rank"+i]:{})}}>
                    {i<3 ? <Medalla i={i} /> : i+1}
                  </span></td>
                  <td style={{...S.td,...FIJA_2,textAlign:"left",fontWeight:600,whiteSpace:"nowrap",backgroundColor:"#fff"}}>{p.name}</td>
                  <td style={{...S.td,fontWeight:700,color:"#8a6508"}}>{displayHcp}</td>
                  <td style={S.td}>{p.tarjetas}</td>
                  {colMonths.map(m => {
                    const val = p.netByMonth?.[m];
                    const isBest7 = val && (p.best7NetLabels ? p.best7NetLabels.has(m) : p.best7Net.includes(val));
                    return <td key={m} style={{...S.td,fontSize:11,color:val?(isBest7?"#1a472a":"#374151"):"#d5dae0",fontWeight:isBest7?700:400,backgroundColor:isBest7?"#f1f3f5":"transparent"}}>{val||"-"}</td>;
                  })}
                  <td style={{...S.td,fontWeight:800,color:"#1f2933",fontSize:15,borderLeft:"2px solid #d1d5db"}}>{p.totalNet}</td>
                  <td style={{...S.td,fontWeight:600,color:"#374151"}}>{p.avgNet?.toFixed(1)}</td>
                </tr>
              );
            })}
          </tbody></table>
        </div>
        <div style={{fontSize:11,color:"#374151",marginTop:8}}>★ HCP actual = calculado con la última ronda jugada (36 - pts gross)</div>
      </div>

      {/* Recent Rounds */}
      <div style={S.card}>
        <Banda mb={4} accion={<button style={{...S.link,padding:"6px 0 6px 6px",minHeight:40,whiteSpace:"nowrap"}} onClick={()=>nav("rounds")}>Ver todas →</button>}>Rondas</Banda>
        {sortedRounds.slice(0,5).map(r => {
          const n = r.scores ? Object.keys(r.scores).length : 0;
          return (
            <div key={r.id} style={S.roundRow} onClick={()=>nav("round-detail",{rid:r.id})}>
              <div><div style={{fontWeight:600,color:"#1a472a"}}>{r.name}</div>
              <div style={{fontSize:12,color:"#374151"}}>{r.date ? fechaLocal(r.date).toLocaleDateString("es-CL",{day:"numeric",month:"long"}) : ""}</div></div>
              <div style={{fontSize:13,color:"#374151",display:"flex",alignItems:"center",gap:4,whiteSpace:"nowrap"}}>{cuantosJugaron(r, n, players, year)} <Icono n="chevron" size={20} sw={2.2} /></div>
            </div>
          );
        })}
      </div>
      <Palmares filas={palmares || []} />
    </div>
  );
}

// ======== ROUNDS ========
function Rounds({rounds, players, nav, year, hcp2026, isAdmin, saveRounds, allRounds}) {
  const sorted = [...rounds].sort((a,b) => new Date(a.date) - new Date(b.date));
  // Helper to get HCP for a player in a round
  const getHcp = (pid, r) => {
    if (year >= 2026) {
      const rIdx = sorted.indexOf(r);
      return calcDynamicHcp(pid, r.id, sorted, players, hcp2026);
    }
    const p = players.find(x=>x.id===pid);
    return p?.handicap || 18;
  };

  const handleDelete = (e, rid) => {
    e.stopPropagation();
    const r = rounds.find(x => x.id === rid);
    if (!confirm(`¿Eliminar la ronda "${r?.name}"? Esta acción no se puede deshacer.`)) return;
    saveRounds(allRounds.filter(x => x.id !== rid));
  };

  return (
    <div style={S.view}>
      <Encabezado titulo={`Rondas ${year}`} sub={sorted.length ? `${sorted.length} ${sorted.length === 1 ? "fecha jugada" : "fechas jugadas"}. Toca una para ver los resultados.` : ""} />
      {[...sorted].reverse().map(r => {
        const n = r.scores ? Object.keys(r.scores).length : 0;
        // Find top scorer
        let topName="", topPts=0;
        if (r.scores) {
          Object.entries(r.scores).forEach(([pid,holes]) => {
            const p = players.find(x=>x.id===pid);
            if (!p) return;
            let pts = 0;
            holes.forEach((s,i) => { pts += stablefordNet(s, COURSE.pars[i], getHcp(pid, r), COURSE.handicapIndex[i]); });
            if (pts > topPts) { topPts = pts; topName = p.name; }
          });
        }
        return (
          <div key={r.id} role="button" tabIndex={0} style={{...S.roundCard, alignItems:"center"}} onClick={()=>nav("round-detail",{rid:r.id})}
            onKeyDown={e => { if (e.key === "Enter") nav("round-detail",{rid:r.id}); }}>
            <div style={{flex:1}}>
              <div style={{fontWeight:800,fontSize:19,color:"#111827"}}>{r.name}</div>
              <div style={{fontSize:12,color:"#374151",marginTop:2}}>{r.date ? fechaLocal(r.date).toLocaleDateString("es-CL",{weekday:"long",day:"numeric",month:"long"}) : ""}</div>
              <div style={{fontSize:12,color:"#374151",marginTop:4}}>{topName ? <span style={{color:"#16202b"}}>Ganó <b>{topName}</b> · {topPts} pts neto</span> : null}<div style={{marginTop:2}}>{cuantosJugaron(r, n, players, year)}</div></div>
            </div>
            <div style={{display:"flex",alignItems:"center",gap:8}}>
              {isAdmin && (
                <button
                  onClick={(e) => handleDelete(e, r.id)}
                  aria-label={`Eliminar ${r.name}`}
                  style={{minWidth:44,minHeight:44,padding:"6px 10px",borderRadius:10,border:"1px solid #d4a09a",backgroundColor:"#fff",color:"#9b2c2c",fontSize:16,cursor:"pointer",fontWeight:600,flexShrink:0}}
                >
                  🗑️
                </button>
              )}
              <span style={{color:"#374151",display:"flex"}}><Icono n="chevron" size={22} sw={2.2} /></span>
            </div>
          </div>
        );
      })}
    </div>
  );
}

// Qué significa cada color de los golpes (mismos tonos de scoreColor)
// Notación de la tarjeta de golf: círculo = birdie, círculo relleno = eagle o mejor,
// cuadrado = bogey, cuadrado relleno = doble bogey o más. El par va sin marca.
function MarcaGolpe({ s, par, size = 18 }) {
  const n = parseInt(s) || 0;
  if (!n) return "–";
  const d = n - par;
  if (d === 0) return n;
  const c = scoreColor(n, par);
  const lleno = d <= -2 || d >= 2;
  return (
    <span style={{ display: "inline-flex", alignItems: "center", justifyContent: "center", width: size, height: size, boxSizing: "border-box", verticalAlign: "middle",
      borderRadius: d < 0 ? "50%" : 3, border: `1.5px solid ${c}`, backgroundColor: lleno ? c : "transparent", color: lleno ? "#fff" : c,
      lineHeight: 1, fontSize: n >= 10 ? 11 : 14 }}>{n}</span>
  );
}

function LeyendaGolpes() {
  const m = (c, redondo, lleno) => ({ width: 15, height: 15, boxSizing: "border-box", flexShrink: 0, borderRadius: redondo ? "50%" : 2, border: `1.5px solid ${c}`, backgroundColor: lleno ? c : "transparent" });
  const items = [["Eagle o mejor", m("#8a6508", true, true)], ["Birdie", m("#1f6f43", true, false)], ["Bogey", m("#2f5f9e", false, false)], ["Doble bogey o más", m("#9b2c2c", false, true)]];
  return (
    <div className="denso" style={{ display: "flex", flexWrap: "wrap", gap: "4px 14px", fontSize: 14, color: "#374151", padding: "8px 2px 0" }}>
      {items.map(([l, st]) => (
        <span key={l} style={{ display: "inline-flex", alignItems: "center", gap: 5 }}><span style={st} />{l}</span>
      ))}
      <span>Sin marca: par</span>
    </div>
  );
}

// Círculo con las iniciales del jugador. Es un apoyo visual: el nombre completo va siempre al lado.
// El tono sale del número del jugador, así los que comparten iniciales quedan con tonos distintos.
function iniciales(name = "") {
  const p = String(name).trim().split(/\s+/).filter(Boolean);
  if (!p.length) return "?";
  return (p[0].charAt(0) + (p.length > 1 ? p[p.length - 1].charAt(0) : "")).toUpperCase();
}
// Nombre del jugador: en computador va en una línea; en celular, nombre arriba y apellido abajo
// en negrita (clases .nom-2l), para que no se corte y quepa el círculo de iniciales.
function NombreJugador({ name }) {
  const p = String(name || "").trim().split(/\s+/).filter(Boolean);
  const ape = p.length > 1 ? p.pop() : "";
  return (
    <div className="nom-2l" style={{ fontWeight: 700, fontSize: 16.5, minWidth: 0 }}>
      <span className="nom-pila">{p.join(" ")}</span>{ape ? <> <span className="nom-ape">{ape}</span></> : null}
    </div>
  );
}

function Iniciales({ name, size = 34, className }) {
  return (
    <span aria-hidden="true" className={`denso${className ? " " + className : ""}`} style={{ display: "inline-flex", alignItems: "center", justifyContent: "center", flexShrink: 0,
      width: size, height: size, borderRadius: "50%", backgroundColor: "#566272", color: "#fff",
      fontSize: Math.round(size * 0.4), fontWeight: 700, letterSpacing: "0.02em", lineHeight: 1 }}>{iniciales(name)}</span>
  );
}

// Tarjeta hoyo a hoyo en dos bloques (ida y vuelta), como la tarjeta física: con 9 columnas la
// letra queda legible en el celular y no hay que deslizar hacia el lado.
// golpes: 18 valores · puntos: 18 puntos netos (opcional) · editar: (hoyo, valor) => void (sólo admin)
function TarjetaHoyos({ golpes, puntos, editar }) {
  const num = (v) => parseInt(v) || 0;
  const lab = { padding: "6px 5px", textAlign: "left", fontSize: 13, fontWeight: 700, color: "#374151", whiteSpace: "nowrap", overflow: "hidden" };
  const cel = { padding: "6px 0", textAlign: "center", fontSize: 16 };
  const bloque = (desde) => {
    const g = golpes.slice(desde, desde + 9);
    const pars = COURSE.pars.slice(desde, desde + 9);
    return (
      <table style={{ width: "100%", borderCollapse: "collapse", tableLayout: "fixed", backgroundColor: "#fff", border: "1px solid #c9cfd5" }}>
        <colgroup><col style={{ width: "20%" }} />{pars.map((_, i) => <col key={i} />)}<col style={{ width: "13%" }} /></colgroup>
        <tbody>
          <tr style={{ backgroundColor: "#3b4552", color: "#fff" }}>
            <td style={{ ...lab, color: "#fff" }}>{desde ? "Vuelta" : "Ida"}</td>
            {pars.map((_, i) => <td key={i} style={{ ...cel, fontSize: 14, fontWeight: 700 }}>{desde + i + 1}</td>)}
            <td style={{ ...cel, fontSize: 12, fontWeight: 700 }}>Total</td>
          </tr>
          <tr style={{ backgroundColor: "#e9ecef" }}>
            <td style={lab}>Par</td>
            {pars.map((p, i) => <td key={i} style={{ ...cel, fontSize: 14, color: "#374151" }}>{p}</td>)}
            <td style={{ ...cel, fontSize: 14, color: "#374151" }}>{pars.reduce((a, b) => a + b, 0)}</td>
          </tr>
          <tr>
            <td style={lab}>Golpes</td>
            {g.map((s, i) => {
              const color = scoreColor(num(s), pars[i]);
              return (
                <td key={i} style={{ ...cel, padding: editar ? "3px 1px" : cel.padding, fontWeight: 800, color }}>
                  {editar ? (
                    <input type="number" inputMode="numeric" min="1" max="15" value={s || ""} aria-label={`Golpes del hoyo ${desde + i + 1}`}
                      onClick={ev => ev.stopPropagation()}
                      onChange={ev => { ev.stopPropagation(); editar(desde + i, ev.target.value); }}
                      style={{ width: "100%", minWidth: 0, textAlign: "center", fontWeight: 800, padding: "6px 0", border: "1px solid #1a472a", borderRadius: 4, color, backgroundColor: "#fff" }} />
                  ) : <MarcaGolpe s={s} par={pars[i]} />}
                </td>
              );
            })}
            <td style={{ ...cel, fontWeight: 800 }}>{g.reduce((a, v) => a + num(v), 0)}</td>
          </tr>
          {puntos && (
            <tr style={{ borderTop: "1px solid #d5dae0" }}>
              <td style={lab}>Neto</td>
              {puntos.slice(desde, desde + 9).map((n, i) => <td key={i} style={{ ...cel, fontSize: 15, fontWeight: 600, color: n >= 2 ? "#1a472a" : "#374151" }}>{n}</td>)}
              <td style={{ ...cel, fontWeight: 800, color: "#1f2933" }}>{puntos.slice(desde, desde + 9).reduce((a, b) => a + b, 0)}</td>
            </tr>
          )}
        </tbody>
      </table>
    );
  };
  return <div className="denso tarjeta-hoyos" style={{ display: "grid", gridTemplateColumns: "minmax(0, 1fr)", gap: 8 }}>{bloque(0)}{bloque(9)}</div>;
}

// ======== EDITABLE SCORECARD ROW (proper component — no IIFE) ========
function EditableScorecard({ entry: e, isAdmin, round, rid, allRounds, saveRounds, players, objeciones, guardarObjecion }) {
  const [editScores, setEditScores] = useState(null);
  const isEditing = editScores !== null;

  const startEdit = (ev) => { ev.stopPropagation(); setEditScores(e.details.map(d => d.strokes || 0)); };
  const cancelEdit = (ev) => { ev.stopPropagation(); setEditScores(null); };
  const saveEdit = (ev) => {
    ev.stopPropagation();
    const newScores = editScores.map(s => parseInt(s)||0);
    const updated = allRounds.map(r => r.id===rid ? {...r, scores:{...round.scores,[e.player.id]:newScores}} : r);
    saveRounds(updated);
    setEditScores(null);
  };
  const displayScores = isEditing ? editScores : e.details.map(d=>d.strokes);

  return (
    <tr>
      <td colSpan={9} style={{padding:"0 0 10px",backgroundColor:"#f1f3f5"}}>
        <div className="sc-wrap" style={{padding:"8px 4px"}}>
          <TarjetaHoyos golpes={displayScores} puntos={e.details.map(d => d.netPts)}
            editar={isEditing ? (j, v) => { const ns=[...editScores]; ns[j]=v; setEditScores(ns); } : null} />
          <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",gap:8,flexWrap:"wrap",marginTop:8}}>
            <div className="denso" style={{fontSize:16,color:"#1f2937",whiteSpace:"normal"}}>
              Total: <b>{isEditing ? editScores.reduce((sum,s)=>sum+(parseInt(s)||0),0) : e.totalStrokes}</b> golpes · <b style={{color:"#1f2933"}}>{e.netPts}</b> pts neto
            </div>
            {isAdmin && (
              <div style={{display:"flex",gap:8}} onClick={ev=>ev.stopPropagation()}>
                {isEditing ? (
                  <>
                    <button onClick={saveEdit} style={{...S.btn,...S.btnP,padding:"8px 14px"}}>Guardar</button>
                    <button onClick={cancelEdit} style={{...S.btn,...S.btnS,padding:"8px 14px"}}>Cancelar</button>
                  </>
                ) : (
                  <button onClick={startEdit} style={{...S.btn,...S.btnS,padding:"8px 14px"}}>✏️ Corregir golpes</button>
                )}
              </div>
            )}
          </div>
          <LeyendaGolpes />
          {players && <ObjecionTarjeta rid={rid} roundName={round.name} pid={e.player.id} players={players} objeciones={objeciones} guardarObjecion={guardarObjecion} isAdmin={isAdmin} />}
        </div>
      </td>
    </tr>
  );
}

// ======== ROUND DETAIL ========
function RoundDetail({rid, rounds, players, nav, year, hcp2026, allYearRounds, isAdmin, saveRounds, allRounds, photoIndex, pendingIndex, objeciones, guardarObjecion}) {
  // Las fotos de esta ronda se piden a Firebase sólo al abrirla, no al arrancar la app
  const [photos, setPhotos] = useState(null); // null = cargando
  const photoCount = Object.keys(photoIndex?.[rid] || {}).length;
  useEffect(() => {
    let alive = true;
    if (!photoCount) { setPhotos([]); return; }
    setPhotos(null);
    fbGetRoundPhotos(rid).then(ph => { if (alive) setPhotos(ph); });
    return () => { alive = false; };
  }, [rid, photoCount]);
  const round = rounds.find(r=>r.id===rid);
  if (!round) return <div style={S.empty}>Ronda no encontrada</div>;

  const [editing, setEditing] = useState(false);
  const [editName, setEditName] = useState(round.name || "");
  const [editDate, setEditDate] = useState(round.date || "");
  const [editingPlayedAt, setEditingPlayedAt] = useState(null); // pid being edited

  const handleSaveEdit = () => {
    const updated = allRounds.map(r => r.id === rid ? {...r, name: editName, date: editDate} : r);
    saveRounds(updated);
    setEditing(false);
  };

  const handleSavePlayedAt = (pid, newDate) => {
    const currentLog = round.scores_log?.[pid] || {};
    const updatedLog = {...(round.scores_log||{}), [pid]: {...currentLog, playedAt: newDate}};
    const updated = allRounds.map(r => r.id === rid ? {...r, scores_log: updatedLog} : r);
    saveRounds(updated);
    setEditingPlayedAt(null);
  };

  const handleDeleteRound = () => {
    if (!confirm(`¿Eliminar la ronda "${round.name}" completa? Esta acción no se puede deshacer.`)) return;
    saveRounds(allRounds.filter(r => r.id !== rid));
    // Also remove photos for this round
    fbDeleteRoundPhotos([rid]);
    nav("rounds");
  };

  const handleDeletePlayer = (pid) => {
    const p = players.find(x => x.id === pid);
    if (!confirm(`¿Eliminar el score de ${p?.name} de esta ronda?`)) return;
    const newScores = {...round.scores};
    delete newScores[pid];
    const updated = allRounds.map(r => r.id === rid ? {...r, scores: newScores} : r);
    saveRounds(updated);
    // Quitar al jugador de las fotos: la tarjeta se borra sólo si no queda nadie
    (async () => {
      const current = await fbGetRoundPhotos(rid);
      const updates = {};
      current.forEach(ph => {
        if (!ph.players.includes(pid)) return;
        const rest = ph.players.filter(x => x !== pid);
        if (rest.length === 0) {
          updates[`${DB.roundPhotos}/${rid}/${ph.key}`] = null;
          updates[`${DB.photoIndex}/${rid}/${ph.key}`] = null;
        } else {
          updates[`${DB.roundPhotos}/${rid}/${ph.key}`] = { src: ph.src, players: rest };
        }
      });
      if (Object.keys(updates).length) await fbMultiSet(updates);
      setPhotos(await fbGetRoundPhotos(rid));
    })();
  };

  const board = useMemo(() => {
    if (!round.scores) return [];
    return Object.entries(round.scores).map(([pid,holes]) => {
      const p = players.find(x=>x.id===pid);
      if (!p) return null;
      // Get correct HCP for this round
      let hcp = p.handicap || 18;
      if (year >= 2026 && allYearRounds) {
        const rIdx = allYearRounds.findIndex(r => r.id === rid);
        hcp = calcDynamicHcp(pid, rid, allYearRounds, players, hcp2026);
      }
      let netPts=0, grossPts=0, totalStrokes=0;
      const details = holes.map((s,i) => {
        const np = stablefordNet(s, COURSE.pars[i], hcp, COURSE.handicapIndex[i]);
        const gp = stablefordGross(s, COURSE.pars[i]);
        netPts += np; grossPts += gp; totalStrokes += (s||0);
        return {strokes:s, par:COURSE.pars[i], netPts:np, grossPts:gp};
      });
      return {player:p, hcp, netPts, grossPts, totalStrokes, details};
    }).filter(Boolean).sort((a,b) => b.netPts - a.netPts);
  }, [round, players, year, hcp2026, allYearRounds]);

  const [expandedPid, setExpandedPid] = useState(null);
  const [sec, setSec] = useState("clas"); // clas | skins | stats
  const [compartida, setCompartida] = useState(() => !!(lsGet(COMPARTIDAS_KEY, {}) || {})[rid]);
  useEffect(() => { setCompartida(!!(lsGet(COMPARTIDAS_KEY, {}) || {})[rid]); }, [rid]);
  const compartir = () => compartirRonda(round, board).then(() => {
    lsSet(COMPARTIDAS_KEY, { ...(lsGet(COMPARTIDAS_KEY, {}) || {}), [rid]: true });
    setCompartida(true);
  }).catch(() => {});
  // Auto-expand winner on load
  useEffect(() => { if (board[0]) setExpandedPid(board[0].player.id); }, [rid]);

  return (
    <div style={S.view}>
      <button style={S.back} className="solo-escritorio" onClick={()=>nav("rounds")}>← Rondas</button>

      {/* Header with edit/delete for admin */}
      {editing ? (
        <div style={{...S.card, marginBottom:20}}>
          <Banda>Editar Ronda</Banda>
          <div style={{display:"flex",gap:12,flexWrap:"wrap",marginBottom:12}}>
            <div style={{flex:1,minWidth:180}}>
              <label style={S.label}>Nombre</label>
              <input style={S.input} value={editName} onChange={e=>setEditName(e.target.value)} />
            </div>
            <div style={{flex:1,minWidth:150}}>
              <label style={S.label}>Fecha</label>
              <input style={S.input} type="date" value={editDate} onChange={e=>setEditDate(e.target.value)} />
            </div>
          </div>
          <div style={{display:"flex",gap:8}}>
            <button style={{...S.btn,...S.btnP}} onClick={handleSaveEdit}>Guardar</button>
            <button style={{...S.btn,...S.btnS}} onClick={()=>setEditing(false)}>Cancelar</button>
          </div>
        </div>
      ) : (
        <div>
          <Encabezado titulo={round.name} sub={round.date ? fechaLocal(round.date).toLocaleDateString("es-CL",{weekday:"long",day:"numeric",month:"long",year:"numeric"}) : ""} />
          <div style={{display:"flex",alignItems:"flex-start",justifyContent:"space-between",gap:12,flexWrap:"wrap",marginBottom:isAdmin?14:0}}>
            <div>
              {isAdmin && round.scores_log && (() => {
                const logs = Object.values(round.scores_log);
                if (!logs.length) return null;
                const sorted = logs.map(l=>l.loadedAt).filter(Boolean).sort();
                const last = sorted[sorted.length-1];
                if (!last) return null;
                const total = Object.keys(round.scores||{}).length;
                const loaded = logs.length;
                return (
                  <p style={{fontSize:12,color:"#374151",marginTop:4}}>
                    📋 {loaded}/{total} scores cargados · último: {new Date(last).toLocaleDateString("es-CL",{day:"numeric",month:"short",hour:"2-digit",minute:"2-digit"})}
                  </p>
                );
              })()}
            </div>
            <div style={{display:"flex",gap:8,flexWrap:"wrap",maxWidth:"100%"}}>
              
            {isAdmin && (
              <div style={{display:"flex",gap:8,flexWrap:"wrap"}}>
                <button
                  onClick={() => { setEditName(round.name); setEditDate(round.date||""); setEditing(true); }}
                  style={{...S.btn,...S.btnS,fontSize:13,padding:"8px 14px"}}
                >✏️ Editar</button>
                <button
                  onClick={handleDeleteRound}
                  style={{padding:"8px 14px",borderRadius:8,border:"1px solid #e0b4ae",backgroundColor:"#fef2f2",color:"#9b2c2c",fontWeight:600,fontSize:13,cursor:"pointer"}}
                >🗑️ Eliminar ronda</button>
              </div>
            )}
            </div>
          </div>
        </div>
      )}

      {(() => {
        const ob = Object.values(objeciones || {}).filter(o => o && o.rid === rid);
        if (!ob.length || isAdmin) return null;
        const quienes = [...new Set(ob.map(o => players.find(p => p.id === o.pid)?.name || o.pid))];
        return <div style={{ ...S.card, backgroundColor: "#fbf7ea", borderColor: "#d9c48f", fontSize: 15.5, color: "#1f2937", padding: "10px 14px" }}><b>En revisión:</b> el administrador está revisando la tarjeta de {quienes.join(", ")}.</div>;
      })()}
      {isAdmin && <ListaFecha round={round} players={players} pendingIndex={pendingIndex} nav={nav} compartida={compartida} onCompartir={compartir} objeciones={objeciones} />}
      {board.length > 1 && (
        <div role="tablist" aria-label="Secciones de la ronda" style={{display:"flex",gap:6,marginBottom:12,flexWrap:"wrap"}}>
          {[["clas","Clasificación"],["skins","Skins"],["stats","Estadísticas"]].map(([k,l]) => (
            <button key={k} role="tab" aria-selected={sec===k} onClick={()=>setSec(k)}
              style={{flex:"1 1 auto",minHeight:46,padding:"8px 10px",borderRadius:10,border:`1px solid ${sec===k?"#1a472a":"#6b7280"}`,
                backgroundColor:sec===k?"#1a472a":"#fff",color:sec===k?"#fff":"#1f2937",fontSize:15.5,fontWeight:700,cursor:"pointer"}}>{l}</button>
          ))}
        </div>
      )}
      {sec === "skins" && board.length > 1 && <SkinsFecha board={board} />}
      {sec === "stats" && board.length > 1 && <StatsFecha board={board} />}

      {/* Leaderboard — click row to expand scorecard */}
      {(sec === "clas" || board.length < 2) && <div style={S.card}>
        <Banda mb={8} accion={<button onClick={compartir} style={{...S.link,padding:"6px 0 6px 6px",minHeight:44,display:"inline-flex",alignItems:"center",gap:6,whiteSpace:"nowrap"}}><Icono n="compartir" size={21} sw={2.1} />Compartir</button>}>Clasificación</Banda>
        <div style={{fontSize:12,color:"#374151",marginBottom:6}}>Toca un jugador para ver su tarjeta hoyo a hoyo.</div>
        <div style={S.tblWrap}><table style={S.tbl} className="tabla-ronda"><thead><tr>
          <th style={S.th}>#</th><th style={{...S.th,textAlign:"left"}}>Jugador</th><th style={S.th}>HCP</th><th style={S.th} className={isAdmin ? "col-sec" : undefined}>Golpes</th>
          <th style={{...S.th,color:"#374151"}}>Neto</th><th style={S.th} className="col-sec">Gross</th>
          <th style={{...S.th,fontSize:11,color:"#374151"}} className="col-sec">Jugado</th>
          {isAdmin && <th style={{...S.th,fontSize:11,color:"#374151"}} className="col-sec">Cargado</th>}
          {isAdmin && <th style={S.th}></th>}
        </tr></thead><tbody>
          {board.map((e,i) => {
            const isExpanded = expandedPid === e.player.id;
            return (
              <>
                <tr key={e.player.id}
                  style={{...S.tr, cursor:"pointer", backgroundColor: isExpanded ? "#f1f3f5" : "transparent"}}
                  onClick={() => setExpandedPid(isExpanded ? null : e.player.id)}
                >
                  <td style={S.td}><span style={{...S.rank,...(i<3?S["rank"+i]:{})}}>
                    {i<3 ? <Medalla i={i} /> : i+1}
                  </span></td>
                  <td style={{...S.td,textAlign:"left",fontWeight:600,color:isExpanded?"#1a472a":"inherit",whiteSpace:"normal"}}>
                    <span style={{marginRight:6,fontSize:10}}>{isExpanded?"▼":"▶"}</span>{e.player.name}
                  </td>
                  <td style={S.td}>{e.hcp ?? e.player.handicap}{numFed(round.scores_log?.[e.player.id]?.hcpFed) != null && numFed(round.scores_log?.[e.player.id]?.hcpFed) === e.hcp ? <span title="HCP de Federación" style={{ fontSize: 11, fontWeight: 700, color: "#8a6508", marginLeft: 3 }}>Fed</span> : null}</td>
                  <td style={S.td} className={isAdmin ? "col-sec" : undefined}>{e.totalStrokes}</td>
                  <td style={{...S.td,fontWeight:800,color:"#1f2933",fontSize:19}}>{e.netPts}</td>
                  <td style={S.td} className="col-sec">{e.grossPts}</td>
                  {(() => {
                    const log = round.scores_log?.[e.player.id];
                    const playedDate = log?.playedAt || round.date || null;
                    const isExact = !!log?.playedAt;
                    if (isAdmin && editingPlayedAt === e.player.id) {
                      return (
                        <td style={{...S.td}} className="col-sec" onClick={ev => ev.stopPropagation()}>
                          <input
                            type="date"
                            defaultValue={playedDate || ""}
                            autoFocus
                            style={{fontSize:11,border:"1px solid #6b7280",borderRadius:4,padding:"2px 4px",width:120}}
                            onBlur={ev => handleSavePlayedAt(e.player.id, ev.target.value)}
                            onKeyDown={ev => {
                              if (ev.key === "Enter") handleSavePlayedAt(e.player.id, ev.target.value);
                              if (ev.key === "Escape") setEditingPlayedAt(null);
                            }}
                          />
                        </td>
                      );
                    }
                    return (
                      <td className="col-sec"
                        style={{...S.td, fontSize:10, color: isExact ? "#374151" : "#374151", whiteSpace:"nowrap", cursor: isAdmin ? "pointer" : "default"}}
                        onClick={isAdmin ? ev => { ev.stopPropagation(); setEditingPlayedAt(e.player.id); } : undefined}
                        title={isAdmin ? "Click para editar fecha de juego" : undefined}
                      >
                        {!playedDate ? (isAdmin ? <span style={{color:"#d1d5db"}}>— ✏️</span> : "—") : <>
                          {!isExact && <span title="Fecha de la ronda, no individual">~</span>}
                          {fechaLocal(playedDate).toLocaleDateString("es-CL",{day:"numeric",month:"short"})}
                          {isAdmin && <span style={{marginLeft:3,opacity:0.4,fontSize:9}}>✏️</span>}
                        </>}
                      </td>
                    );
                  })()}
                  {isAdmin && (() => {
                    const log = round.scores_log?.[e.player.id];
                    if (!log || !log.loadedAt) return <td className="col-sec" style={{...S.td,fontSize:10,color:"#d1d5db"}}>—</td>;
                    const d = new Date(log.loadedAt);
                    const label = d.toLocaleDateString("es-CL",{day:"numeric",month:"short"});
                    const icon = log.source === "pending" ? "📱" : "⌨️";
                    return <td className="col-sec" style={{...S.td,fontSize:10,color:"#374151",whiteSpace:"nowrap"}}>{icon} {label}</td>;
                  })()}
                  {isAdmin && (
                    <td style={S.td}>
                      <button
                        onClick={ev => { ev.stopPropagation(); handleDeletePlayer(e.player.id); }}
                        aria-label={`Quitar a ${e.player.name} de la ronda`}
                        style={{minWidth:44,minHeight:44,padding:"4px 8px",borderRadius:8,border:"1px solid #d4a09a",backgroundColor:"#fff",color:"#9b2c2c",fontSize:16,cursor:"pointer",fontWeight:700}}
                      >✕</button>
                    </td>
                  )}
                </tr>
                {/* Inline expanded scorecard */}
                {isExpanded && (
                  <EditableScorecard
                    key={`sc-${e.player.id}`}
                    entry={e}
                    isAdmin={isAdmin}
                    round={round}
                    rid={rid}
                    allRounds={allRounds}
                    saveRounds={saveRounds}
                    players={players}
                    objeciones={objeciones}
                    guardarObjecion={guardarObjecion}
                  />
                )}
              </>
            );
          })}
        </tbody></table></div>
      </div>}

      {!isAdmin && <FaltanEnRonda round={round} players={players} year={year} />}

      {/* Photo Gallery */}
      <PhotoGallery photos={photos} loading={photos === null} count={photoCount} players={players} />
    </div>
  );
}

// Objeción de un resultado ya cargado: cualquier jugador avisa en qué hoyo ve un error; el admin lo revisa,
// corrige si corresponde y la marca resuelta. No cambia ningún puntaje por sí sola.
function ObjecionTarjeta({ rid, roundName, pid, players, objeciones, guardarObjecion, isAdmin }) {
  const yo = lsGet(YO_KEY, null);
  const [hoyos, setHoyos] = useState(null); // null = cerrado
  const [aviso, setAviso] = useState(null);
  const [ocupado, setOcupado] = useState(false);
  const nombre = (id) => players.find(p => p.id === id)?.name || id;
  const todos = players.map(p => p.name);
  const deEsta = Object.values(objeciones || {}).filter(o => o && o.id && o.rid === rid && o.pid === pid);
  if (!guardarObjecion) return null;
  const ejecutar = async (fn) => {
    if (ocupado) return;
    setOcupado(true); setAviso(null);
    try { await fn(); } catch (e) { setAviso(errorGuardar(e)); } finally { setOcupado(false); }
  };
  const enviar = () => ejecutar(async () => {
    const id = `obj-${rid}-${pid}-${yo}`.replace(/[.#$\[\]\/]/g, "_");
    await guardarObjecion(id, { id, rid, roundName: roundName || "", pid, por: yo, hoyos, at: new Date().toISOString() });
    setHoyos(null);
  });
  return (
    <div onClick={ev => ev.stopPropagation()} style={{ marginTop: 10, whiteSpace: "normal" }}>
      {aviso && <div role="alert" style={{ padding: "8px 12px", borderRadius: 8, backgroundColor: "#fef2f2", border: "1px solid #e0b4ae", color: "#991b1b", fontSize: 15.5, fontWeight: 600, marginBottom: 8 }}>{aviso}</div>}
      {deEsta.map(o => (
        <div key={o.id} style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap", padding: "8px 12px", borderRadius: 8, backgroundColor: "#fbf7ea", border: "1px solid #d9c48f", fontSize: 15.5, color: "#1f2937", marginBottom: 6 }}>
          <div style={{ flex: "1 1 180px" }}><b>En revisión.</b> {nombreBreve(nombre(o.por), todos)} avisó un error{listaHoyos(o.hoyos) ? ` en ${listaHoyos(o.hoyos)}` : ""}.</div>
          {(isAdmin || (yo && o.por === yo)) && <button style={{ ...S.btn, ...S.btnS, padding: "8px 14px", minHeight: 44 }} disabled={ocupado}
            onClick={() => ejecutar(() => guardarObjecion(o.id, null))}>{isAdmin ? "Marcar resuelta" : "Retirar aviso"}</button>}
        </div>
      ))}
      {!isAdmin && yo && !deEsta.some(o => o.por === yo) && (hoyos === null ? (
        <button style={{ ...S.link, padding: "8px 0", minHeight: 44 }} onClick={() => setHoyos([])}>¿Hay un error en esta tarjeta? Avisar al administrador</button>
      ) : (
        <div style={{ padding: 12, borderRadius: 10, backgroundColor: "#fff", border: "1px solid #6b7280", fontSize: 15.5, color: "#1f2937" }}>
          <div style={{ fontWeight: 700 }}>¿En qué hoyo está el error? Toca uno o más.</div>
          <SelectorHoyos sel={hoyos} onToggle={(h) => setHoyos(x => (x.includes(h) ? x.filter(y => y !== h) : [...x, h]))} />
          <div style={{ display: "flex", gap: 8 }}>
            <button style={{ ...S.btn, ...S.btnS }} onClick={() => setHoyos(null)}>Cancelar</button>
            <button style={{ ...S.btn, ...S.btnP, flex: 1, whiteSpace: "normal", opacity: ocupado ? 0.5 : 1 }} disabled={ocupado} onClick={enviar}>Avisar al administrador</button>
          </div>
          <div style={{ fontSize: 14.5, color: "#374151", marginTop: 8 }}>El resultado no cambia hasta que el administrador lo revise.</div>
        </div>
      ))}
    </div>
  );
}

// En Inicio, sólo para el admin: resultados que algún jugador objetó
function ObjecionesAdmin({ objeciones, players, rounds, nav }) {
  const lista = Object.values(objeciones || {}).filter(o => o && o.id && rounds.some(r => r.id === o.rid)).sort((a, b) => String(b.at).localeCompare(String(a.at)));
  if (!lista.length) return null;
  const nombre = (id) => players.find(p => p.id === id)?.name || id;
  return (
    <div style={{ ...S.card, borderLeft: "4px solid #b7791f", padding: "12px 14px" }}>
      <h2 style={{ ...S.cardTitle, margin: "0 0 2px" }}>Resultados objetados ({lista.length})</h2>
      <div style={{ fontSize: 14.5, color: "#374151", marginBottom: 4 }}>Un jugador avisó un posible error. Revisa la tarjeta, corrígela si corresponde y márcala resuelta.</div>
      {lista.map(o => (
        <div key={o.id} style={{ display: "flex", alignItems: "center", gap: 8, padding: "8px 0", borderTop: "1px solid #d9dee3" }}>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontWeight: 700, fontSize: 16 }}>{nombre(o.pid)} · {o.roundName}</div>
            <div style={{ fontSize: 14.5, color: "#374151" }}>{listaHoyos(o.hoyos) ? `Error en ${listaHoyos(o.hoyos)}` : "Sin hoyo indicado"} · avisó {nombre(o.por)}</div>
          </div>
          <button style={{ ...S.btn, ...S.btnS, padding: "8px 14px", minHeight: 44 }} onClick={() => nav("round-detail", { rid: o.rid })}>Ver ronda</button>
        </div>
      ))}
    </div>
  );
}

// Lista de la fecha (sólo admin): qué falta para dar la fecha por lista. "Compartido" se recuerda en
// este teléfono; lo demás sale de las tarjetas cargadas y de las solicitudes en espera.
const COMPARTIDAS_KEY = "grosspi:compartidas";
function ListaFecha({ round, players, pendingIndex, nav, compartida, onCompartir, objeciones }) {
  const [verFaltan, setVerFaltan] = useState(false);
  const pend = Object.values(pendingIndex || {}).filter(s => s && s.roundName === round.name);
  const faltan = players.filter(p => !round.scores?.[p.id]).sort((a, b) => a.name.localeCompare(b.name, "es"));
  const items = [
    { ok: pend.length === 0, t: "Tarjetas enviadas, cargadas", d: pend.length ? `${pend.length} ${pend.length === 1 ? "tarjeta espera" : "tarjetas esperan"} que la cargues` : "No hay tarjetas esperando",
      btn: pend.length ? ["Cargar", () => nav("manual")] : null },
    { ok: faltan.length === 0, t: "Todos jugaron", d: faltan.length ? `Faltan ${faltan.length} de ${players.length}` : `Jugaron los ${players.length}`,
      btn: faltan.length ? [verFaltan ? "Ocultar" : "Ver", () => setVerFaltan(!verFaltan)] : null,
      extra: verFaltan && faltan.length ? faltan.map(p => p.name).join(", ") : null },
    (() => {
      const ob = Object.values(objeciones || {}).filter(o => o && o.rid === round.id);
      const quienes = [...new Set(ob.map(o => players.find(p => p.id === o.pid)?.name || o.pid))];
      return { ok: ob.length === 0, t: ob.length ? "Hay un resultado objetado" : "Sin resultados objetados", d: ob.length ? `Revisa la tarjeta de ${quienes.join(", ")}` : "Nadie ha avisado errores", btn: null };
    })(),
    { ok: !!compartida, t: "Resultado compartido", d: compartida ? "Compartido desde este teléfono" : "Aún no lo compartes desde este teléfono",
      btn: compartida ? null : ["Compartir", onCompartir] },
  ];
  const listos = items.filter(i => i.ok).length;
  return (
    <div style={{ ...S.card, padding: "12px 14px" }}>
      <Banda px={14} py={12} mb={12} accion={<div style={{ fontSize: 14.5, color: "#374151", whiteSpace: "nowrap" }}>{listos} de {items.length} listos</div>}>Lista de la fecha</Banda>
      <div aria-hidden="true" style={{ display: "flex", gap: 4, margin: "8px 0 4px" }}>
        {items.map((it, i) => <div key={i} style={{ flex: 1, height: 6, borderRadius: 3, backgroundColor: i < listos ? "#1a472a" : "#d5dae0" }} />)}
      </div>
      {items.map(it => (
        <div key={it.t} style={{ padding: "9px 0", borderTop: "1px solid #d9dee3" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <span aria-hidden="true" style={{ width: 24, height: 24, borderRadius: "50%", flexShrink: 0, display: "inline-flex", alignItems: "center", justifyContent: "center",
              backgroundColor: it.ok ? "#1f6f43" : "#fff", border: it.ok ? "2px solid #1f6f43" : "2px solid #b7791f", color: "#fff", fontSize: 14.5, fontWeight: 800, lineHeight: 1 }}>{it.ok ? "✓" : ""}</span>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontWeight: it.ok ? 500 : 700, fontSize: 16, color: it.ok ? "#374151" : "#1f2937" }}>{it.t}</div>
              <div style={{ fontSize: 14.5, color: "#374151" }}>{it.d}</div>
            </div>
            {it.btn && <button style={{ ...S.btn, ...S.btnS, padding: "8px 14px", minHeight: 44, fontSize: 15.5 }} onClick={it.btn[1]}>{it.btn[0]}</button>}
          </div>
          {it.extra && <div style={{ fontSize: 15.5, color: "#1f2937", margin: "6px 0 0 34px", lineHeight: 1.4 }}>{it.extra}</div>}
        </div>
      ))}
    </div>
  );
}

// Skins de la fecha: en cada hoyo se lo lleva quien hace, solo, el mejor puntaje neto. Es un juego
// aparte, sólo informativo: usa los puntos por hoyo que ya trae la clasificación y no toca el ranking.
function skinsDeFecha(board) {
  return COURSE.pars.map((par, i) => {
    const jug = board.filter(e => (e.details[i]?.strokes || 0) > 0);
    if (jug.length < 2) return { i, par, ganador: null, empatados: 0, max: null };
    const max = Math.max(...jug.map(e => e.details[i].netPts));
    const tops = jug.filter(e => e.details[i].netPts === max);
    return { i, par, max, ganador: tops.length === 1 ? tops[0] : null, empatados: tops.length };
  });
}

function SkinsFecha({ board }) {
  const hoyos = skinsDeFecha(board);
  const porJugador = new Map();
  hoyos.forEach(h => {
    if (!h.ganador) return;
    const k = h.ganador.player.id;
    if (!porJugador.has(k)) porJugador.set(k, { e: h.ganador, hoyos: [] });
    porJugador.get(k).hoyos.push(h.i + 1);
  });
  const ganadores = [...porJugador.values()].sort((a, b) => b.hoyos.length - a.hoyos.length || a.e.player.name.localeCompare(b.e.player.name, "es"));
  const fila = (h) => (
    <div key={h.i} style={{ display: "flex", alignItems: "center", gap: 10, padding: "8px 0", borderTop: "1px solid #d9dee3", fontSize: 15.5 }}>
      <div style={{ width: 74, flexShrink: 0 }}><b>Hoyo {h.i + 1}</b><div style={{ fontSize: 14.5, color: "#374151" }}>Par {h.par}</div></div>
      {h.ganador
        ? <div style={{ flex: 1, minWidth: 0, fontWeight: 700, color: "#1a472a" }}>{h.ganador.player.name} <span style={{ fontWeight: 400, color: "#374151" }}>· {h.max} pts</span></div>
        : <div style={{ flex: 1, minWidth: 0, color: "#374151" }}>{h.empatados > 1 ? `Empate entre ${h.empatados}` : "Sin tarjetas suficientes"}</div>}
    </div>
  );
  return (
    <div style={S.card}>
      <Banda>Skins de la fecha</Banda>
      <div style={{ fontSize: 15.5, color: "#374151", marginBottom: 12, lineHeight: 1.4 }}>
        Un skin es un hoyo ganado: se lo lleva quien hace, solo, el mejor puntaje neto del hoyo. Si hay empate, nadie lo gana. Es solo por diversión: <b>no cambia el ranking</b>.
      </div>
      {ganadores.length ? ganadores.map(g => (
        <div key={g.e.player.id} style={{ display: "flex", alignItems: "center", gap: 10, padding: "8px 0", borderTop: "1px solid #d9dee3" }}>
          <Iniciales name={g.e.player.name} id={g.e.player.id} />
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontWeight: 700, fontSize: 16.5 }}>{g.e.player.name}</div>
            <div style={{ fontSize: 14.5, color: "#374151" }}>{g.hoyos.length === 1 ? "Hoyo" : "Hoyos"} {g.hoyos.join(", ")}</div>
          </div>
          <div style={{ fontWeight: 800, color: "#1f2933", fontSize: 21, whiteSpace: "nowrap" }}>{g.hoyos.length} <span style={{ fontSize: 14.5, fontWeight: 600, color: "#374151" }}>{g.hoyos.length === 1 ? "skin" : "skins"}</span></div>
        </div>
      )) : <div style={{ fontSize: 15.5, color: "#374151", padding: "6px 0" }}>En esta fecha ningún hoyo tuvo un ganador único.</div>}
      <h3 style={{ fontSize: 17, fontWeight: 700, color: "#111827", margin: "18px 0 4px" }}>Hoyo por hoyo</h3>
      {hoyos.map(fila)}
    </div>
  );
}

function StatsFecha({ board }) {
  const coma = (v, d = 1) => v.toFixed(d).replace(".", ",");
  const nombres = (lista) => lista.map(e => e.player.name).join(", ");
  const mejores = (campo, menor = false, base = board) => {
    if (!base.length) return null;
    const v = (menor ? Math.min : Math.max)(...base.map(e => e[campo]));
    return { v, quienes: base.filter(e => e[campo] === v) };
  };
  const completas = board.filter(e => e.details.every(d => (d.strokes || 0) > 0));
  const neto = mejores("netPts"), gross = mejores("grossPts"), golpes = mejores("totalStrokes", true, completas);
  const prom = board.reduce((a, e) => a + e.netPts, 0) / board.length;
  const birdies = board.map(e => ({ e, n: e.details.filter(d => (d.strokes || 0) > 0 && d.strokes < d.par).length })).filter(x => x.n > 0).sort((a, b) => b.n - a.n);
  const totalBirdies = birdies.reduce((a, x) => a + x.n, 0);
  const hoyos = COURSE.pars.map((par, i) => {
    const g = board.map(e => e.details[i]?.strokes || 0).filter(s => s > 0);
    return g.length ? { i, par, dif: g.reduce((a, b) => a + b, 0) / g.length - par } : null;
  }).filter(Boolean);
  const dificiles = [...hoyos].sort((a, b) => b.dif - a.dif).slice(0, 3);
  const faciles = [...hoyos].sort((a, b) => a.dif - b.dif).slice(0, 3);
  const linea = (etq, valor, detalle) => (
    <div style={{ display: "flex", gap: 12, padding: "10px 0", borderTop: "1px solid #d9dee3", alignItems: "baseline" }}>
      <div style={{ flex: "0 0 38%", fontSize: 15.5, color: "#374151" }}>{etq}</div>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontWeight: 800, fontSize: 18, color: "#1f2933" }}>{valor}</div>
        {detalle ? <div style={{ fontSize: 15.5, color: "#1f2937" }}>{detalle}</div> : null}
      </div>
    </div>
  );
  const hoyoTxt = (h) => `Hoyo ${h.i + 1} (par ${h.par}): ${h.dif >= 0 ? "+" : "−"}${coma(Math.abs(h.dif))}`;
  return (
    <div style={S.card}>
      <Banda>Estadísticas de la fecha</Banda>
      <div style={{ fontSize: 15.5, color: "#374151", marginBottom: 8 }}>Con las {board.length} tarjetas cargadas.</div>
      {linea("Promedio neto", `${coma(prom)} pts`)}
      {neto && linea("Mejor neto", `${neto.v} pts`, nombres(neto.quienes))}
      {gross && linea("Mejor gross", `${gross.v} pts`, nombres(gross.quienes))}
      {golpes && linea("Menos golpes", `${golpes.v}`, nombres(golpes.quienes))}
      {linea("Birdies o mejor", `${totalBirdies}`, birdies.length ? birdies.map(x => x.n > 1 ? `${x.e.player.name} (${x.n})` : x.e.player.name).join(", ") : "Ninguno en esta fecha")}
      {hoyos.length > 0 && <>
        <h3 style={{ fontSize: 17, fontWeight: 700, color: "#111827", margin: "18px 0 2px" }}>La cancha en esta fecha</h3>
        <div style={{ fontSize: 14.5, color: "#374151", marginBottom: 6 }}>Golpes promedio sobre el par de cada hoyo.</div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(230px, 1fr))", gap: "4px 20px", fontSize: 15.5 }}>
          <div><div style={{ fontWeight: 700, color: "#9b2c2c", marginBottom: 2 }}>Los más difíciles</div>{dificiles.map(h => <div key={h.i}>{hoyoTxt(h)}</div>)}</div>
          <div><div style={{ fontWeight: 700, color: "#1f6f43", marginBottom: 2 }}>Los más fáciles</div>{faciles.map(h => <div key={h.i}>{hoyoTxt(h)}</div>)}</div>
        </div>
      </>}
    </div>
  );
}

// ======== PHOTO GALLERY ========
function PhotoGallery({ photos, players, loading, count }) {
  const [lightbox, setLightbox] = useState(null); // { src, name }

  if (loading) return (
    <div style={S.card}>
      <Banda>Fotos de Respaldo{count ? ` (${count})` : ""}</Banda>
      <div style={{textAlign:"center",padding:"24px 0",color:"#374151",fontSize:13}}>
        Cargando fotos...
      </div>
    </div>
  );

  if (!photos || photos.length === 0) return (
    <div style={S.card}>
      <Banda>Fotos de Respaldo</Banda>
      <div style={{textAlign:"center",padding:"24px 0",color:"#374151",fontSize:13}}>
        No hay fotos cargadas para esta ronda
      </div>
    </div>
  );

  return (
    <>
      <div style={S.card}>
        <Banda>Fotos de Respaldo ({photos.length})</Banda>
        <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fill,minmax(150px,1fr))",gap:10,marginTop:4}}>
          {photos.map((ph, i) => {
            const names = (ph.players || []).map(pid => players.find(p => p.id === pid)?.name || pid);
            const label = names.join(", ") || "Tarjeta";
            return (
              <div
                key={ph.key || i}
                style={{cursor:"pointer",borderRadius:8,overflow:"hidden",border:"1px solid #d5dae0",transition:"transform 0.15s, box-shadow 0.15s"}}
                onClick={() => setLightbox({ src: ph.src, name: label })}
                onMouseEnter={e => { e.currentTarget.style.transform="scale(1.02)"; e.currentTarget.style.boxShadow="0 4px 12px rgba(0,0,0,0.12)"; }}
                onMouseLeave={e => { e.currentTarget.style.transform="scale(1)"; e.currentTarget.style.boxShadow="none"; }}
              >
                <img
                  src={ph.src}
                  alt={`Tarjeta ${label}`}
                  loading="lazy"
                  style={{width:"100%",height:130,objectFit:"cover",display:"block"}}
                />
                <div title={label} style={{padding:"6px 8px",backgroundColor:"#f9fafb",fontSize:11,fontWeight:600,color:"#374151",textOverflow:"ellipsis",overflow:"hidden",whiteSpace:"nowrap"}}>
                  {names.length > 1 && <span style={{color:"#374151"}}>👥 </span>}{label}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Lightbox */}
      {lightbox && (
        <div
          style={{position:"fixed",inset:0,backgroundColor:"rgba(0,0,0,0.88)",zIndex:2000,display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",padding:20}}
          onClick={() => setLightbox(null)}
        >
          <div style={{position:"relative",maxWidth:"90vw",maxHeight:"90vh"}} onClick={e => e.stopPropagation()}>
            <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:10}}>
              <span style={{color:"#fff",fontWeight:600,fontSize:14}}>📷 {lightbox.name}</span>
              <button
                onClick={() => setLightbox(null)}
                style={{background:"rgba(255,255,255,0.15)",border:"none",color:"#fff",borderRadius:6,padding:"4px 12px",cursor:"pointer",fontSize:16,fontWeight:700}}
              >
                ✕
              </button>
            </div>
            <img
              src={lightbox.src}
              alt={lightbox.name}
              style={{maxWidth:"90vw",maxHeight:"80vh",objectFit:"contain",borderRadius:10,display:"block"}}
            />
          </div>
        </div>
      )}
    </>
  );
}

// ======== PLAYERS ========
function Players({rankings, nav, year, hcp2026}) {
  const pos = new Map(rankings.map((p, i) => [p.id, i + 1]));
  const lista = [...rankings].sort((a, b) => a.name.localeCompare(b.name, "es"));
  return (
    <div style={S.view}>
      <div style={S.hdr}>
        <h1 style={S.title}>Jugadores {year}</h1>
        <p style={S.sub}>Toca un nombre para ver su ficha. A la derecha, su lugar en el ranking.</p>
      </div>
      <div style={{...S.card, padding:"4px 14px"}}>
        {lista.map((p, i) => {
          // Mismo HCP que muestra el Ranking: el actual (tras la última ronda) o el inicial si aún no juega
          const hcp = p.currentHcp ?? (year >= 2026 ? (hcp2026[p.id]?.inicial ?? p.handicap) : p.handicap);
          return (
            <div key={p.id} role="button" tabIndex={0} className="fila-jugador"
              onClick={()=>nav("player-detail",{pid:p.id})}
              onKeyDown={e => { if (e.key === "Enter") nav("player-detail",{pid:p.id}); }}
              style={{display:"flex",alignItems:"center",gap:12,minHeight:64,padding:"9px 0",borderTop:i?"1px solid #d5dae0":"none",cursor:"pointer"}}>
              <Iniciales name={p.name} id={p.id} size={38} />
              <div style={{flex:1,minWidth:0}}>
                <div style={{fontWeight:700,fontSize:17,color:"#16202b",lineHeight:1.25}}>{p.name}</div>
                <div style={{fontSize:15.5,color:"#374151",marginTop:2}}>HCP {hcp ?? "—"} · {p.tarjetas > 0 ? <b style={{color:"#1f2933"}}>{p.totalNet} pts</b> : "sin tarjetas"}</div>
              </div>
              {p.tarjetas > 0 && <b aria-label={`${pos.get(p.id)}° lugar en el ranking`} style={{fontSize:19,color:"#1f2933",whiteSpace:"nowrap"}}>{pos.get(p.id)}°</b>}
              <span style={{color:"#374151",display:"flex"}}><Icono n="chevron" size={22} sw={2.2} /></span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ======== HCP EVOLUTION CARD — always shows full history ========
// HCP después de cada ronda, en un bloque por temporada (ficha del jugador y Estadísticas)
function HcpPorTemporada({ history }) {
  const colorDe = (y) => y === 2025 ? "#1a472a" : "#2f5f9e";
  const anios = [...new Set(history.map(h => h.year))].sort();
  const esIni = (h) => !!(h.isInicial || h.roundName?.includes("Inicial"));
  return anios.map(y => {
    const delAnio = history.map((h, i) => ({ h, i })).filter(x => x.h.year === y);
    const de = delAnio[0].h.hcp, a = delAnio[delAnio.length - 1].h.hcp;
    return (
      <div key={y} className="denso" style={{ marginTop: 16 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 7, fontSize: 16, fontWeight: 800, color: colorDe(y), marginBottom: 7 }}>
          <span style={{ width: 11, height: 11, borderRadius: "50%", backgroundColor: colorDe(y) }} />
          <span style={{ flex: 1 }}>{esVerano(y) ? `Abierto de Verano ${y}` : `Temporada ${y}`}</span>
          {delAnio.length > 1 && <span style={{ fontSize: 15, fontWeight: 600, color: "#374151", whiteSpace: "nowrap" }}>de {de} a <b style={{ color: "#111827" }}>{a}</b></span>}
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(48px, 1fr))", gap: 6 }}>
          {delAnio.map(({ h, i }) => {
            const ult = i === history.length - 1, ini = esIni(h);
            return (
              <div key={i} style={{ textAlign: "center", padding: "6px 2px", borderRadius: 8, backgroundColor: ult ? colorDe(y) : ini ? "transparent" : "#f9fafb", border: ult ? `2px solid ${colorDe(y)}` : ini ? `2px dashed ${colorDe(y)}` : "1px solid #d1d5db" }}>
                <div style={{ fontSize: 13.5, color: ult ? "#fff" : "#374151", whiteSpace: "nowrap" }}>{ini ? "Inicial" : h.roundName === "Copa del Picado" ? "Picado" : rondaCorta(h.roundName)}</div>
                <div style={{ fontSize: 18, fontWeight: 800, color: ult ? "#fff" : colorDe(y) }}>{h.hcp}</div>
              </div>
            );
          })}
        </div>
      </div>
    );
  });
}
function HcpEvolutionCard({ history, handicap }) {
  const lastHcp = history[history.length-1]?.hcp;

  return (
    <div style={S.card}>
      <Banda>Evolución del handicap</Banda>
      <div style={{fontSize:12,color:"#374151",marginBottom:10}}>HCP después de cada ronda jugada. Hoy: <b style={{color:"#92400e"}}>{lastHcp}</b></div>
      <HcpChart history={history} inicial={handicap} />
      <HcpPorTemporada history={history} />
      <div style={{fontSize:12,color:"#374151",marginTop:12}}>Borde punteado: HCP inicial de la temporada. Recuadro lleno: HCP de hoy.</div>
    </div>
  );
}

// ======== ROUND HISTORY CARD (proper component — useState here, not in IIFE) ========
function RoundHistoryCard({ roundHistory, rounds, pid, p, year, players, hcp2026, isAdmin }) {
  // Por id de ronda: unico, asi que un empate de puntaje no confunde el descarte
  const bestRids = useMemo(() => {
    const arr = roundHistory.map(rh => ({ rid: rh.rid, v: rh.netPts }));
    if (arr.length <= 7) return new Set(arr.map(x => x.rid));
    return new Set(arr.sort((a, b) => b.v - a.v).slice(0, 7).map(x => x.rid));
  }, [roundHistory]);
  const [openRound, setOpenRound] = useState(null);
  const fechaCorta = (d) => fechaLocal(d).toLocaleDateString("es-CL",{day:"numeric",month:"short"});
  return (
    <div style={S.card}>
      <Banda>Detalle por ronda</Banda>
      <div style={{fontSize:12,color:"#374151",marginBottom:8}}>Toca una ronda para ver la tarjeta. ★ cuenta para el ranking.</div>
      {roundHistory.map((rh, ri) => {
        const r = rounds.find(x=>x.id===rh.rid);
        const holes = r?.scores?.[pid] || [];
        const hcp = year >= 2026 ? calcDynamicHcp(pid, rounds[ri]?.id ?? rounds[0]?.id, rounds, players, hcp2026) : (p.handicap||18);
        const details = holes.map((s,i)=>({
          strokes:s, par:COURSE.pars[i],
          netPts: stablefordNet(s,COURSE.pars[i],hcp,COURSE.handicapIndex[i])
        }));
        const isOpen = openRound === rh.rid;
        const isBest = bestRids.has(rh.rid);
        const alternar = () => setOpenRound(isOpen?null:rh.rid);
        return (
          <div key={rh.rid} style={{borderBottom:"1px solid #d5dae0"}}>
            <div role="button" tabIndex={0} aria-expanded={isOpen} onClick={alternar}
              onKeyDown={e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); alternar(); } }}
              style={{display:"flex",alignItems:"center",padding:"10px 2px",minHeight:64,cursor:"pointer",gap:10}}>
              <div style={{flex:1,minWidth:0}}>
                <div style={{fontWeight:700,fontSize:16.5,color:"#1a472a"}}>{isBest ? "★ " : ""}{rh.name}</div>
                <div style={{fontSize:14.5,color:"#374151"}}>
                  {rh.playedAt && <>{!rh.playedExact && <span title="Fecha de la ronda, no individual">~</span>}{fechaCorta(rh.playedAt)} · </>}
                  {rh.strokes} golpes
                  {isAdmin && rh.loadedAt && <> · cargada {new Date(rh.loadedAt).toLocaleDateString("es-CL",{day:"numeric",month:"short"})} {rh.loadSource==="pending"?"📱":"⌨️"}</>}
                </div>
              </div>
              <div style={{fontWeight:800,fontSize:19,color:"#1f2933",whiteSpace:"nowrap"}}>{rh.netPts} pts</div>
              <span style={{color:"#374151",display:"flex",transform:isOpen?"rotate(180deg)":"none",transition:"transform 0.15s"}}><Icono n="abajo" size={22} sw={2.2} /></span>
            </div>
            {isOpen && holes.length > 0 && (
              <div style={{padding:"0 0 12px"}}>
                <TarjetaHoyos golpes={details.map(d => d.strokes)} puntos={details.map(d => d.netPts)} />
                <LeyendaGolpes />
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

// ======== PLAYER DETAIL ========
function PlayerDetail({pid, rankings, rounds, allRounds, nav, year, hcp2026, players, isAdmin}) {
  // Celular: la ficha se ve por pestañas (antes eran cinco secciones seguidas, unas cuatro pantallas)
  const [sec, setSec] = useState("resumen");
  const p = rankings.find(x=>x.id===pid);
  if (!p) return <div style={S.empty}>Jugador no encontrado</div>;
  const hcpInicial = year >= 2026 ? (hcp2026[pid]?.inicial ?? p.handicap) : p.handicap;

  // All rounds sorted chronologically across all years
  const allSorted = useMemo(() =>
    [...(allRounds||rounds)].sort((a,b) => new Date(a.date||0)-new Date(b.date||0)),
  [allRounds, rounds]);

  // monthMap helper for 2025 HCP — always uses INIT_DATA (independent of menu year)
  const monthMap = {"Marzo":"Mar","Abril":"Abr","Mayo":"May","Junio":"Jun","Julio":"Jul","Agosto":"Ago","Septiembre":"Sep","Octubre":"Oct","Noviembre":"Nov","Diciembre":"Dic","Adicional 1":"Adic 1","Adicional 2":"Adic 2"};
  const get2025HcpLocal = (roundName) => {
    // Always use hardcoded 2025 data — not affected by menu year selection
    const gb = ANNUAL_2025[pid]?.grossPts || {};
    if (gb[roundName] != null) return 36 - gb[roundName];
    for (const [full,abbr] of Object.entries(monthMap)) {
      if (roundName.includes(full)||roundName.includes(abbr)) { if(gb[abbr]!=null) return 36-gb[abbr]; }
    }
    if (roundName.includes("Adic")) { const n=roundName.includes("2")?"Adic 2":"Adic 1"; if(gb[n]!=null) return 36-gb[n]; }
    return null;
  };

  // Full HCP history across ALL years
  // Full HCP history across ALL years — shows HCP AFTER each round
  const fullHcpHistory = useMemo(() => {
    const history = [];
    const rounds2025 = allSorted.filter(r => roundYear(r) === 2025 && r.scores?.[pid]);
    const rounds2026plus = allSorted.filter(r => roundYear(r) >= 2026);

    // 2025: get2025HcpLocal returns 36-grossPts = HCP AFTER each round ✓
    rounds2025.forEach(r => {
      const hcp = get2025HcpLocal(r.name);
      if (hcp !== null) history.push({ roundName: r.name, hcp, date: r.date, year: 2025 });
    });

    // Un ancla "HCP Inicial {año}" por temporada: cada año parte de su propio HCP inicial
    const porAnio = hcp2026.__porAnio || { 2026: hcp2026 };
    const anios = [...new Set([2026, ...rounds2026plus.filter(r => r.scores?.[pid]).map(roundYear)])].sort();
    const anclaDe = (y) => ({ roundName: `HCP Inicial ${y}`, hcp: porAnio[y]?.[pid]?.inicial ?? p.handicap, date: `${y}-01-01`, year: y, isInicial: true });
    let anioActual = null;

    // 2026+: use rIdx+1 to get HCP AFTER each round
    rounds2026plus.forEach((r, rIdx) => {
      if (!r.scores?.[pid]) return;
      const ry = roundYear(r);
      if (ry !== anioActual) { history.push(anclaDe(ry)); anioActual = ry; }
      const _pd2 = r.scores_log?.[pid]?.playedAt || r.date;
          const _ad2 = new Date(new Date(_pd2).getTime()+86400000).toISOString().slice(0,10);
          const hcp = calcDynamicHcp(pid, "__after__"+_ad2, rounds2026plus, players, hcp2026);
      history.push({ roundName: r.name, hcp, date: r.date, year: roundYear(r) });
    });
    if (anioActual === null) history.push(anclaDe(anios.at(-1)));
    // La Copa del Picado (desde 2026) es un paso más del HCP del año, en su fecha
    Object.keys((hcp2026 && hcp2026.__picado) || {}).map(Number).sort().forEach(y => {
      const pic = picadoQueCuenta(pid, y, hcp2026);
      if (!pic) return;
      if (!history.some(h => h.isInicial && h.year === y)) history.push(anclaDe(y));
      let i = history.length;
      while (i > 0 && (history[i - 1].year > y || (history[i - 1].year === y && !history[i - 1].isInicial && String(history[i - 1].date) > pic.date))) i--;
      history.splice(i, 0, { roundName: "Copa del Picado", hcp: calcDynamicHcp(pid, despuesDelPicado(pic), rounds2026plus, players, hcp2026), date: pic.date, year: y, picado: true });
    });
    return history;
  }, [allSorted, pid, p, hcp2026, players]);

  // Compute hole-by-hole stats from year rounds
  const stats = useMemo(() => {
    let birdies=0, pars=0, bogeys=0, doubles=0, eagles=0, holesPlayed=0;
    const holeAvg = Array(18).fill(0);
    const holeCounts = Array(18).fill(0);
    const roundHistory = [];
    rounds.forEach((r, rIdx) => {
      if (!r.scores?.[pid]) return;
      const holes = r.scores[pid];
      const hcp = year >= 2026 ? calcDynamicHcp(pid, r.id, rounds, players, hcp2026) : (p.handicap || 18);
      let rNet=0, rGross=0, rStrokes=0;
      holes.forEach((s,i) => {
        if (s > 0) {
          rNet += stablefordNet(s, COURSE.pars[i], hcp, COURSE.handicapIndex[i]);
          rGross += stablefordGross(s, COURSE.pars[i]);
          rStrokes += s; holesPlayed++;
          holeAvg[i] += s; holeCounts[i]++;
          const d = s - COURSE.pars[i];
          if (d <= -2) eagles++;
          else if (d === -1) birdies++;
          else if (d === 0) pars++;
          else if (d === 1) bogeys++;
          else doubles++;
        }
      });
      roundHistory.push({date:r.date, name:r.name, netPts:rNet, grossPts:rGross, strokes:rStrokes, rid:r.id, playedAt:r.scores_log?.[pid]?.playedAt || r.date, playedExact:!!r.scores_log?.[pid]?.playedAt, loadedAt:r.scores_log?.[pid]?.loadedAt, loadSource:r.scores_log?.[pid]?.source});
    });
    // Sort by individual played date so Adicional appears in correct chronological position
    roundHistory.sort((a, b) => new Date(a.playedAt) - new Date(b.playedAt));
    return {birdies, pars, bogeys, doubles, eagles, holesPlayed,
      holeAverages: holeAvg.map((s,i) => holeCounts[i] ? s/holeCounts[i] : 0),
      roundHistory};
  }, [pid, p, rounds]);

  const months = Object.keys(p.netByMonth || {});
  const maxAvg = Math.max(...stats.holeAverages.filter(Boolean), 1);

  const secClase = (k) => `ficha-sec${sec === k ? " activa" : ""}`;
  return (
    <div style={S.view}>
      <button style={S.back} className="solo-escritorio" onClick={()=>nav("players")}>← Jugadores</button>
      <div style={{marginBottom:14}}>
        <h1 style={{...S.title,margin:0}}>{p.name}</h1>
        <p style={{...S.sub,margin:"4px 0 0"}}>
          {p.tarjetas > 0 ? `${rankings.indexOf(p)+1}° del ranking ${year} · ` : ""}{p.tarjetas} {p.tarjetas === 1 ? "tarjeta" : "tarjetas"} · HCP inicial {hcpInicial}
        </p>
      </div>

      <div className="solo-movil-flex denso" role="tablist" style={{gap:6,marginBottom:14}}>
        {[["resumen","Resumen"],["hcp","Handicap"],["rondas","Rondas"],["hoyos","Hoyos"]].map(([k,l]) => (
          <button key={k} role="tab" aria-selected={sec===k} onClick={()=>setSec(k)}
            style={{flex:1,minHeight:48,padding:"8px 2px",borderRadius:12,cursor:"pointer",fontSize:15.5,fontWeight:sec===k?800:600,
              border:`1px solid ${sec===k?"#1a472a":"#6b7280"}`,backgroundColor:sec===k?"#1a472a":"#fff",color:sec===k?"#fff":"#1f2937"}}>{l}</button>
        ))}
      </div>

      <div className={secClase("resumen")}>
        <div style={S.grid4}>
          <div style={S.kpi}><div style={S.kpiVal}>{p.totalNet}</div><div style={S.kpiLbl}>{p.tarjetas >= mejoresAnio(year) ? `Mejores ${mejoresAnio(year)} neto` : "Total neto"}</div></div>
          <div style={S.kpi}><div style={S.kpiVal}>{p.totalGross}</div><div style={S.kpiLbl}>{p.tarjetas >= mejoresAnio(year) ? `Mejores ${mejoresAnio(year)} gross` : "Total gross"}</div></div>
          <div style={S.kpi}><div style={S.kpiVal}>{p.avgNet?.toFixed(1)}</div><div style={S.kpiLbl}>Promedio neto</div></div>
          <div style={S.kpi}><div style={{...S.kpiVal,color:"#8a6508"}}>{p.currentHcp ?? hcpInicial}</div><div style={S.kpiLbl}>HCP actual</div></div>
        </div>

        {/* Puntos por ronda */}
        <div style={S.card}>
          <Banda>Puntos por ronda</Banda>
          <div style={{fontSize:12,color:"#374151",marginBottom:10}}>★ cuenta para el ranking.</div>
          <div style={S.tblWrap}><table style={S.tbl}><thead><tr>
            <th style={{...S.th,textAlign:"left"}}>Ronda</th><th style={S.th}>Golpes</th><th style={S.th}>Gross</th><th style={{...S.th,color:"#1a472a"}}>Neto</th>
          </tr></thead><tbody>
            {months.map(m => {
              const s = p.strokesByMonth[m];
              const g = p.grossByMonth[m];
              const n = p.netByMonth[m];
              if (!s && !g && !n) return null;
              const isBest = n && (p.best7NetLabels ? p.best7NetLabels.has(m) : p.best7Net.includes(n));
              return (
                <tr key={m} style={{...S.tr, backgroundColor: isBest ? "#f1f3f5" : "transparent"}}>
                  <td style={{...S.td,textAlign:"left",fontWeight:500,whiteSpace:"normal"}}>{m} {isBest ? "★" : ""}</td>
                  <td style={S.td}>{s||"-"}</td>
                  <td style={S.td}>{g||"-"}</td>
                  <td style={{...S.td,fontWeight:isBest?800:500,color:isBest?"#1a472a":"#374151"}}>{n||"-"}</td>
                </tr>
              );
            }).filter(Boolean)}
            <tr style={{...S.tr,fontWeight:700,backgroundColor:"#e7ebee"}}>
              <td style={{...S.td,textAlign:"left"}}>MEJORES {mejoresAnio(year)}</td>
              <td style={S.td}>-</td>
              <td style={S.td}>{p.totalGross}</td>
              <td style={{...S.td,color:"#1f2933",fontSize:18}}>{p.totalNet}</td>
            </tr>
            <tr style={{...S.tr,fontWeight:600}}>
              <td style={{...S.td,textAlign:"left",color:"#374151",whiteSpace:"normal"}}>Total ({p.tarjetas} tarj.)</td>
              <td style={{...S.td,color:"#374151"}}>{Object.values(p.strokesByMonth).reduce((a,b)=>a+b,0)}</td>
              <td style={{...S.td,color:"#374151"}}>{p.totalGrossAll}</td>
              <td style={{...S.td,color:"#374151"}}>{p.totalNetAll}</td>
            </tr>
          </tbody></table></div>
        </div>
      </div>

      {/* HCP Evolution — proper subcomponent to avoid hooks-in-IIFE bug */}
      <div className={secClase("hcp")}>
        {fullHcpHistory.length > 0 && (
          <HcpEvolutionCard history={fullHcpHistory} handicap={p.handicap} />
        )}
      </div>

      {/* Round by Round detail */}
      <div className={secClase("rondas")}>
        {stats.roundHistory.length > 0 ? (
          <RoundHistoryCard roundHistory={stats.roundHistory} rounds={rounds} pid={pid} p={p} year={year} players={players} hcp2026={hcp2026} isAdmin={isAdmin} />
        ) : (
          <div style={{...S.card,...S.empty,padding:"36px 12px"}} className="solo-movil">Sin tarjetas en {year}.</div>
        )}
      </div>

      <div className={secClase("hoyos")}>
        {/* Score Distribution */}
        <div style={S.card}>
          <Banda>Distribución de resultados</Banda>
          <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(88px,1fr))",gap:8}}>
            {[{l:"Eagle o mejor",c:stats.eagles,clr:"#8a6508"},{l:"Birdie",c:stats.birdies,clr:"#1f6f43"},{l:"Par",c:stats.pars,clr:"#1f2937"},{l:"Bogey",c:stats.bogeys,clr:"#2f5f9e"},{l:"Doble o más",c:stats.doubles,clr:"#9b2c2c"}].map(x=>(
              <div key={x.l} style={{textAlign:"center",padding:"12px 4px",backgroundColor:"#f9fafb",borderRadius:10}}>
                <div style={{width:12,height:12,borderRadius:"50%",backgroundColor:x.clr,margin:"0 auto 6px"}}></div>
                <div style={{fontSize:24,fontWeight:800}}>{x.c}</div>
                <div style={{fontSize:13,color:"#374151",fontWeight:600}}>{x.l}</div>
                <div style={{fontSize:13,color:"#374151"}}>{stats.holesPlayed?((x.c/stats.holesPlayed)*100).toFixed(0)+"%":"-"}</div>
              </div>
            ))}
          </div>
        </div>

        {/* Hole Averages: dos filas (ida y vuelta) para que las 18 barras quepan en el celular */}
        <div style={S.card}>
          <Banda>Promedio de golpes por hoyo</Banda>
          <div className="denso" style={{display:"grid",gap:16}}>
            {[0, 9].map(desde => (
              <div key={desde}>
                <div style={{fontSize:14,fontWeight:700,color:"#374151",marginBottom:4}}>{desde ? "Vuelta" : "Ida"}</div>
                <div style={{display:"flex",gap:4,alignItems:"flex-end",height:150}}>
                  {stats.holeAverages.slice(desde, desde + 9).map((avg, k) => {
                    const i = desde + k;
                    return (
                      <div key={i} style={{flex:1,minWidth:0,display:"flex",flexDirection:"column",alignItems:"center",height:"100%",justifyContent:"flex-end"}}>
                        <div style={{fontSize:13,color:"#1f2937",marginBottom:3,fontWeight:700}}>{avg>0?avg.toFixed(1):"-"}</div>
                        <div style={{width:"100%",maxWidth:34,borderRadius:"4px 4px 0 0",backgroundColor:scoreColor(Math.round(avg),COURSE.pars[i]),height:avg>0?`${(avg/(maxAvg+1))*100}%`:"0%",minHeight:2,transition:"height 0.3s"}}></div>
                        <div style={{fontSize:15,fontWeight:800,marginTop:4,color:"#1f2937"}}>{i+1}</div>
                        <div style={{fontSize:12.5,color:"#374151",whiteSpace:"nowrap"}}>P{COURSE.pars[i]}</div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
          <LeyendaGolpes />
        </div>
      </div>
    </div>
  );
}

// ======== COMPARE ========
// Mismos tonos de las líneas del gráfico, más oscuros para que el nombre en blanco se lea
// Puntos netos de cada jugador, fecha por fecha y año por año, con los mismos puntos del ranking.
// El Abierto de Verano no entra: es amistoso y se borra.
function netosPorAnio(players, allRounds, temporadas, hcp2026, hcpPorAnio) {
  const anios = [...new Set((allRounds || []).map(roundYear))].filter(y => y && !(temporadas && temporadas[y] && temporadas[y].verano)).sort((a, b) => b - a);
  return anios.map(y => {
    const m = {};
    if (y === 2025) Object.entries(ANNUAL_2025 || {}).forEach(([pid, a]) => { m[pid] = (a && a.netPts) || {}; });
    else {
      const yr = allRounds.filter(r => roundYear(r) === y).sort((a, b) => new Date(a.date) - new Date(b.date));
      computeRankingsFromRounds(players, yr, y, conTemporadas(y >= 2027 ? (hcpPorAnio[y] || {}) : hcp2026, hcpPorAnio)).forEach(p => { m[p.id] = p.netByMonth; });
    }
    return { y, m };
  });
}
function dueloEntre(a, b, netos) {
  const porAnio = netos.map(({ y, m }) => {
    const A = m[a] || {}, B = m[b] || {};
    const fechas = ordenarRondas(Object.keys(A).filter(k => B[k] != null)).map(k => ({ k, a: A[k], b: B[k] }));
    return { y, fechas, ga: fechas.filter(f => f.a > f.b).length, gb: fechas.filter(f => f.b > f.a).length };
  }).filter(x => x.fechas.length);
  const suma = (f) => porAnio.reduce((t, x) => t + f(x), 0);
  const n = suma(x => x.fechas.length), ga = suma(x => x.ga), gb = suma(x => x.gb);
  return { porAnio, n, ga, gb, em: n - ga - gb };
}
const MESES_LARGOS = { Mar: "Marzo", Abr: "Abril", May: "Mayo", Jun: "Junio", Jul: "Julio", Ago: "Agosto", Sep: "Septiembre", Oct: "Octubre", Nov: "Noviembre", Dic: "Diciembre" };
const nombreFecha = (k) => (k.includes(" - ") ? k.split(" - ")[1] : MESES_LARGOS[k] || k.replace(/^Adic /, "Adicional "));
function DueloCard({ jugadores, netos }) {
  const [abierto, setAbierto] = useState(false);
  const nombres = jugadores.map(j => j.name), corto = (j) => nombreBreve(j.name, nombres);
  const pares = [];
  jugadores.forEach((a, i) => jugadores.slice(i + 1).forEach(b => pares.push([a, b, dueloEntre(a.id, b.id, netos)])));
  const empates = (n) => (n === 1 ? "1 empate" : `${n} empates`);
  const verde = "#1a472a", gris = "#374151";
  if (pares.length === 1) {
    const [a, b, d] = pares[0];
    const lado = (j, g, gana) => (
      <div style={{ textAlign: "center", minWidth: 0 }}>
        <div style={{ fontSize: 16.5, fontWeight: 700, color: gana ? verde : "#1f2937", lineHeight: 1.25 }}>{j.name}</div>
        <div style={{ fontSize: 44, fontWeight: 800, lineHeight: 1.15, color: gana ? verde : "#566272" }}>{g}</div>
      </div>
    );
    return (
      <div style={S.card}>
        <Banda sub="Quién hizo más puntos netos en cada fecha que jugaron los dos">Duelo</Banda>
        {!d.n ? <div style={{ fontSize: 16, color: gris }}>Todavía no han jugado la misma fecha.</div> : <>
          <div style={{ display: "grid", gridTemplateColumns: "1fr auto 1fr", alignItems: "end", gap: 8 }}>
            {lado(a, d.ga, d.ga > d.gb)}
            <div aria-hidden="true" style={{ fontSize: 28, fontWeight: 700, color: "#6b7280", paddingBottom: 8 }}>–</div>
            {lado(b, d.gb, d.gb > d.ga)}
          </div>
          <div style={{ textAlign: "center", fontSize: 15.5, color: gris, marginTop: 4 }}>{d.n === 1 ? "1 fecha en común" : `${d.n} fechas en común`}{d.em ? ` · ${empates(d.em)}` : ""}</div>
          {d.porAnio.length > 1 && <div style={{ display: "flex", justifyContent: "center", gap: 8, flexWrap: "wrap", marginTop: 10 }}>
            {d.porAnio.map(x => <span key={x.y} style={{ fontSize: 15.5, color: "#1f2937", backgroundColor: "#f7f3e9", border: "1px solid #e6dcc6", borderRadius: 8, padding: "4px 12px" }}>{x.y}: <b>{x.ga} – {x.gb}</b></span>)}
          </div>}
          <button aria-expanded={abierto} style={{ ...S.link, display: "block", width: "100%", minHeight: 44, marginTop: 6, textAlign: "center" }} onClick={() => setAbierto(v => !v)}>{abierto ? "Ocultar las fechas" : "Ver fecha por fecha"}</button>
          {abierto && d.porAnio.map(x => (
            <div key={x.y} style={{ marginTop: 6 }}>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", padding: "6px 0", borderBottom: "2px solid #d5dae0", fontSize: 14.5, fontWeight: 700, color: gris }}>
                <span>{x.y}</span><span style={{ textAlign: "center" }}>{corto(a)}</span><span style={{ textAlign: "center" }}>{corto(b)}</span>
              </div>
              {x.fechas.map(f => (
                <div key={f.k} style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", alignItems: "center", padding: "7px 0", borderBottom: "1px solid #e9ecef", fontSize: 16 }}>
                  <span style={{ color: "#1f2937" }}>{nombreFecha(f.k)}</span>
                  {[[f.a, f.b], [f.b, f.a]].map(([v, o], i) => <span key={i} style={{ textAlign: "center", fontWeight: v > o ? 800 : 500, color: v > o ? verde : gris }}>{v}{v > o ? <span aria-label="ganó"> ✓</span> : ""}</span>)}
                </div>
              ))}
            </div>
          ))}
        </>}
      </div>
    );
  }
  return (
    <div style={S.card}>
      <Banda sub="Quién hizo más puntos netos en cada fecha que jugaron los dos">Duelos</Banda>
      {pares.map(([a, b, d], i) => (
        <div key={a.id + b.id} style={{ padding: "10px 0", borderTop: i ? "1px solid #d5dae0" : "none" }}>
          <div style={{ display: "grid", gridTemplateColumns: "1fr auto 1fr", alignItems: "center", gap: 10, fontSize: 16.5 }}>
            <span style={{ textAlign: "right", fontWeight: d.ga > d.gb ? 800 : 500, color: d.ga > d.gb ? verde : gris }}>{corto(a)}</span>
            <b style={{ fontSize: 21, whiteSpace: "nowrap" }}>{d.n ? `${d.ga} – ${d.gb}` : "—"}</b>
            <span style={{ fontWeight: d.gb > d.ga ? 800 : 500, color: d.gb > d.ga ? verde : gris }}>{corto(b)}</span>
          </div>
          <div style={{ textAlign: "center", fontSize: 14.5, color: gris }}>{!d.n ? "No han jugado la misma fecha" : `${d.n === 1 ? "1 fecha" : `${d.n} fechas`}${d.em ? ` · ${empates(d.em)}` : ""}`}</div>
        </div>
      ))}
    </div>
  );
}
const COLORES_CMP_FUERTES = ["#1f6f43","#2f5f9e","#8a6508","#9b2c2c"];
function Compare({rankings, cmpIds, setCmpIds, rounds, allRounds, players, hcp2026, temporadas, hcp2026Base, hcpPorAnio, histLoaded}) {
  // Elegir y ver van por separado: antes el resultado quedaba debajo de la lista completa de jugadores
  const [viendo, setViendo] = useState(cmpIds.length >= 2);
  const ver = (v) => { setViendo(v); try { window.scrollTo(0, 0); } catch {} };
  const netos = useMemo(() => netosPorAnio(players, allRounds, temporadas, hcp2026Base, hcpPorAnio), [players, allRounds, temporadas, hcp2026Base, hcpPorAnio, histLoaded]);
  const colors = ["#3f6d4e","#4a6a94","#8a6508","#a8322d"];
  const toggle = pid => {
    if (cmpIds.includes(pid)) setCmpIds(cmpIds.filter(x=>x!==pid));
    else if (cmpIds.length < 4) setCmpIds([...cmpIds, pid]);
  };

  // Sorted rounds for charts
  const sortedRounds = useMemo(() =>
    [...rounds].sort((a,b) => new Date(a.date||0)-new Date(b.date||0)),
  [rounds]);

  // All rounds sorted for full HCP history
  const allSorted = useMemo(() =>
    [...(allRounds||rounds)].sort((a,b) => new Date(a.date||0)-new Date(b.date||0)),
  [allRounds, rounds]);

  const monthMap = {"Marzo":"Mar","Abril":"Abr","Mayo":"May","Junio":"Jun","Julio":"Jul","Agosto":"Ago","Septiembre":"Sep","Octubre":"Oct","Noviembre":"Nov","Diciembre":"Dic","Adicional 1":"Adic 1","Adicional 2":"Adic 2"};

  const compared = useMemo(() => cmpIds.map((pid,ci) => {
    const p = rankings.find(x=>x.id===pid);
    if (!p) return null;
    // Hole averages
    const holeAvg = Array(18).fill(0);
    const holeCounts = Array(18).fill(0);
    rounds.forEach(r => {
      if (!r.scores?.[pid]) return;
      r.scores[pid].forEach((s,i) => { if (s>0) { holeAvg[i]+=s; holeCounts[i]++; } });
    });

    // Accumulated net points per round (chronological)
    let cumPts = 0;
    const ptsPerRound = sortedRounds
      .filter(r => r.scores?.[pid])
      .map(r => {
        let net = 0;
        const rIdx = sortedRounds.indexOf(r);
        const hcp = roundYear(r) >= 2026
          ? calcDynamicHcp(pid, r.id, sortedRounds.filter(x=>roundYear(x)>=2026), players, hcp2026)
          : (p.handicap||18);
        r.scores[pid].forEach((s,i) => { net += stablefordNet(s, COURSE.pars[i], hcp, COURSE.handicapIndex[i]); });
        cumPts += net;
        return { roundName: r.name, pts: net, cumPts };
      });

    // Full HCP history across all years
    const hcpHistory = [];
    const r2025 = allSorted.filter(r => roundYear(r)===2025 && r.scores?.[pid]);
    const r2026 = allSorted.filter(r => roundYear(r)>=2026);
    r2025.forEach(r => {
      const gb = p.grossByMonth||{};
      let hcp = null;
      if (gb[r.name]!=null) hcp = 36-gb[r.name];
      else for (const [full,abbr] of Object.entries(monthMap)) {
        if ((r.name.includes(full)||r.name.includes(abbr)) && gb[abbr]!=null) { hcp=36-gb[abbr]; break; }
      }
      if (hcp!==null) hcpHistory.push({roundName:r.name, hcp, year:2025});
    });
    r2026.forEach((r,rIdx) => {
      if (!r.scores?.[pid]) return;
      hcpHistory.push({roundName:r.name, hcp:calcDynamicHcp(pid,r.id,r2026,players,hcp2026), year:roundYear(r)});
    });

    return {...p, color:colors[ci], holeAverages:holeAvg.map((s,i)=>holeCounts[i]?s/holeCounts[i]:0), ptsPerRound, hcpHistory};
  }).filter(Boolean), [cmpIds, rankings, rounds, sortedRounds, allSorted, players, hcp2026]);

  // All round labels for points chart
  const allRoundLabels = useMemo(() =>
    sortedRounds.map(r => r.name.split(" - ")[0]),
  [sortedRounds]);

  // SVG points chart
  const PointsChart = () => {
    if (!compared.length || !sortedRounds.length) return null;
    const W=360, H=190, PAD=18;
    const maxPts = Math.max(...compared.flatMap(c=>c.ptsPerRound.map(x=>x.cumPts)), 1);
    const xStep = (W-PAD*2) / Math.max(sortedRounds.length-1, 1);
    const yScale = v => PAD + ((maxPts-v)/(maxPts||1))*(H-PAD*2);
    return (
      <div style={{overflowX:"auto"}}>
        <svg viewBox={`0 0 ${W+30} ${H}`} style={{width:"100%",maxWidth:640,height:"auto",display:"block"}}>
          {compared.map(c => {
            const pts = c.ptsPerRound;
            if (!pts.length) return null;
            const points = pts.map(({roundName, cumPts}) => {
              const rIdx = sortedRounds.findIndex(r=>r.name===roundName);
              return `${PAD+rIdx*xStep},${yScale(cumPts)}`;
            }).join(" ");
            return (
              <g key={c.id}>
                <polyline points={points} fill="none" stroke={c.color} strokeWidth="2" strokeLinejoin="round" />
                {pts.map(({roundName,cumPts},i) => {
                  const rIdx = sortedRounds.findIndex(r=>r.name===roundName);
                  const isLast = i===pts.length-1;
                  return (
                    <g key={i}>
                      <circle cx={PAD+rIdx*xStep} cy={yScale(cumPts)} r={isLast?5:3} fill={c.color} stroke="#fff" strokeWidth="1.5"/>
                      {isLast && <text x={PAD+rIdx*xStep+6} y={yScale(cumPts)+4} fontSize="12" fill={c.color} fontWeight="bold">{cumPts}</text>}
                    </g>
                  );
                })}
              </g>
            );
          })}
          {/* X axis labels */}
          {sortedRounds.map((r,i) => (
            <text key={i} x={PAD+i*xStep} y={H-1} textAnchor="middle" fontSize="12" fill="#374151">
              {rondaCorta(r.name)}
            </text>
          ))}
        </svg>
      </div>
    );
  };

  // SVG HCP chart for compare
  const HcpCompareChart = () => {
    if (!compared.length) return null;
    const allHcps = compared.flatMap(c=>c.hcpHistory.map(h=>h.hcp));
    if (!allHcps.length) return null;
    const W=360, H=170, PAD=18;
    // Eje en orden de fecha y con 2025 y 2026 separados (antes "T1" de ambos años caía en el mismo punto)
    const clave = (h) => `${h.year}|${h.roundName}`;
    const usadas = new Set(compared.flatMap(c=>c.hcpHistory.map(clave)));
    const allLabels = [...new Set(allSorted.map(r => `${roundYear(r)}|${r.name}`))].filter(k => usadas.has(k));
    const cambioAnio = allLabels.map((k,i) => i > 0 && k.split("|")[0] !== allLabels[i-1].split("|")[0] ? i : -1).filter(i => i > 0);
    const min=Math.max(0,Math.min(...allHcps)-2), max=Math.max(...allHcps)+2;
    const xStep=(W-PAD*2)/Math.max(allLabels.length-1,1);
    const yScale=v=>PAD+((max-v)/(max-min||1))*(H-PAD*2);
    return (
      <div style={{overflowX:"auto"}}>
        <svg viewBox={`0 0 ${W+30} ${H}`} style={{width:"100%",maxWidth:640,height:"auto",display:"block"}}>
          {compared.map(c => {
            if (!c.hcpHistory.length) return null;
            const pts = c.hcpHistory.map((h)=>{
              const idx=allLabels.indexOf(clave(h));
              return `${PAD+idx*xStep},${yScale(h.hcp)}`;
            }).join(" ");
            return (
              <g key={c.id}>
                <polyline points={pts} fill="none" stroke={c.color} strokeWidth="2" strokeLinejoin="round"/>
                {c.hcpHistory.map((h,i)=>{
                  const hcp=h.hcp;
                  const idx=allLabels.indexOf(clave(h));
                  const isLast=i===c.hcpHistory.length-1;
                  return (
                    <g key={i}>
                      <circle cx={PAD+idx*xStep} cy={yScale(hcp)} r={isLast?5:3} fill={c.color} stroke="#fff" strokeWidth="1.5"/>
                      {isLast && <text x={PAD+idx*xStep+6} y={yScale(hcp)+4} fontSize="12" fill={c.color} fontWeight="bold">{hcp}</text>}
                    </g>
                  );
                })}
              </g>
            );
          })}
          {cambioAnio.map(i => (
            <g key={"a"+i}>
              <line x1={PAD+(i-0.5)*xStep} y1={4} x2={PAD+(i-0.5)*xStep} y2={H-16} stroke="#6b7280" strokeWidth="1.5" strokeDasharray="3,3" />
              <text x={PAD+(i-0.5)*xStep+4} y={12} fontSize="12" fontWeight="700" fill="#374151">{allLabels[i].split("|")[0]}</text>
            </g>
          ))}
          {allLabels.map((l,i)=>(allLabels.length <= 13 || i % 2 === 0) && (
            <text key={i} x={PAD+i*xStep} y={H-1} textAnchor="middle" fontSize="12" fill="#374151">
              {rondaCorta(l.split("|")[1])}
            </text>
          ))}
        </svg>
      </div>
    );
  };

  return (
    <div style={S.view}>
      <div style={S.hdr}><h1 style={S.title}>Comparar Jugadores</h1><p style={S.sub}>{viendo ? "Historial y números lado a lado" : <>Elige de 2 a 4 jugadores{cmpIds.length ? ` · llevas ${cmpIds.length}` : ""}</>}</p></div>
      {viendo && compared.length >= 2 ? (
        <div style={{...S.card,display:"flex",alignItems:"center",justifyContent:"space-between",gap:10,padding:"10px 14px"}}>
          <div style={{display:"flex",flexWrap:"wrap",gap:"2px 16px",fontSize:16,fontWeight:600,color:"#111827",lineHeight:1.4,minWidth:0}}>{compared.map((c,i) => <span key={c.id} style={{whiteSpace:"nowrap"}}><span aria-hidden="true" style={{display:"inline-block",width:11,height:11,borderRadius:"50%",backgroundColor:COLORES_CMP_FUERTES[i],marginRight:6}} />{nombreBreve(c.name, compared.map(x => x.name))}</span>)}</div>
          <button style={{...S.btn,...S.btnS,flexShrink:0}} onClick={()=>ver(false)}>Cambiar</button>
        </div>
      ) : <div style={S.card}>
        <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fill,minmax(140px,1fr))",gap:8}}>
          {[...rankings].sort((a,b)=>a.name.localeCompare(b.name,"es")).map(p => {
            const idx = cmpIds.indexOf(p.id);
            const sel = idx >= 0;
            return <button key={p.id} aria-pressed={sel} style={{...S.chip,borderRadius:12,textAlign:"left",padding:"8px 12px",lineHeight:1.2,...(sel?{backgroundColor:COLORES_CMP_FUERTES[idx],color:"#fff",borderColor:COLORES_CMP_FUERTES[idx],fontWeight:700}:{})}} onClick={()=>toggle(p.id)}>{sel ? "✓ " : ""}{p.name}</button>;
          })}
        </div>
        {compared.length >= 2 && <div className="sobre-menu" style={{position:"sticky",bottom:12,paddingTop:12,zIndex:5}}>
          <button style={{...S.btn,...S.btnP,width:"100%",minHeight:54,fontSize:17,boxShadow:"0 4px 14px rgba(17,24,39,0.35)"}} onClick={()=>ver(true)}>Comparar {compared.length} jugadores</button>
        </div>}
      </div>}

      {viendo && compared.length >= 2 && (
        <>
          <DueloCard key={cmpIds.join()} jugadores={compared} netos={netos} />
          {/* Points accumulated per round */}
          <div style={S.card}>
            <Banda>Puntos Netos Acumulados por Ronda</Banda>
          <div style={{ marginBottom: 10 }}><div style={{display:"flex",gap:10,flexWrap:"wrap"}}>
                {compared.map(c=>(
                  <div key={c.id} style={{display:"flex",alignItems:"center",gap:5,fontSize:12}}>
                    <div style={{width:12,height:3,borderRadius:2,backgroundColor:c.color}}/>
                    <span style={{color:c.color,fontWeight:600}}>{nombreBreve(c.name, compared.map(x => x.name))}</span>
                  </div>
                ))}
              </div></div>
            <PointsChart />
          </div>

          {/* HCP evolution comparison */}
          <div style={S.card}>
            <Banda>Evolución HCP</Banda>
          <div style={{ marginBottom: 10 }}><div style={{display:"flex",gap:10,flexWrap:"wrap"}}>
                {compared.map(c=>(
                  <div key={c.id} style={{display:"flex",alignItems:"center",gap:5,fontSize:12}}>
                    <div style={{width:12,height:3,borderRadius:2,backgroundColor:c.color}}/>
                    <span style={{color:c.color,fontWeight:600}}>{nombreBreve(c.name, compared.map(x => x.name))}: {c.hcpHistory[c.hcpHistory.length-1]?.hcp ?? c.handicap}</span>
                  </div>
                ))}
              </div></div>
            <HcpCompareChart />
          </div>

          {/* Stats table */}
          <div style={S.card}>
            <Banda>Estadísticas</Banda>
            <div style={S.tblWrap}><table style={S.tbl} className="tabla-ronda"><thead><tr>
              <th style={{...S.th,textAlign:"left"}}>Métrica</th>
              {compared.map(c=><th key={c.id} style={{...S.th,color:c.color,whiteSpace:"normal",textTransform:"none",letterSpacing:0}}>{nombreBreve(c.name, compared.map(x => x.name))}</th>)}
            </tr></thead><tbody>
              {[
                {l:"HCP actual",f:c=>c.currentHcp??c.handicap},
                {l:"Tarjetas",f:c=>c.tarjetas},
                {l:"Pts Ranking",f:c=>c.totalNet},
                {l:"Prom Neto",f:c=>c.avgNet?.toFixed(1)},
                {l:"Prom Gross",f:c=>c.avgGross?.toFixed(1)},
              ].map(row=>(
                <tr key={row.l} style={S.tr}><td style={{...S.td,textAlign:"left",fontWeight:600,whiteSpace:"normal"}}>{row.l}</td>{compared.map(c=><td key={c.id} style={S.td}>{row.f(c)}</td>)}</tr>
              ))}
            </tbody></table></div>
          </div>

          {/* Hole averages table */}
          <div style={S.card}>
            <Banda>Promedio por Hoyo</Banda>
            <div style={S.tblWrap}><table style={S.tbl}><thead><tr>
              <th style={S.thS}>Hoyo</th><th style={S.thS}>Par</th>
              {compared.map(c=><th key={c.id} style={{...S.thS,color:c.color,whiteSpace:"normal"}}>{nombreBreve(c.name, compared.map(x => x.name))}</th>)}
            </tr></thead><tbody>
              {Array.from({length:18},(_,i)=>(
                <tr key={i} style={S.tr}>
                  <td style={{...S.tdS,fontWeight:600}}>{i+1}</td>
                  <td style={S.tdS}>{COURSE.pars[i]}</td>
                  {compared.map(c=><td key={c.id} style={{...S.tdS,fontWeight:600,color:scoreColor(Math.round(c.holeAverages[i]),COURSE.pars[i])}}>{c.holeAverages[i]>0?c.holeAverages[i].toFixed(1):"-"}</td>)}
                </tr>
              ))}
            </tbody></table></div>
          </div>
        </>
      )}
    </div>
  );
}

// ======== UPLOAD ========
// Compress photo for DISPLAY (preview while entering scores)
function compressPhoto(file, maxDim = 900, quality = 0.65) {
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => {
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        const w = Math.round(img.width * scale);
        const h = Math.round(img.height * scale);
        const canvas = document.createElement("canvas");
        canvas.width = w; canvas.height = h;
        canvas.getContext("2d").drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL("image/jpeg", quality));
      };
      img.src = e.target.result;
    };
    reader.readAsDataURL(file);
  });
}

// Foto para la base: 1000px / JPEG 0.6 (~45-70KB), legible. Hasta 2026 era 1200px / 0.75 (~120-150KB).
function compressPhotoForDB(dataUrl) {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      const scale = Math.min(1, 1000 / Math.max(img.width, img.height));
      const w = Math.round(img.width * scale);
      const h = Math.round(img.height * scale);
      const canvas = document.createElement("canvas");
      canvas.width = w; canvas.height = h;
      canvas.getContext("2d").drawImage(img, 0, 0, w, h);
      resolve(canvas.toDataURL("image/jpeg", 0.6));
    };
    img.src = dataUrl;
  });
}

// ======== PLAYER PHOTO UPLOAD (jugadores) ========
// Aviso (no bloquea): la temporada del año en curso ya cerró
function AvisoTemporadaCerrada() {
  const y = anioDeFecha(hoyISO()) || new Date().getFullYear();
  const fin = temporadaDe(y)?.fin || (y === 2026 ? "2026-12-07" : `${y}-12-31`);
  const h = new Date();
  const hoy = `${h.getFullYear()}-${String(h.getMonth() + 1).padStart(2, "0")}-${String(h.getDate()).padStart(2, "0")}`;
  if (hoy <= fin) return null;
  return (
    <div role="note" style={{backgroundColor:"#fffbeb",border:"1px solid #d9c48f",borderLeft:"5px solid #a66a1f",borderRadius:10,padding:"12px 14px",marginBottom:16,fontSize:16,color:"#7c2d12",lineHeight:1.4}}>
      <b>{esVerano(y) ? "El Abierto de Verano" : `La temporada ${y}`} cerró el {fechaLocal(fin).toLocaleDateString("es-CL",{day:"numeric",month:"long"})}.</b> Envía una tarjeta solo si se jugó hasta ese día.
    </div>
  );
}

function PlayerPhotoUpload({ players, enviarTarjetas, yearRounds, allRounds, pendingIndex, enVivo, guardarVivo, hcpData, enviarSolicitudes, salidas }) {
  // null = elegir · "vivo" = anotar hoyo a hoyo · "foto" = enviar la tarjeta al terminar
  const [modo, setModo] = useState(() => { const bv = lsGet(VIVO_BORRADOR_KEY, null); return bv && bv.id ? "vivo" : null; });
  const [step, setStep] = useState(1);
  const [date, setDate] = useState(hoyISO);
  const [count, setCount] = useState(null);
  const [selected, setSelected] = useState([]);
  const [baseRound, setBaseRound] = useState("");
  const [playerRound, setPlayerRound] = useState({});
  const [photo, setPhoto] = useState(null);
  const [sent, setSent] = useState(null);
  const [fallo, setFallo] = useState(null);
  const [sending, setSending] = useState(false);
  const [hcpFed, setHcpFed] = useState({});
  const [sug, setSug] = useState(null);
  const [conScores, setConScores] = useState(false);
  const [grid, setGrid] = useState({});

  const nameOf = pid => players.find(p => p.id === pid)?.name || pid;

  const reset = () => {
    setStep(1); setCount(null); setSelected([]); setBaseRound(""); setPlayerRound({}); setPhoto(null);
    setSug(null); setConScores(false); setGrid({});
  };
  const setCelda = (pid, h, v) => setGrid(g => { const row = [...(g[pid] || Array(18).fill(null))]; row[h] = v; return { ...g, [pid]: row }; });

  const togglePlayer = pid => setSelected(prev => {
    if (prev.includes(pid)) {
      setPlayerRound(pr => { const {[pid]:_, ...rest} = pr; return rest; });
      return prev.filter(x => x !== pid);
    }
    return [...prev, pid];
  });

  const roundOf = useCallback((pid) => playerRound[pid] || baseRound, [playerRound, baseRound]);

  // Rondas del año de la FECHA de la tarjeta (no del año elegido en el menú)
  const yrFecha = anioDeFecha(date) || new Date().getFullYear();
  const roundsAnio = useMemo(() => (allRounds || yearRounds || []).filter(r => roundYear(r) === yrFecha), [allRounds, yearRounds, yrFecha]);
  const nombresAnio = rondasAnio(yrFecha);
  const playersOfRound = useCallback((rn) => {
    const r = roundsAnio.find(x => x.name === rn);
    return r?.scores ? Object.keys(r.scores) : [];
  }, [roundsAnio]);

  const dupes = useMemo(
    () => selected.filter(pid => roundOf(pid) && playersOfRound(roundOf(pid)).includes(pid)),
    [selected, roundOf, playersOfRound]
  );

  const freeAdicionalFor = useCallback(
    (pid) => nombresAnio.filter(rn => /^(adicional|verano)/i.test(rn) && !playersOfRound(rn).includes(pid)).slice(0, nombresAnio.every(esFechaVerano) ? 1 : 99),
    [playersOfRound, nombresAnio]
  );


  // Al llegar al paso 3 sin ronda elegida: sugerir la del mes y mover a Adicional a quien ya la jugó
  useEffect(() => {
    if (step !== 3 || baseRound) return;
    const sg = sugerirRondas({ date, selected, roundsAnio, nombres: nombresAnio });
    setSug(sg);
    if (sg) { setBaseRound(sg.base); setPlayerRound(sg.excepciones); }
  }, [step]); // eslint-disable-line react-hooks/exhaustive-deps

  const handlePhoto = async f => {
    if (!f?.type?.startsWith("image/")) return;
    setPhoto(await compressPhoto(f));
  };

  const submit = async () => {
    if (!photo || !selected.length || !baseRound || sending) return;
    setSending(true); setFallo(null);
    try {
      const photoForDB = await compressPhotoForDB(photo);
      // Si la tarjeta se divide en varias rondas, se manda una solicitud por ronda
      const grupos = {};
      selected.forEach(pid => { const rn = roundOf(pid); (grupos[rn] = grupos[rn] || []).push(pid); });
      const stamp = Date.now();
      let i = 0;
      const entradas = [];
      for (const [rn, pids] of Object.entries(grupos)) {
        const nombres = pids.map(nameOf);
        // Scores opcionales del jugador: sólo de quienes tienen los 18 hoyos
        const scores = {};
        if (conScores) pids.forEach(pid => {
          const row = grid[pid];
          if (row && row.length === 18 && row.every(v => v !== null && v !== undefined)) scores[pid] = row.map(v => Number(v) || 0);
        });
        const fedG = (anioDeFecha(date) || 0) >= HCP_2027_DESDE ? fedLimpio(pids, hcpFed) : {};
        entradas.push({
          ...(Object.keys(scores).length ? { scores } : {}),
          ...(Object.keys(fedG).length ? { hcpFed: fedG } : {}),
          id: "req" + stamp + "-" + (++i),
          roundName: rn,
          date,
          playerIds: pids,
          playerNames: nombres.join(", "),
          // compatibilidad con solicitudes de un solo jugador
          playerId: pids[0],
          playerName: nombres.join(", "),
          photo: photoForDB,
          submittedAt: new Date().toISOString(),
          status: "pending",
        });
      }
      const res = await enviarTarjetas(entradas);
      const nR = Object.keys(grupos).length;
      // Si quedó guardada en el teléfono, lo dice el recuadro "Tarjeta por enviar"
      if (res === "enviada") {
        setSent(`Tarjeta enviada — ${selected.length} jugador${selected.length>1?"es":""}${nR>1?` en ${nR} rondas`:""}`);
        setTimeout(() => setSent(null), 6000);
      }
      reset();
      try { window.scrollTo(0, 0); } catch {}
    } catch (e) {
      setFallo(e && e.message === "TIMEOUT" ? "Sin señal: la tarjeta todavía no se envía. No cierres esta pantalla y toca Enviar otra vez cuando tengas señal." : "No se pudo enviar. Toca Enviar otra vez.");
    } finally {
      setSending(false);
    }
  };

  const PASOS = ["Cuántos jugaron", "Quiénes jugaron", "Qué ronda", "Foto"];

  if (modo === "vivo") return <TarjetaEnVivo players={players} allRounds={allRounds || yearRounds} enVivo={enVivo} guardarVivo={guardarVivo} enviarSolicitudes={enviarSolicitudes} hcpData={hcpData} salidas={salidas} volver={() => setModo(null)} />;
  if (modo === null) {
    const opcion = { ...S.card, display: "block", width: "100%", textAlign: "left", cursor: "pointer", padding: "16px 16px", border: "1px solid #6b7280" };
    return (
      <div style={S.view}>
        <div style={S.hdr}>
          <h1 style={S.title}>Tarjeta</h1>
          <p style={S.sub}>Dos formas de entregar tu resultado. En ambas, el administrador lo revisa antes de que cuente.</p>
        </div>
        <AvisoTemporadaCerrada />
        <TarjetasPorEnviar players={players} />
        <TarjetasEnRevision pendingIndex={pendingIndex} players={players} />
        <button style={opcion} onClick={() => setModo("vivo")}>
          <div style={{ fontSize: 18, fontWeight: 800, color: "#1a472a" }}>Anotar mientras juego</div>
          <div style={{ fontSize: 15.5, color: "#374151", marginTop: 4 }}>Vas marcando los golpes hoyo a hoyo. Los demás lo ven en Inicio.</div>
        </button>
        <button style={opcion} onClick={() => setModo("foto")}>
          <div style={{ fontSize: 18, fontWeight: 800, color: "#1a472a" }}>Enviar la tarjeta al terminar</div>
          <div style={{ fontSize: 15.5, color: "#374151", marginTop: 4 }}>Con la foto de la tarjeta de papel.</div>
        </button>
      </div>
    );
  }

  return (
    <div style={S.view}>
      <div style={S.hdr}>
        <h1 style={S.title}>Enviar tarjeta</h1>
        <p style={S.sub}>Paso a paso. Si además ingresas los golpes, el admin solo tiene que revisarlos.</p>
      </div>
      {step === 1 && <AvisoTemporadaCerrada />}
      {step === 1 && <TarjetasPorEnviar players={players} />}
      {step === 1 && <TarjetasEnRevision pendingIndex={pendingIndex} players={players} />}

      {sent && (
        <div style={{backgroundColor:"#f1f7f2",border:"1px solid #a9cdb5",borderRadius:10,padding:"14px 18px",marginBottom:16,textAlign:"center"}}>
          <span style={{color:"#065f46",fontWeight:700,fontSize:17}}>✅ {sent}. El admin la revisará pronto.</span>
        </div>
      )}

      <Stepper labels={PASOS} current={step} onGoTo={setStep} />

      {step === 1 && (
        <>
          <StepCantidad date={date} setDate={setDate} count={count} setCount={setCount} />
          <StepNav onBack={()=>setModo(null)} onNext={()=>setStep(2)} nextDisabled={!count || !date} />
        </>
      )}

      {step === 2 && (
        <>
          <StepJugadores players={players} count={count} selected={selected} onToggle={togglePlayer} yaCargadosEn={[]} />
          <StepNav onBack={()=>setStep(1)} onNext={()=>setStep(3)} nextDisabled={selected.length !== count}
            aviso={selected.length > 0 && selected.length !== count ? `Faltan ${count - selected.length} de ${count} jugadores` : null} />
        </>
      )}

      {step === 3 && (
        <>
          <AvisoSugerencia sug={sug} nameOf={nameOf} date={date} />
          <StepRondas
            players={players} selected={selected}
            baseRound={baseRound} setBaseRound={setBaseRound}
            playerRound={playerRound} setPlayerRound={setPlayerRound}
            roundOf={roundOf} playersOfRound={playersOfRound} freeAdicionalFor={freeAdicionalFor}
            dupes={dupes} overwriteOk={{}} setOverwriteOk={null} bloquea={false} nombres={nombresAnio}
          />
          {(anioDeFecha(date) || 0) >= HCP_2027_DESDE && baseRound && <PreguntaHcpFed sel={selected} nameOf={nameOf}
            hcpApp={(pid) => (hcpData ? calcDynamicHcp(pid, "__after__" + date, allRounds, players, hcpData) : null)}
            valores={hcpFed} setValor={(pid, v) => setHcpFed(h => ({ ...h, [pid]: v }))} />}
          <StepNav onBack={()=>setStep(2)} onNext={()=>setStep(4)} nextDisabled={!baseRound} nextLabel="Adjuntar foto →" />
        </>
      )}

      {step === 4 && (
        <>
          <div style={S.card}>
            <Banda>Foto de la Tarjeta <span style={{color:"#a8322d",fontSize:12}}>*obligatoria</span></Banda>
            <div style={{padding:"9px 12px",backgroundColor:"#f9fafb",borderRadius:8,fontSize:12,color:"#374151",marginBottom:12}}>
              {selected.map(pid => <div key={pid}><b>{nameOf(pid)}</b> · {roundOf(pid)}</div>)}
              <div style={{color:"#374151",marginTop:4}}>{new Date(date+"T12:00:00").toLocaleDateString("es-CL",{day:"numeric",month:"long",year:"numeric"})}</div>
            </div>
            {photo ? (
              <div style={{textAlign:"center"}}>
                <img src={photo} alt="Tarjeta" style={{maxWidth:"100%",maxHeight:300,borderRadius:10,border:"1px solid #d5dae0"}} />
                <button style={{...S.btn,...S.btnS,marginTop:10,fontSize:12,padding:"8px 16px"}} onClick={()=>setPhoto(null)}>✕ Quitar foto</button>
              </div>
            ) : (
              <div style={{display:"flex",gap:10,flexWrap:"wrap"}}>
                <label style={{flex:1,minWidth:130,display:"flex",flexDirection:"column",alignItems:"center",gap:6,padding:"20px 12px",borderRadius:10,border:"2px dashed #c4cbd2",backgroundColor:"#f1f3f5",cursor:"pointer",textAlign:"center"}}>
                  <span style={{fontSize:32}}>📷</span>
                  <span style={{fontSize:13,fontWeight:600,color:"#1a472a"}}>Sacar foto</span>
                  <span style={{fontSize:11,color:"#374151"}}>Cámara del celular</span>
                  <input type="file" accept="image/*" capture="environment" style={{display:"none"}} onChange={e=>handlePhoto(e.target.files[0])} />
                </label>
                <label style={{flex:1,minWidth:130,display:"flex",flexDirection:"column",alignItems:"center",gap:6,padding:"20px 12px",borderRadius:10,border:"2px dashed #d1d5db",backgroundColor:"#f9fafb",cursor:"pointer",textAlign:"center"}}>
                  <span style={{fontSize:32}}>🖼️</span>
                  <span style={{fontSize:13,fontWeight:600,color:"#374151"}}>Desde galería</span>
                  <span style={{fontSize:11,color:"#374151"}}>Elegir archivo</span>
                  <input type="file" accept="image/*" style={{display:"none"}} onChange={e=>handlePhoto(e.target.files[0])} />
                </label>
              </div>
            )}
          </div>
          <div style={S.card}>
            <Banda>Golpes hoyo a hoyo (opcional)</Banda>
            {!conScores ? (
              <>
                <p style={{fontSize:12,color:"#374151",marginTop:0}}>Si los ingresas, el admin solo los revisa contra la foto en vez de transcribirlos.</p>
                <button style={{...S.btn,...S.btnS}} onClick={()=>{ setConScores(true); setGrid(g => Object.fromEntries(selected.map(pid => [pid, g[pid] || Array(18).fill(null)]))); }}>Ingresar golpes</button>
              </>
            ) : (
              <>
                <TecladoTarjeta sel={selected} grid={grid} onSet={setCelda} nameOf={nameOf} etiqueta={(pid)=>chipRonda(roundOf(pid))}
                  resumen={<ResumenTarjeta sel={selected} grid={grid} nameOf={nameOf} />} />
                <button style={{...S.btn,...S.btnS,marginTop:8,fontSize:12}} onClick={()=>{ setConScores(false); setGrid({}); }}>Quitar golpes</button>
              </>
            )}
          </div>
          <StepNav onBack={()=>setStep(3)} onNext={submit} nextDisabled={!photo || sending}
            nextLabel={sending ? "Enviando..." : "📤 Enviar al Admin"}
            aviso={fallo || (!photo ? "La foto de la tarjeta es obligatoria" : null)} />
        </>
      )}
    </div>
  );
}


// ======== TECLADO DE TARJETA (carga rápida desde el celular) ========
// La tarjeta se ve como la física (ida y vuelta, una fila por jugador) y se llena con un teclado
// propio: un toque por hoyo, avanza solo, sin abrir el teclado del teléfono.
// grid: { pid: Array(18) de número | null }  ·  0 = levantó (0 pts)  ·  onSet(pid, hoyo, valor|null)
function TecladoTarjeta({ sel, grid, onSet, nameOf, etiqueta, resumen, onListo, listoLabel = "Listo →", listoActivo, ordenInicial = "jugador" }) {
  useModoCarga(); // mientras el teclado está en pantalla se esconde la barra inferior
  const raiz = useRef(null);
  useEffect(() => {
    // Lleva la tarjeta arriba de la pantalla para que el teclado no la tape
    const el = raiz.current;
    if (!el) return;
    const y = el.getBoundingClientRect().top + window.scrollY - 64;
    window.scrollTo({ top: Math.max(0, y), behavior: "smooth" });
  }, []);
  const [cur, setCur] = useState(() => {
    const vacia = (p, h) => { const v = grid[sel[p]]?.[h]; return v === null || v === undefined || v === ""; };
    if (ordenInicial === "hoyo") { for (let h = 0; h < 18; h++) for (let p = 0; p < sel.length; p++) if (vacia(p, h)) return { p, h }; }
    else { for (let p = 0; p < sel.length; p++) for (let h = 0; h < 18; h++) if (vacia(p, h)) return { p, h }; }
    return { p: 0, h: 0 };
  });
  const [orden, setOrden] = useState(ordenInicial); // jugador: fila por fila como la tarjeta | hoyo: hoyo a hoyo
  const n = sel.length;
  const vacio = () => Array(18).fill(null);
  const p = Math.min(cur.p, Math.max(n - 1, 0));
  const c = { p, h: cur.h };

  const avanzar = (x) => {
    if (orden === "jugador") return x.h < 17 ? { p: x.p, h: x.h + 1 } : x.p < n - 1 ? { p: x.p + 1, h: 0 } : x;
    return x.p < n - 1 ? { p: x.p + 1, h: x.h } : x.h < 17 ? { p: 0, h: x.h + 1 } : x;
  };
  const retroceder = (x) => {
    if (orden === "jugador") return x.h > 0 ? { p: x.p, h: x.h - 1 } : x.p > 0 ? { p: x.p - 1, h: 17 } : x;
    return x.p > 0 ? { p: x.p - 1, h: x.h } : x.h > 0 ? { p: n - 1, h: x.h - 1 } : x;
  };
  const valor = (x) => grid[sel[x.p]]?.[x.h];
  const tecla = (k) => {
    if (!n) return;
    if (k === "<") return setCur(retroceder(c));
    if (k === ">") return setCur(avanzar(c));
    if (k === "del") {
      const v = valor(c);
      if (v === null || v === undefined || v === "") { const b = retroceder(c); onSet(sel[b.p], b.h, null); setCur(b); }
      else onSet(sel[c.p], c.h, null);
      return;
    }
    onSet(sel[c.p], c.h, k);
    setCur(avanzar(c));
  };
  useEffect(() => {
    const onKey = (e) => {
      if (e.target && /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return;
      if (/^[1-9]$/.test(e.key)) { e.preventDefault(); tecla(Number(e.key)); }
      else if (e.key === "0" || e.key === "-") { e.preventDefault(); tecla(0); }
      else if (e.key === "Backspace") { e.preventDefault(); tecla("del"); }
      else if (e.key === "ArrowRight") { e.preventDefault(); tecla(">"); }
      else if (e.key === "ArrowLeft") { e.preventDefault(); tecla("<"); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const bloque = (desde) => (
    <table style={{ width: "100%", borderCollapse: "collapse", tableLayout: "fixed", marginBottom: 8, backgroundColor: "#fff", borderRadius: 8, overflow: "hidden" }}>
      <colgroup><col style={{ width: "21%" }} />{Array.from({ length: 9 }, (_, i) => <col key={i} />)}<col style={{ width: "11%" }} /></colgroup>
      <tbody>
        <tr style={{ backgroundColor: "#3b4552", color: "#fff" }}>
          <td style={{ fontSize: 12, padding: "4px 4px", fontWeight: 700 }}>{desde ? "VUELTA" : "IDA"}</td>
          {Array.from({ length: 9 }, (_, i) => <td key={i} style={{ fontSize: 12, fontWeight: 700, textAlign: "center", padding: "4px 0" }}>{desde + i + 1}</td>)}
          <td style={{ fontSize: 12, fontWeight: 700, textAlign: "center" }}>{desde ? "IN" : "OUT"}</td>
        </tr>
        <tr style={{ backgroundColor: "#e9ecef" }}>
          <td style={{ fontSize: 12, padding: "2px 4px", color: "#374151" }}>Par</td>
          {COURSE.pars.slice(desde, desde + 9).map((x, i) => <td key={i} style={{ fontSize: 13, textAlign: "center", color: "#374151" }}>{x}</td>)}
          <td style={{ fontSize: 13, textAlign: "center", color: "#374151" }}>{COURSE.pars.slice(desde, desde + 9).reduce((a, b) => a + b, 0)}</td>
        </tr>
        {sel.map((pid, pi) => {
          const row = grid[pid] || vacio();
          const parte = row.slice(desde, desde + 9);
          const completo = parte.every(v => v !== null && v !== undefined && v !== "");
          const suma = parte.reduce((a, v) => a + (Number(v) || 0), 0);
          const { nombre, apellido } = nombreCorto(nameOf(pid));
          return (
            <tr key={pid} style={{ borderTop: "1px solid #d5dae0", backgroundColor: c.p === pi ? "#f1f3f5" : "#fff" }}>
              <td style={{ padding: "3px 4px", overflow: "hidden" }} onClick={() => setCur({ p: pi, h: desde })}>
                <div style={{ fontSize: 13, fontWeight: 700, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{nombre}</div>
                <div style={{ fontSize: 12.5, color: "#374151", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{apellido}</div>
                {etiqueta && !desde && etiqueta(pid)}
              </td>
              {parte.map((v, i) => {
                const h = desde + i;
                const activo = c.p === pi && c.h === h;
                const vacia = v === null || v === undefined || v === "";
                return (
                  <td key={i} onClick={() => setCur({ p: pi, h })}
                    style={{ textAlign: "center", height: 40, cursor: "pointer", padding: 0,
                      fontSize: 16, fontWeight: 800, color: v === 0 || v === "0" ? "#6b7280" : !vacia ? scoreColor(Number(v), COURSE.pars[h]) : "#d1d5db",
                      outline: activo ? "3px solid #1a472a" : "none", outlineOffset: -3,
                      backgroundColor: activo ? "#e7ebee" : undefined, borderLeft: "1px solid #e9ecef" }}>
                    {v === 0 || v === "0" ? "–" : vacia ? "·" : v}
                  </td>
                );
              })}
              <td style={{ textAlign: "center", fontSize: 13, fontWeight: 800, color: completo ? "#111827" : "#6b7280", borderLeft: "1px solid #d5dae0" }}>{suma || ""}</td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
  const kb = { height: 50, borderRadius: 10, border: "1px solid #d1d5db", backgroundColor: "#fff", fontSize: 20, fontWeight: 700, color: "#16202b", cursor: "pointer", touchAction: "manipulation" };
  // Igual que en la tarjeta: círculo = birdie, cuadrado = bogey, rellenos = eagle y doble bogey; el par dice "par"
  const parHoyo = COURSE.pars[c.h];
  const marcaTecla = (k) => {
    const d = k - parHoyo;
    if (d === 0) return <span style={{ display: "inline-flex", flexDirection: "column", alignItems: "center", lineHeight: 1 }}>{k}<span style={{ fontSize: 11, fontWeight: 600, color: "#374151", marginTop: 2 }}>par</span></span>;
    if (d < -2 || d > 2) return k;
    const col = scoreColor(k, parHoyo), lleno = Math.abs(d) === 2;
    return <span style={{ display: "inline-flex", alignItems: "center", justifyContent: "center", width: 36, height: 36, boxSizing: "border-box", borderRadius: d < 0 ? "50%" : 4,
      border: `2px solid ${col}`, backgroundColor: lleno ? col : "transparent", color: lleno ? "#fff" : col, lineHeight: 1 }}>{k}</span>;
  };
  if (!n) return null;
  return (
    <div className="denso" ref={raiz}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8, gap: 8, flexWrap: "wrap" }}>
        <div style={{ fontSize: 14, color: "#1f2937" }}>
          <b>{nameOf(sel[c.p])}</b> · hoyo <b>{c.h + 1}</b> (par {COURSE.pars[c.h]})
        </div>
        <div style={{ display: "flex", gap: 4 }}>
          {[["jugador", "Por jugador"], ["hoyo", "Por hoyo"]].map(([k, l]) => (
            <button key={k} onClick={() => setOrden(k)} style={{ ...S.chip, padding: "4px 12px", minHeight: 40, fontSize: 14, ...(orden === k ? { backgroundColor: "#1a472a", color: "#fff", borderColor: "#1a472a" } : {}) }}>{l}</button>
          ))}
        </div>
      </div>
      {bloque(0)}
      {bloque(9)}
      {resumen}
      <div style={{ position: "sticky", bottom: 0, backgroundColor: "#eef0f2", padding: "8px 0 10px", borderTop: "1px solid #d5dae0", zIndex: 5 }} className="teclado-tarjeta pie-fijo">
        <div style={{ display: "grid", gridTemplateColumns: "repeat(5, 1fr)", gap: 6 }}>
          {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(k => <button key={k} style={kb} aria-label={`${k} golpes`} onClick={() => tecla(k)}>{marcaTecla(k)}</button>)}
          <button style={kb} onClick={() => tecla(11)}>11</button>
          <button style={kb} onClick={() => tecla(12)}>12</button>
          <button style={{ ...kb, fontSize: 13.5, color: "#374151" }} onClick={() => tecla(0)}>Levantó</button>
          <button style={{ ...kb, fontSize: 18 }} onClick={() => tecla("<")}>◀</button>
          <button style={{ ...kb, fontSize: 18 }} onClick={() => tecla(">")}>▶</button>
        </div>
        <div style={{ display: "flex", gap: 6, marginTop: 6 }}>
          <button style={{ ...kb, flex: "0 0 30%", fontSize: 15 }} onClick={() => tecla("del")}>⌫ Borrar</button>
          {onListo && (
            <button style={{ ...kb, flex: 1, fontSize: 15, backgroundColor: listoActivo ? "#1a472a" : "#fff", color: listoActivo ? "#fff" : "#374151" }}
              onClick={onListo}>{listoLabel}</button>
          )}
        </div>
      </div>
    </div>
  );
}

// Resumen bajo la tarjeta: ida / vuelta / total para comparar con lo anotado, y puntos
function ResumenTarjeta({ sel, grid, nameOf, hcpDe, hcpApp }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 3, margin: "4px 0 10px" }}>
      {sel.map((pid, i) => {
        const row = grid[pid] || [];
        const hcp = hcpDe ? hcpDe(pid) : null;
        const r = picadoResult(row, hcp ?? 0);
        return (
          <div key={pid} style={{ display: "flex", justifyContent: "space-between", gap: 8, fontSize: 12, padding: "4px 8px", borderRadius: 6, backgroundColor: "#fff", border: "1px solid #d9dee3" }}>
            <span><b>{i + 1}. {nameOf(pid)}</b>{hcp != null ? ` · HCP ${hcp}` : ""}{hcp != null && hcpApp && hcpApp(pid) != null && hcp < hcpApp(pid) ? " (Federación)" : ""}</span>
            <span style={{ whiteSpace: "nowrap" }}>{r.ida}/{r.vuelta} = <b>{r.strokes}</b>{hcp != null ? <> · <b style={{ color: "#1f2933" }}>{r.net} pts</b></> : ` · ${r.gross} pts gross`}{r.vacios ? <span style={{ color: "#374151" }}> · faltan {r.vacios}</span> : " ✓"}</span>
          </div>
        );
      })}
    </div>
  );
}

// ---- Ronda sugerida según la fecha ----
const MESES_ES = ["Enero","Febrero","Marzo","Abril","Mayo","Junio","Julio","Agosto","Septiembre","Octubre","Noviembre","Diciembre"];
function rondaPorFecha(date, nombres) {
  const mes = MESES_ES[Number(String(date || "").slice(5, 7)) - 1];
  if (!mes) return "";
  return nombres.find(n => n.toLowerCase().includes(mes.toLowerCase())) || "";
}
// Propone la ronda del mes para el grupo; a quien ya la jugó lo pasa al primer Adicional libre,
// salvo que ya haya usado un adicional ese mes (máx. 1 por mes) o no le queden adicionales.
function sugerirRondas({ date, selected, roundsAnio, nombres }) {
  if (nombres.length && nombres.every(esFechaVerano)) {
    const jugo = (rn, pid) => !!roundsAnio.find(r => r.name === rn)?.scores?.[pid];
    const sig = {}, cuenta = {};
    selected.forEach(pid => { sig[pid] = nombres.find(n => !jugo(n, pid)) || ""; if (sig[pid]) cuenta[sig[pid]] = (cuenta[sig[pid]] || 0) + 1; });
    const baseV = Object.keys(cuenta).sort((a, b) => cuenta[b] - cuenta[a] || nombres.indexOf(a) - nombres.indexOf(b))[0] || nombres[0];
    const excepciones = {}, notas = [];
    selected.forEach(pid => {
      if (!sig[pid]) notas.push({ pid, tipo: "veranoLleno" });
      else if (sig[pid] !== baseV) { excepciones[pid] = sig[pid]; notas.push({ pid, tipo: "verano", a: sig[pid] }); }
    });
    return { base: baseV, excepciones, notas, verano: true };
  }
  const base = rondaPorFecha(date, nombres);
  if (!base) return null;
  const jugoEn = (rn, pid) => !!roundsAnio.find(r => r.name === rn)?.scores?.[pid];
  const mes = String(date).slice(0, 7);
  const excepciones = {}, notas = [];
  selected.forEach(pid => {
    if (!jugoEn(base, pid)) return;
    const libres = nombres.filter(n => /^adicional/i.test(n) && !jugoEn(n, pid));
    const adicMes = roundsAnio.some(r => /^adicional/i.test(r.name) && r.scores?.[pid] &&
      String(r.scores_log?.[pid]?.playedAt || r.date || "").slice(0, 7) === mes);
    if (adicMes) notas.push({ pid, tipo: "adicMes" });
    else if (!libres.length) notas.push({ pid, tipo: "sinAdic" });
    else { excepciones[pid] = libres[0]; notas.push({ pid, tipo: "movido", a: libres[0] }); }
  });
  return { base, excepciones, notas };
}

function AvisoSugerencia({ sug, nameOf, date }) {
  if (!sug) return null;
  const mes = MESES_ES[Number(String(date).slice(5, 7)) - 1]?.toLowerCase();
  return (
    <div style={{ ...S.card, borderLeft: "4px solid #1a472a", backgroundColor: "#f1f3f5", fontSize: 13, color: "#16202b" }}>
      <div>{sug.verano ? <>Fecha del Abierto que les toca: <b>{sug.base}</b>. Puedes cambiarla abajo.</> : <>Ronda sugerida por la fecha: <b>{sug.base}</b>. Puedes cambiarla abajo.</>}</div>
      {sug.notas.map(nt => (
        <div key={nt.pid} style={{ marginTop: 6, color: nt.tipo === "movido" ? "#92400e" : "#991b1b" }}>
          {nt.tipo === "verano" && <span style={{ color: "#374151" }}><b>{nameOf(nt.pid)}</b> va en su <b>{nt.a}</b>.</span>}
          {nt.tipo === "veranoLleno" && <><b>{nameOf(nt.pid)}</b> ya jugó las {VERANO_RONDAS.length} fechas del Abierto.</>}
          {nt.tipo === "movido" && <><b>{nameOf(nt.pid)}</b> ya jugó la {sug.base.split(" - ")[0]}: va como <b>{nt.a}</b>.</>}
          {nt.tipo === "adicMes" && <><b>{nameOf(nt.pid)}</b> ya jugó la {sug.base.split(" - ")[0]} y ya usó un adicional en {mes} (máx. 1 por mes).</>}
          {nt.tipo === "sinAdic" && <><b>{nameOf(nt.pid)}</b> ya jugó la {sug.base.split(" - ")[0]} y no le quedan adicionales.</>}
        </div>
      ))}
    </div>
  );
}

// Pregunta del HCP de Federación antes de jugar (desde 2027). hcpApp(pid) = HCP que calcula la app para esa fecha.
function PreguntaHcpFed({ sel, nameOf, hcpApp, valores, setValor }) {
  if (!sel || !sel.length) return null;
  return (
    <div style={S.card}>
      <Banda>HCP de Federación</Banda>
      <p style={{ fontSize: 15.5, color: "#374151", margin: "0 0 10px", lineHeight: 1.35 }}>
        Si el HCP de Federación de alguno es <b>menor</b> que el de la app, anótalo: juega con ese. Si es igual o mayor, o no lo sabes, déjalo en blanco.
      </p>
      <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
        {sel.map(pid => {
          const app = hcpApp ? hcpApp(pid) : null, fed = numFed(valores && valores[pid]);
          const juega = conFed(app, fed), usaFed = app != null && fed != null && fed < app;
          return (
            <div key={pid} style={{ padding: "8px 10px", borderRadius: 8, border: "1px solid #d5dae0", backgroundColor: "#fff" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: 16, fontWeight: 700, color: "#1f2933", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{nameOf(pid)}</div>
                  <div style={{ fontSize: 14.5, color: "#374151" }}>App: {app ?? "—"}</div>
                </div>
                <input type="number" inputMode="numeric" min="0" max="54" step="1" aria-label={`HCP de Federación de ${nameOf(pid)}`} placeholder="Fed."
                  value={(valores && valores[pid]) ?? ""} onChange={e => setValor(pid, e.target.value)}
                  style={{ ...S.input, flex: "0 0 84px", width: 84, minHeight: 46, fontSize: 18, fontWeight: 700, textAlign: "center", padding: "6px 8px" }} />
              </div>
              <div style={{ marginTop: 6, paddingTop: 6, borderTop: "1px solid #d9dee3", fontSize: 15.5, color: "#1f2933" }}>
                Juega con <b style={{ fontSize: 18 }}>{juega ?? "—"}</b>
                <span style={{ marginLeft: 6, fontSize: 14.5, color: usaFed ? "#8a6508" : "#374151", fontWeight: usaFed ? 700 : 400 }}>· {usaFed ? "el de Federación" : "el de la app"}</span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// Etiqueta corta de ronda bajo el nombre del jugador
function chipRonda(rn) {
  if (!rn) return null;
  const adic = /^adicional/i.test(rn);
  const corto = adic ? rn.replace(/adicional/i, "Adic.") : rn.split(" - ")[0];
  return <span style={{ display: "inline-block", fontSize: 9, fontWeight: 700, borderRadius: 4, padding: "1px 5px", marginTop: 2,
    backgroundColor: adic ? "#f6ecd2" : "#e7ebee", color: adic ? "#92400e" : "#1a472a" }}>{corto}</span>;
}

// ======== CARGAR RONDA ========
const ROUND_NAMES = [
  "T1 - Marzo","T2 - Abril","T3 - Mayo","T4 - Junio","T5 - Julio",
  "T6 - Agosto","T7 - Septiembre","T8 - Octubre","T9 - Noviembre","T10 - Diciembre",
  "Adicional 1","Adicional 2"
];

// ======== FLUJO GUIADO DE CARGA (compartido admin / jugador) ========
// Pasos: 1) cuántos compitieron  2) quiénes  3) qué ronda cada uno  4) scores/foto
// Se separó en pasos porque el selector múltiple libre confundía a los jugadores.

const MAX_TARJETA = 4;   // maximo de jugadores por ronda

// La tarjeta adjunta acompaña los pasos 2, 3 y 4: el admin lee de la foto para
// decidir quiénes jugaron, qué ronda le toca a cada uno y transcribir los scores.
// Va pegada arriba (sticky) y compacta para no empujar el contenido del paso.
function TarjetaAdjunta({ src, onZoom }) {
  const [abierta, setAbierta] = useState(true);
  if (!src) return null;
  const btn = {fontSize:11,fontWeight:600,padding:"3px 9px",borderRadius:6,cursor:"pointer",
    border:"1px solid #d1d5db",backgroundColor:"#fff",color:"#374151"};
  return (
    <div className="adjunta-sticky" style={{position:"sticky",top:8,zIndex:50,marginBottom:14,backgroundColor:"#fff",
      border:"1px solid #d1d5db",borderRadius:10,boxShadow:"0 2px 10px rgba(0,0,0,0.08)",overflow:"hidden"}}>
      <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",gap:8,
        padding:"7px 12px",backgroundColor:"#f9fafb",borderBottom: abierta ? "1px solid #d5dae0" : "none"}}>
        <span style={{fontSize:12,fontWeight:700,color:"#374151"}}>📷 Tarjeta de respaldo</span>
        <div style={{display:"flex",gap:6}}>
          <button style={btn} onClick={onZoom}>🔍 Ampliar</button>
          <button style={btn} onClick={()=>setAbierta(v=>!v)}>{abierta ? "▲ Ocultar" : "▼ Ver"}</button>
        </div>
      </div>
      {abierta && (
        <div style={{backgroundColor:"#111",padding:4}}>
          <img src={src} alt="Tarjeta" onClick={onZoom}
            style={{maxWidth:"100%",maxHeight:200,objectFit:"contain",cursor:"zoom-in",display:"block",margin:"0 auto"}} />
        </div>
      )}
    </div>
  );
}

function Stepper({ labels, current, onGoTo }) {
  return (
    <div style={{marginBottom:16}}>
      <div style={{fontSize:17,color:"#1f2937",marginBottom:4}}>
        <b>Paso {current} de {labels.length}</b> · {labels[current - 1]}
      </div>
      <div style={{display:"flex",gap:6}}>
        {labels.map((l, i) => {
          const n = i + 1, hecho = n < current, activo = n === current;
          const clickable = hecho && !!onGoTo;
          return (
            <button key={l} type="button" disabled={!clickable} onClick={clickable ? () => onGoTo(n) : undefined}
              aria-label={`Paso ${n}: ${l}${hecho ? " (listo, toca para volver)" : activo ? " (actual)" : ""}`}
              style={{flex:1,padding:"8px 0",border:"none",background:"none",cursor:clickable?"pointer":"default"}}>
              <span style={{display:"block",height:8,borderRadius:4,backgroundColor:activo?"#1a472a":hecho?"#7da58a":"#d1d5db"}} />
            </button>
          );
        })}
      </div>
    </div>
  );
}

function StepNav({ onBack, onNext, nextLabel = "Siguiente →", nextDisabled, aviso }) {
  return (
    <>
      {aviso && (
        <div style={{backgroundColor:"#fef2f2",border:"1px solid #e0b4ae",borderRadius:10,padding:"11px 16px",
          marginBottom:10,textAlign:"center",fontSize:13,color:"#991b1b",fontWeight:600}}>
          {aviso}
        </div>
      )}
      <div style={{display:"flex",gap:10,marginTop:4}}>
        {onBack && (
          <button style={{...S.btn,...S.btnS,padding:"14px 20px",fontSize:17,flexShrink:0}} onClick={onBack}>← Atrás</button>
        )}
        {onNext && (
          <button style={{...S.btn,...S.btnP,flex:1,minWidth:0,whiteSpace:"normal",padding:"14px 20px",fontSize:17,opacity: nextDisabled ? 0.45 : 1}}
            onClick={onNext} disabled={nextDisabled}>
            {nextLabel}
          </button>
        )}
      </div>
    </>
  );
}

// ---- PASO 1: fecha + cuántos compitieron ----
function StepCantidad({ date, setDate, count, setCount }) {
  return (
    <div style={S.card}>
      <Banda>¿Cuántos jugadores compitieron en Grosspi?</Banda>

      <div style={{padding:"12px 14px",backgroundColor:"#fffbeb",border:"1px solid #ead9a8",
        borderRadius:8,marginBottom:18,fontSize:13,color:"#92400e",lineHeight:1.5}}>
        <b>⚠️ Ojo:</b> cuenta solo a los que van por su <b>ronda del campeonato</b>, no a todos los que
        aparecen en la tarjeta. Si jugaron 4 pero solo 2 corren por Grosspi, marca <b>2</b>.
      </div>

      <label style={S.label}>Fecha en que jugaron</label>
      <input style={{...S.input,maxWidth:220}} type="date" value={date} onChange={e=>setDate(e.target.value)} />

      <div style={{marginTop:18}}>
        <label style={S.label}>Cantidad de jugadores Grosspi</label>
        <div style={{display:"flex",gap:8,flexWrap:"wrap",marginTop:4}}>
          {Array.from({length:MAX_TARJETA},(_,i)=>i+1).map(n => (
            <button key={n} onClick={()=>setCount(n)}
              style={{
                width:52,height:52,borderRadius:10,fontSize:19,fontWeight:700,cursor:"pointer",
                border: count===n ? "2px solid #1a472a" : "1px solid #d1d5db",
                backgroundColor: count===n ? "#1a472a" : "#fff",
                color: count===n ? "#fff" : "#374151",
              }}>
              {n}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

// ---- PASO 2: quiénes ----
function StepJugadores({ players, count, selected, onToggle, yaCargadosEn, rondaRef }) {
  const faltan = count - selected.length;
  return (
    <div style={S.card}>
      <Banda accion={<b style={{ fontSize: 16, color: "#1a472a", whiteSpace: "nowrap" }}>{selected.length} de {count}</b>}>¿Quiénes jugaron?</Banda>
      <p style={{...S.sub,marginTop:0,marginBottom:12,fontSize:12}}>
        {faltan > 0
          ? `Marca ${faltan} jugador${faltan>1?"es":""} más.`
          : "Ya están los " + count + ". Para cambiar a alguien, tócalo para desmarcarlo."}
      </p>
      <div style={{display:"flex",flexWrap:"wrap",gap:6}}>
        {players.map(p => {
          const isSel = selected.includes(p.id);
          const bloqueado = !isSel && selected.length >= count;
          const already = (yaCargadosEn || []).includes(p.id);
          return (
            <button key={p.id} onClick={()=>!bloqueado && onToggle(p.id)} disabled={bloqueado}
              style={{
                padding:"8px 13px",borderRadius:16,fontSize:12,minHeight:38,
                cursor: bloqueado ? "not-allowed" : "pointer",
                opacity: bloqueado ? 0.7 : 1,
                fontWeight: isSel ? 700 : 500,
                border: isSel ? "2px solid #1a472a" : already ? "1px solid #d9bf77" : "1px solid #d1d5db",
                backgroundColor: isSel ? "#1a472a" : already ? "#fffbeb" : "#fff",
                color: isSel ? "#fff" : already ? "#92400e" : "#374151",
              }}>
              {isSel ? "✓ " : ""}{p.name}{already ? " ⚠️" : ""}
            </button>
          );
        })}
      </div>
      {rondaRef && (yaCargadosEn || []).length > 0 && (
        <div style={{fontSize:11,color:"#92400e",marginTop:10}}>⚠️ = ya tiene tarjeta cargada en {rondaRef}</div>
      )}
    </div>
  );
}

// ---- PASO 3: qué ronda jugó cada uno ----
// Una ronda para todos (caso normal, un clic) + excepciones por jugador.
function StepRondas({
  players, selected, baseRound, setBaseRound, playerRound, setPlayerRound,
  roundOf, playersOfRound, freeAdicionalFor, dupes, overwriteOk, setOverwriteOk, bloquea, nombres = ROUND_NAMES,
}) {
  const nameOf = pid => players.find(p => p.id === pid)?.name || pid;
  const conExcepcion = selected.filter(pid => playerRound[pid] && playerRound[pid] !== baseRound);

  return (
    <>
      <div style={S.card}>
        <Banda>¿Qué ronda jugaron?</Banda>
        <p style={{...S.sub,marginTop:0,marginBottom:12,fontSize:12}}>
          {nombres.every(esFechaVerano) ? "Elige la fecha del Abierto que juega el grupo. Si alguno va en otra fecha, cámbiaselo abajo." : "Elige la ronda del grupo. Si alguno va por una fecha adicional, cámbiaselo abajo — el resto no se mueve."}
        </p>
        <select style={{...S.input,maxWidth:320}} value={baseRound} onChange={e=>{ setBaseRound(e.target.value); setPlayerRound({}); }}>
          <option value="">Seleccionar ronda...</option>
          {nombres.map(rn => <option key={rn} value={rn}>{rn}</option>)}
        </select>
      </div>

      {baseRound && (
        <div style={S.card}>
          <Banda>Ronda de cada jugador</Banda>
          <div style={{display:"flex",flexDirection:"column",gap:8}}>
            {selected.map(pid => {
              const rn = roundOf(pid);
              const dup = dupes.includes(pid);
              const exc = !!playerRound[pid] && playerRound[pid] !== baseRound;
              const libres = freeAdicionalFor(pid);
              return (
                <div key={pid} style={{
                  padding:"10px 12px",borderRadius:8,
                  border: dup ? "2px solid #9b2c2c" : exc ? "1px solid #b7791f" : "1px solid #d5dae0",
                  backgroundColor: dup ? "#fef2f2" : exc ? "#fffbeb" : "#fff",
                }}>
                  <div style={{display:"flex",gap:10,alignItems:"center",flexWrap:"wrap"}}>
                    <span style={{fontWeight:700,fontSize:13,color:"#1a472a",flex:"1 1 140px",minWidth:120}}>
                      {nameOf(pid)}
                    </span>
                    <select
                      value={rn}
                      onChange={e=>setPlayerRound(pr => {
                        if (e.target.value === baseRound) { const {[pid]:_, ...rest} = pr; return rest; }
                        return {...pr, [pid]: e.target.value};
                      })}
                      style={{...S.input,width:"auto",minWidth:150,padding:"7px 8px",fontSize:12,
                        border: dup ? "1px solid #9b2c2c" : exc ? "1px solid #b7791f" : "1px solid #d1d5db",
                        color: dup ? "#991b1b" : exc ? "#92400e" : "#374151",
                        fontWeight: (dup||exc) ? 700 : 500}}>
                      {nombres.map(x => <option key={x} value={x}>{x}</option>)}
                    </select>
                  </div>

                  {dup && (
                    <div style={{marginTop:8,paddingTop:8,borderTop:"1px solid #ecd0cc"}}>
                      <div style={{fontSize:12,color:"#991b1b",fontWeight:600,marginBottom:6}}>
                        Ya tiene una tarjeta cargada en {rn}.
                      </div>
                      <div style={{display:"flex",gap:8,flexWrap:"wrap",alignItems:"center"}}>
                        {libres.map(x => (
                          <button key={x} onClick={()=>{ setPlayerRound(pr => ({...pr,[pid]:x})); if (setOverwriteOk) setOverwriteOk(o=>({...o,[pid]:false})); }}
                            style={{...S.btn,...S.btnP,fontSize:12,padding:"7px 13px"}}>
                            ↪ Mover a {x}
                          </button>
                        ))}
                        {libres.length === 0 && (
                          <span style={{fontSize:12,color:"#7f1d1d",fontWeight:600}}>{nombres.every(esFechaVerano) ? "Ya jugó todas las fechas del Abierto" : "Sin Adicionales libres (máx. 2 al año)"}</span>
                        )}
                        {bloquea && setOverwriteOk && (
                          <label style={{display:"flex",alignItems:"center",gap:6,fontSize:12,color:"#7f1d1d",cursor:"pointer"}}>
                            <input type="checkbox" checked={!!overwriteOk[pid]} style={{width:18,height:18,cursor:"pointer"}}
                              onChange={e=>setOverwriteOk(o=>({...o,[pid]:e.target.checked}))} />
                            Sobrescribir
                          </label>
                        )}
                      </div>
                      {!bloquea && (
                        <div style={{fontSize:11,color:"#7f1d1d",marginTop:6}}>
                          Si no lo cambias, el admin lo resolverá al ingresar los scores.
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {conExcepcion.length > 0 && (
            <div style={{marginTop:12,padding:"10px 14px",backgroundColor:"#f1f3f5",borderRadius:8,fontSize:12,color:"#1a472a"}}>
              Esta tarjeta se guardará en <b>{new Set(selected.map(roundOf)).size} rondas distintas</b>.
            </div>
          )}
        </div>
      )}
    </>
  );
}

// Pantalla "Cargar" del admin: además de cargar tarjetas, puede anotar la suya mientras juega (igual que un jugador)
let VIVO_PARA_CARGAR = null; // id de la tarjeta en vivo que el admin eligió en Inicio para revisar y cargar
function CargarAdmin(props) {
  const [vivo, setVivo] = useState(() => { if (VIVO_PARA_CARGAR) return false; const bv = lsGet(VIVO_BORRADOR_KEY, null); return !!(bv && bv.id); });
  if (vivo) return <TarjetaEnVivo players={props.players} allRounds={props.allRounds || props.yearRounds} enVivo={props.enVivo} guardarVivo={props.guardarVivo}
    enviarSolicitudes={props.enviarSolicitudes} hcpData={props.hcpData} salidas={props.salidas} volver={() => setVivo(false)} />;
  return <ManualEntry {...props} onVivo={() => setVivo(true)} />;
}

function ManualEntry({players, allRounds, yearRounds, saveRounds, nav, pending, removePendingRequest, photoIndex, hcpData, enVivo, guardarVivo, onVivo}) {
  const [step, setStep] = useState(1);
  const [date, setDate] = useState(hoyISO);
  const [count, setCount] = useState(null);              // cuántos compitieron en Grosspi
  const [selected, setSelected] = useState([]);          // playerIds, en orden
  const [baseRound, setBaseRound] = useState("");        // ronda del grupo
  const [playerRound, setPlayerRound] = useState({});    // excepciones { pid: ronda }
  const [grid, setGrid] = useState({});                  // { pid: string[18] }
  const [overwriteOk, setOverwriteOk] = useState({});
  const [fallo, setFallo] = useState(null);
  const [hcpFed, setHcpFed] = useState({}); // pid -> HCP de Federación anotado antes de jugar (desde 2027)
  const [photo, setPhoto] = useState(null);
  const [saved, setSaved] = useState(null);
  const [saving, setSaving] = useState(false);
  const [previewReq, setPreviewReq] = useState(null);
  const [lightboxSrc, setLightboxSrc] = useState(null);
  const [activeReqId, setActiveReqId] = useState(null);
  const [activeVivoId, setActiveVivoId] = useState(null); // tarjeta en vivo sin terminar que se está cargando
  const [sug, setSug] = useState(null);

  const emptyScores = () => Array(18).fill("");
  const nameOf = (pid) => players.find(p => p.id === pid)?.name || pid;

  const reset = () => {
    setStep(1); setCount(null); setSelected([]); setBaseRound(""); setPlayerRound({});
    setGrid({}); setOverwriteOk({}); setHcpFed({}); setPhoto(null); setActiveReqId(null); setActiveVivoId(null); setSug(null);
  };

  const togglePlayer = (pid) => {
    setSelected(prev => {
      if (prev.includes(pid)) {
        setGrid(g => { const {[pid]:_, ...rest} = g; return rest; });
        setOverwriteOk(o => { const {[pid]:_, ...rest} = o; return rest; });
        setPlayerRound(pr => { const {[pid]:_, ...rest} = pr; return rest; });
        return prev.filter(x => x !== pid);
      }
      setGrid(g => ({...g, [pid]: emptyScores()}));
      return [...prev, pid];
    });
  };

  const setCell = (pid, hole, val) => {
    setGrid(g => {
      const row = [...(g[pid] || emptyScores())];
      row[hole] = val;
      return {...g, [pid]: row};
    });
  };

  const approveRequest = (req) => {
    // Pre-llena desde la solicitud y salta al paso de rondas, donde se resuelven duplicados.
    // La solicitud NO sale de pendientes hasta que se guarde.
    const pids = (req.playerIds && req.playerIds.length) ? req.playerIds : [req.playerId];
    setDate(req.date);
    setCount(pids.length);
    setSelected(pids);
    setBaseRound(req.roundName || "");
    setPlayerRound({});
    // Si el jugador ingresó los scores, vienen pre-cargados para revisar contra la foto
    setGrid(Object.fromEntries(pids.map(pid => [pid, Array.isArray(req.scores?.[pid]) ? req.scores[pid].map(v => String(v)) : emptyScores()])));
    setOverwriteOk({});
    setHcpFed(Object.fromEntries(Object.entries(req.hcpFed || {}).map(([k, v]) => [k, String(v)])));
    setPhoto(req.photo);
    setActiveReqId(req.id);
    setActiveVivoId(null);
    setPreviewReq(null);
    setStep(3);
    window.scrollTo(0, 0);
  };

  // Tarjetas en vivo de días anteriores que nadie envió: el admin puede cargar lo que quedó anotado
  const vivoSinTerminar = Object.values(enVivo || {}).filter(v => v && v.id && v.estado === "jugando" && Array.isArray(v.playerIds) && v.date && (v.date < hoyISO() || vivoCompleta(v)))
    .sort((a, b) => String(b.date).localeCompare(String(a.date)));
  const cargarVivo = (v) => {
    setDate(v.date);
    setCount(v.playerIds.length);
    setSelected(v.playerIds);
    setBaseRound(v.roundName || "");
    setPlayerRound(v.playerRound || {});
    setGrid(Object.fromEntries(v.playerIds.map(pid => [pid, filaVivo(v.grid && v.grid[pid]).map(x => (x === null ? "" : String(x)))])));
    setOverwriteOk({});
    setHcpFed(Object.fromEntries(Object.entries(v.hcpFed || {}).map(([k, x]) => [k, String(x)])));
    setPhoto(null);
    setActiveReqId(null);
    setActiveVivoId(v.id);
    setPreviewReq(null);
    setStep(3);
    window.scrollTo(0, 0);
  };
  useEffect(() => {
    if (!VIVO_PARA_CARGAR) return;
    const v = enVivo && enVivo[VIVO_PARA_CARGAR];
    VIVO_PARA_CARGAR = null;
    if (v && Array.isArray(v.playerIds)) cargarVivo(v);
  }, []);
  const descartarVivo = (v) => {
    if (!confirm("¿Descartar esta tarjeta en vivo sin terminar? Se borra lo anotado.")) return;
    if (activeVivoId === v.id) setActiveVivoId(null);
    if (guardarVivo) guardarVivo(v.id, null).catch(() => {});
  };

  const rejectRequest = (req) => {
    if (!confirm(`¿Rechazar la solicitud de ${req.playerNames || req.playerName} para ${req.roundName}?`)) return;
    removePendingRequest(req.id);
    if (previewReq?.id === req.id) setPreviewReq(null);
    if (activeReqId === req.id) { setActiveReqId(null); setPhoto(null); }
  };

  // ===== RONDA POR JUGADOR =====
  // Una misma tarjeta puede alimentar rondas distintas: para dos es la T8 y para
  // el tercero, que ya jugó la T8, es su Adicional.
  const roundOf = useCallback((pid) => playerRound[pid] || baseRound, [playerRound, baseRound]);

  // Rondas del año de la FECHA de la tarjeta (no del año elegido en el menú)
  const yrFecha = anioDeFecha(date) || new Date().getFullYear();
  const roundsAnio = useMemo(() => allRounds.filter(r => roundYear(r) === yrFecha), [allRounds, yrFecha]);
  const nombresAnio = rondasAnio(yrFecha);
  const playersOfRound = useCallback((rn) => {
    const r = roundsAnio.find(x => x.name === rn);
    return r?.scores ? Object.keys(r.scores) : [];
  }, [roundsAnio]);

  const dupInRound = useMemo(
    () => selected.filter(pid => roundOf(pid) && playersOfRound(roundOf(pid)).includes(pid)),
    [selected, roundOf, playersOfRound]
  );

  const freeAdicionalFor = useCallback(
    (pid) => nombresAnio.filter(rn => /^(adicional|verano)/i.test(rn) && !playersOfRound(rn).includes(pid)).slice(0, nombresAnio.every(esFechaVerano) ? 1 : 99),
    [playersOfRound, nombresAnio]
  );

  const roundsToWrite = useMemo(() => {
    const m = {};
    selected.forEach(pid => { const rn = roundOf(pid); if (rn) (m[rn] = m[rn] || []).push(pid); });
    return m;
  }, [selected, roundOf]);

  const blockingDupes = dupInRound.filter(pid => !overwriteOk[pid]);
  const yaCargadosEnBase = useMemo(() => baseRound ? playersOfRound(baseRound) : [], [baseRound, playersOfRound]);


  // Al llegar al paso 3 sin ronda elegida: sugerir la del mes y mover a Adicional a quien ya la jugó
  useEffect(() => {
    if (step !== 3 || baseRound) return;
    const sg = sugerirRondas({ date, selected, roundsAnio, nombres: nombresAnio });
    setSug(sg);
    if (sg) { setBaseRound(sg.base); setPlayerRound(sg.excepciones); }
  }, [step]); // eslint-disable-line react-hooks/exhaustive-deps

  const handlePhoto = async f => {
    if (!f?.type?.startsWith("image/")) return;
    setPhoto(await compressPhoto(f));
  };

  // Grilla numérica para el teclado (la del admin guarda strings) y HCP con que se juega esta tarjeta
  const gridNum = useMemo(() => Object.fromEntries(selected.map(pid =>
    [pid, (grid[pid] || emptyScores()).map(v => v === "" || v == null ? null : Number(v))])), [grid, selected]);
  const pideFed = (anioDeFecha(date) || 0) >= HCP_2027_DESDE;
  const hcpApp = useCallback((pid) => hcpData ? calcDynamicHcp(pid, "__after__" + date, allRounds, players, hcpData) : null,
    [hcpData, date, allRounds, players]);
  const hcpDe = useCallback((pid) => conFed(hcpApp(pid), pideFed ? hcpFed[pid] : null), [hcpApp, pideFed, hcpFed]);

  const filledPlayers = selected.filter(pid => (grid[pid] || []).some(v => v !== "" && parseInt(v) > 0));
  const canSave = filledPlayers.length > 0 && blockingDupes.length === 0 && !saving;

  const save = async () => {
    if (!canSave) return;
    setSaving(true); setFallo(null);
    try {
      const loadedAt = new Date().toISOString();
      const source = activeReqId ? "pending" : "admin";
      const yr = anioDeFecha(date) || new Date(date + "T12:00:00").getFullYear();

      // Agrupar por la ronda que le toca a cada jugador
      const grupos = {};
      filledPlayers.forEach(pid => { const rn = roundOf(pid); (grupos[rn] = grupos[rn] || []).push(pid); });

      let updatedRounds = [...allRounds];
      const destinos = [];
      const stamp = Date.now();
      let nuevaIdx = 0;

      Object.entries(grupos).forEach(([rn, pids]) => {
        const newScores = {}, newLogs = {};
        pids.forEach(pid => {
          newScores[pid] = (grid[pid] || emptyScores()).map(v => parseInt(v) || 0);
          const fedPid = yr >= HCP_2027_DESDE ? numFed(hcpFed[pid]) : null;
          newLogs[pid] = { playedAt: date, loadedAt, source, ...(fedPid != null ? { hcpFed: fedPid } : {}) };
        });
        const existente = updatedRounds.find(r => r.name === rn && roundYear(r) === yr);
        if (existente) {
          // No se pisa la fecha de la ronda: la fecha individual va en scores_log[pid].playedAt
          updatedRounds = updatedRounds.map(r => r.id === existente.id ? {
            ...r,
            scores: {...r.scores, ...newScores},
            scores_log: {...(r.scores_log || {}), ...newLogs},
          } : r);
          destinos.push({ roundId: existente.id, pids });
        } else {
          // Contador + nombre completo: dos rondas nuevas en un mismo guardado no colisionan
          const roundId = "r" + stamp + "-" + (++nuevaIdx) + "-" + rn.replace(/[^A-Za-z0-9]/g, "");
          updatedRounds = [...updatedRounds, { id: roundId, name: rn, date, scores: newScores, scores_log: newLogs }];
          destinos.push({ roundId, pids });
        }
      });

      await saveRounds(updatedRounds, { estricto: true });
      destinos.forEach(d => mandarAviso("cargada", d.roundId, { pids: d.pids }));

      if (photo) {
        const photoForDB = await compressPhotoForDB(photo);
        for (const d of destinos) await fbSaveCardPhoto(d.roundId, d.pids, photoForDB);
      }

      if (activeReqId) await removePendingRequest(activeReqId);
      if (activeVivoId) { try { if (guardarVivo) await guardarVivo(activeVivoId, null); } catch {} setActiveVivoId(null); }

      const nR = Object.keys(grupos).length;
      const detalle = nR > 1
        ? Object.entries(grupos).map(([rn, pids]) => `${pids.length} en ${rn}`).join(" y ")
        : `en ${Object.keys(grupos)[0]}`;
      setSaved(`${filledPlayers.length} jugador${filledPlayers.length > 1 ? "es" : ""} guardado${filledPlayers.length > 1 ? "s" : ""} ${detalle}`);
      setTimeout(() => setSaved(null), 4500);
      reset();
    } catch (e) {
      // El formulario queda como estaba. Sus golpes ya se ven en esta pantalla como cargados: se permite guardar encima
      if (e && e.message === "TIMEOUT") setOverwriteOk(o => ({ ...o, ...Object.fromEntries(filledPlayers.map(pid => [pid, true])) }));
      setFallo(e && e.message === "TIMEOUT" ? "Sin señal: la ronda todavía no se guarda. No cierres la app y toca Guardar otra vez cuando tengas señal." : "No se pudo guardar la ronda. Toca Guardar otra vez.");
    } finally {
      setSaving(false);
    }
  };

  const colTotal = (pid) => (grid[pid] || []).reduce((s, v) => s + (parseInt(v) || 0), 0);
  const colGross = (pid) => (grid[pid] || []).reduce((s, v, i) => s + stablefordGross(parseInt(v) || 0, COURSE.pars[i]), 0);
  const colVsPar = (pid) => (grid[pid] || []).reduce((s, v, i) => s + (v ? (parseInt(v) - COURSE.pars[i]) : 0), 0);

  const PASOS = ["Cuántos jugaron", "Quiénes jugaron", "Qué ronda", "Scores y foto"];

  return (
    <div style={S.view}>
      {lightboxSrc && (
        <div onClick={()=>setLightboxSrc(null)}
          style={{position:"fixed",inset:0,backgroundColor:"rgba(0,0,0,0.92)",zIndex:2000,display:"flex",alignItems:"center",justifyContent:"center",padding:16,cursor:"zoom-out"}}>
          <img src={lightboxSrc} alt="Tarjeta" style={{maxWidth:"100%",maxHeight:"92vh",borderRadius:8}} />
          <button onClick={()=>setLightboxSrc(null)} style={{position:"absolute",top:16,right:20,background:"none",border:"none",color:"#fff",fontSize:28,cursor:"pointer"}}>✕</button>
        </div>
      )}

      <div style={S.hdr}>
        <h1 style={S.title}>Cargar Ronda</h1>
        <p style={S.sub}>Paso a paso: cuántos compitieron, quiénes, qué ronda y los scores</p>
      </div>

      {onVivo && step === 1 && !activeReqId && !activeVivoId && (
        <div style={{ ...S.card, padding: "12px 14px", display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
          <div style={{ flex: "1 1 170px", fontSize: 15.5, color: "#374151" }}><b style={{ color: "#1f2933" }}>¿Vas a jugar tú?</b> Anota tu tarjeta hoyo a hoyo, igual que un jugador.</div>
          <button style={{ ...S.btn, ...S.btnP }} onClick={onVivo}>Anotar mientras juego</button>
        </div>
      )}

      {saved && (
        <div style={{backgroundColor:"#f1f7f2",border:"1px solid #a9cdb5",borderRadius:10,padding:"12px 16px",marginBottom:16,textAlign:"center"}}>
          <span style={{color:"#065f46",fontWeight:600}}>✅ {saved}</span>
        </div>
      )}

      {step === 1 && vivoSinTerminar.length > 0 && (
        <div style={{...S.card,borderLeft:"4px solid #b7791f",marginBottom:20}}>
          <h2 style={{...S.cardTitle,margin:"0 0 2px"}}>Tarjetas en vivo sin terminar ({vivoSinTerminar.length})</h2>
          <div style={{fontSize:14.5,color:"#374151",marginBottom:8}}>Se anotaron hoyo a hoyo, pero nadie las envió. Puedes cargar lo que quedó anotado.</div>
          {vivoSinTerminar.map(v => {
            const nom = (pid) => players.find(p => p.id === pid)?.name || pid;
            const hoyos = v.playerIds.reduce((a, pid) => a + filaVivo(v.grid && v.grid[pid]).filter(x => x !== null).length, 0);
            return (
              <div key={v.id} style={{display:"flex",alignItems:"center",gap:8,flexWrap:"wrap",padding:"10px 0",borderTop:"1px solid #d9dee3"}}>
                <div style={{flex:"1 1 200px",minWidth:0}}>
                  <div style={{fontWeight:700,fontSize:16}}>{v.playerIds.map(nom).join(", ")}</div>
                  <div style={{fontSize:14.5,color:"#374151"}}>{v.roundName} · {fechaCorta(v.date)} · {hoyos} de {v.playerIds.length * 18} hoyos anotados · anotaba {nom(v.anotador)}</div>
                </div>
                <button onClick={() => cargarVivo(v)} style={{padding:"8px 16px",minHeight:44,borderRadius:8,border:"none",backgroundColor:"#1a472a",color:"#fff",fontSize:15.5,fontWeight:700,cursor:"pointer"}}>Cargar lo anotado</button>
                <button onClick={() => descartarVivo(v)} aria-label="Descartar tarjeta en vivo" style={{padding:"8px 14px",minHeight:44,minWidth:44,borderRadius:8,border:"1px solid #e0b4ae",backgroundColor:"#fef2f2",color:"#9b2c2c",fontSize:15.5,fontWeight:700,cursor:"pointer"}}>✕</button>
              </div>
            );
          })}
        </div>
      )}

      {/* Solicitudes pendientes — solo al inicio */}
      {step === 1 && pending.length > 0 && (
        <div style={{...S.card,borderLeft:"4px solid #a8322d",marginBottom:20}}>
          <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:12,flexWrap:"wrap",gap:8}}>
            <h2 style={{...S.cardTitle,margin:0,color:"#9b2c2c"}}>Solicitudes Pendientes ({pending.length})</h2>
            <span style={{fontSize:11,color:"#374151"}}>Toca una para ver la foto</span>
          </div>
          <div style={{display:"flex",flexDirection:"column",gap:8}}>
            {pending.map(req => (
              <div key={req.id} style={{padding:"12px 14px",borderRadius:8,border:"1px solid #e0b4ae",
                backgroundColor: previewReq?.id===req.id ? "#fef2f2" : "#fff", cursor:"pointer"}}
                onClick={()=>setPreviewReq(previewReq?.id===req.id?null:req)}>
                <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",flexWrap:"wrap",gap:8}}>
                  <div>
                    <span style={{fontWeight:700,color:"#1a472a",fontSize:14}}>
                      {(req.playerIds && req.playerIds.length > 1) ? "👥 " : ""}{req.playerNames || req.playerName}
                    </span>
                    <span style={{color:"#374151",fontSize:12,marginLeft:8}}>{req.roundName}</span>
                    {req.scores && Object.keys(req.scores).length > 0 && <span style={{marginLeft:8,fontSize:10,fontWeight:700,color:"#166534",backgroundColor:"#e7ebee",borderRadius:4,padding:"1px 6px"}}>✍️ CON SCORES</span>}
                    <span style={{color:"#374151",fontSize:11,marginLeft:8}}>
                      {req.date ? new Date(req.date+"T12:00:00").toLocaleDateString("es-CL",{day:"numeric",month:"short"}) : ""}
                    </span>
                    {req.vivo && (() => {
                      const v = (enVivo || {})[req.vivoId] || {};
                      const pids = (req.playerIds && req.playerIds.length) ? req.playerIds : [req.playerId];
                      const nom = (pid) => players.find(p => p.id === pid)?.name || pid;
                      const mal = pids.filter(pid => v.objeta && v.objeta[pid]);
                      return (
                        <div style={{ fontSize: 14.5, marginTop: 4, color: "#374151" }}>
                          <b>Anotada en vivo</b>{req.photo ? " · con foto" : " · sin foto"}
                          {mal.length > 0 && <div style={{ color: "#9b2c2c", fontWeight: 700 }}>Dice que hay un error: {mal.map(pid => `${nom(pid)}${listaHoyos(v.objeta[pid] && v.objeta[pid].hoyos) ? ` (${listaHoyos(v.objeta[pid].hoyos)})` : ""}`).join(" · ")}</div>}
                          {req.incompleta && Object.keys(req.incompleta).length > 0 && <div style={{ color: "#8a6508", fontWeight: 700 }}>Incompleta: {Object.entries(req.incompleta).map(([pid, hs]) => `${nom(pid)} (${listaHoyos(hs)})`).join(" · ")}</div>}
                        </div>
                      );
                    })()}
                  </div>
                  <div style={{display:"flex",gap:6}}>
                    <button onClick={e=>{e.stopPropagation();approveRequest(req);}}
                      style={{padding:"8px 16px",minHeight:44,borderRadius:8,border:"none",backgroundColor:"#1a472a",color:"#fff",fontSize:13,fontWeight:700,cursor:"pointer"}}>✓ Cargar</button>
                    <button onClick={e=>{e.stopPropagation();rejectRequest(req);}}
                      style={{padding:"8px 14px",minHeight:44,minWidth:44,borderRadius:8,border:"1px solid #e0b4ae",backgroundColor:"#fef2f2",color:"#9b2c2c",fontSize:13,fontWeight:700,cursor:"pointer"}}>✕</button>
                  </div>
                </div>
                {previewReq?.id===req.id && req.photo && (
                  <div style={{marginTop:10,textAlign:"center"}}>
                    <img src={req.photo} alt="Tarjeta" onClick={e=>{e.stopPropagation();setLightboxSrc(req.photo);}}
                      style={{maxWidth:"100%",maxHeight:320,borderRadius:8,border:"1px solid #d5dae0",cursor:"zoom-in"}} />
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      <Stepper labels={PASOS} current={step} onGoTo={setStep} />

      {activeReqId && (
        <div style={{padding:"9px 14px",backgroundColor:"#f1f3f5",border:"1px solid #a9cdb5",borderRadius:8,marginBottom:14,fontSize:12,color:"#1a472a"}}>
          ✏️ Cargando desde una solicitud de jugador · la foto ya viene adjunta
        </div>
      )}

      {step >= 2 && photo && <TarjetaAdjunta src={photo} onZoom={()=>setLightboxSrc(photo)} />}

      {/* ---- PASO 1 ---- */}
      {step === 1 && (
        <>
          <StepCantidad date={date} setDate={setDate} count={count} setCount={setCount} />
          <StepNav onNext={()=>setStep(2)} nextDisabled={!count || !date} />
        </>
      )}

      {/* ---- PASO 2 ---- */}
      {step === 2 && (
        <>
          <StepJugadores players={players} count={count} selected={selected} onToggle={togglePlayer} yaCargadosEn={[]} />
          <StepNav onBack={()=>setStep(1)} onNext={()=>setStep(3)} nextDisabled={selected.length !== count}
            aviso={selected.length > 0 && selected.length !== count ? `Faltan ${count - selected.length} de ${count} jugadores` : null} />
        </>
      )}

      {/* ---- PASO 3 ---- */}
      {step === 3 && (
        <>
          <AvisoSugerencia sug={sug} nameOf={nameOf} date={date} />
          <StepRondas
            players={players} selected={selected}
            baseRound={baseRound} setBaseRound={setBaseRound}
            playerRound={playerRound} setPlayerRound={setPlayerRound}
            roundOf={roundOf} playersOfRound={playersOfRound} freeAdicionalFor={freeAdicionalFor}
            dupes={dupInRound} overwriteOk={overwriteOk} setOverwriteOk={setOverwriteOk} bloquea nombres={nombresAnio}
          />
          {pideFed && baseRound && <PreguntaHcpFed sel={selected} nameOf={nameOf} hcpApp={hcpApp} valores={hcpFed} setValor={(pid, v) => setHcpFed(h => ({ ...h, [pid]: v }))} />}
          <StepNav onBack={()=>setStep(2)} onNext={()=>setStep(4)}
            nextDisabled={!baseRound || blockingDupes.length > 0}
            nextLabel="Ingresar golpes →"
            aviso={blockingDupes.length > 0
              ? `🔒 Resuelve el duplicado de ${blockingDupes.map(nameOf).join(", ")} — muévelo a un Adicional o marca sobrescribir`
              : null} />
        </>
      )}

      {/* ---- PASO 4 ---- */}
      {step === 4 && (
        <>
          <div style={S.card}>
            <Banda>Scores</Banda>
            <TecladoTarjeta sel={selected} grid={gridNum} nameOf={nameOf}
              onSet={(pid, h, v) => setCell(pid, h, v === null ? "" : String(v))}
              etiqueta={(pid) => chipRonda(roundOf(pid))}
              resumen={<ResumenTarjeta sel={selected} grid={gridNum} nameOf={nameOf} hcpDe={hcpDe} hcpApp={hcpApp} />}
              onListo={() => document.getElementById("guardar-tarjeta")?.scrollIntoView({ behavior: "smooth" })}
              listoLabel="Listo ↓" listoActivo={selected.every(pid => (gridNum[pid] || []).every(v => v !== null))} />
          </div>

          <div style={S.card} id="guardar-tarjeta">
            <Banda>Foto de Respaldo (opcional)</Banda>
            {selected.length > 1 && <p style={{fontSize:12,color:"#374151",marginTop:0}}>Una sola foto queda asociada a los {selected.length} jugadores.</p>}
            {photo ? (
              // Ya se muestra arriba pegada al scroll: acá solo el estado y quitarla
              <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",gap:10,flexWrap:"wrap",
                padding:"10px 14px",backgroundColor:"#f1f7f2",border:"1px solid #a9cdb5",borderRadius:8}}>
                <span style={{fontSize:13,fontWeight:600,color:"#065f46"}}>✅ Foto adjunta — se ve arriba mientras cargas</span>
                <button style={{...S.btn,...S.btnS,fontSize:12,padding:"7px 14px"}} onClick={()=>setPhoto(null)}>✕ Quitar foto</button>
              </div>
            ) : (
              <div style={{display:"flex",gap:10,flexWrap:"wrap"}}>
                <label style={{flex:1,minWidth:130,display:"flex",flexDirection:"column",alignItems:"center",gap:6,padding:"18px 12px",borderRadius:10,border:"2px dashed #c4cbd2",backgroundColor:"#f1f3f5",cursor:"pointer"}}>
                  <span style={{fontSize:28}}>📷</span><span style={{fontSize:12,fontWeight:600,color:"#1a472a"}}>Sacar foto</span>
                  <input type="file" accept="image/*" capture="environment" style={{display:"none"}} onChange={e=>handlePhoto(e.target.files[0])} />
                </label>
                <label style={{flex:1,minWidth:130,display:"flex",flexDirection:"column",alignItems:"center",gap:6,padding:"18px 12px",borderRadius:10,border:"2px dashed #d1d5db",backgroundColor:"#f9fafb",cursor:"pointer"}}>
                  <span style={{fontSize:28}}>🖼️</span><span style={{fontSize:12,fontWeight:600,color:"#374151"}}>Galería</span>
                  <input type="file" accept="image/*" style={{display:"none"}} onChange={e=>handlePhoto(e.target.files[0])} />
                </label>
              </div>
            )}
          </div>

          <StepNav onBack={()=>setStep(3)} onNext={save} nextDisabled={!canSave}
            nextLabel={saving ? "Guardando..."
              : Object.keys(roundsToWrite).length > 1 ? `Guardar ${filledPlayers.length} jugadores en ${Object.keys(roundsToWrite).length} rondas`
              : filledPlayers.length > 1 ? `Guardar ${filledPlayers.length} jugadores` : "Guardar Score"}
            aviso={fallo || (filledPlayers.length === 0 ? "Ingresa al menos un score para guardar" : null)} />
        </>
      )}
    </div>
  );
}


// ======== HCP CHART (SVG sparkline — year-aware) ========
function HcpChart({ history, inicial }) {
  if (!history || history.length === 0) return null;
  const vals = history.map(h => h.hcp);
  const years = history.map(h => h.year || 2025);
  const allVals = [inicial, ...vals];
  const min = Math.max(0, Math.min(...allVals) - 2);
  const max = Math.max(...allVals) + 2;
  const W = 360, H = 180, PAD = 24, RIGHT = 28;
  const n = vals.length;
  const xStep = (W - PAD - RIGHT) / Math.max(n - 1, 1);
  const yScale = v => PAD + ((max - v) / Math.max(max - min, 1)) * (H - PAD * 2);

  // Find where year changes (for separator)
  const yearChanges = [];
  for (let i = 1; i < years.length; i++) {
    if (years[i] !== years[i-1]) yearChanges.push(i);
  }

  // Color per dot: 2025 = green, 2026 = blue
  const dotColor = (yr, isLast) => {
    if (isLast) return "#8a6508";
    return yr === 2025 ? "#1a472a" : "#2f5f9e";
  };
  const lineColor = (yr) => yr === 2025 ? "#1a472a" : "#2f5f9e";

  // Build segments per year (separate polylines)
  const segments = [];
  let segStart = 0;
  for (let i = 1; i <= n; i++) {
    if (i === n || years[i] !== years[segStart]) {
      const pts = vals.slice(segStart, i).map((v, j) =>
        `${PAD + (segStart + j) * xStep},${yScale(v)}`).join(" ");
      segments.push({ pts, yr: years[segStart] });
      segStart = i;
    }
  }

  const lastIdx = n - 1;

  return (
    <div style={{overflowX:"auto"}}>
      <svg viewBox={`0 0 ${W} ${H}`} style={{width:"100%",maxWidth:640,height:"auto",display:"block"}} xmlns="http://www.w3.org/2000/svg">
        {/* Reference line: inicial */}
        <line x1={PAD} y1={yScale(inicial)} x2={W-RIGHT} y2={yScale(inicial)}
          stroke="#d5dae0" strokeWidth="1" strokeDasharray="4,3" />
        <text x={W-RIGHT+9} y={yScale(inicial)+4} fontSize="13" fill="#374151">{inicial}</text>

        {/* Year separator lines */}
        {yearChanges.map(i => {
          const x = PAD + i * xStep;
          return (
            <g key={i}>
              <line x1={x} y1={PAD-4} x2={x} y2={H-PAD+4}
                stroke="#d1d5db" strokeWidth="1.5" strokeDasharray="3,2" />
              <text x={x > W-50 ? x-3 : x+3} textAnchor={x > W-50 ? "end" : "start"} y={PAD-8} fontSize="13" fill="#374151" fontWeight="600">
                {years[i]}
              </text>
            </g>
          );
        })}

        {/* Year label at start */}
        {n > 0 && (
          <text x={PAD} y={H-2} fontSize="13" fill="#374151">{years[0]}</text>
        )}

        {/* Polyline segments per year */}
        {segments.map((seg, si) => (
          <polyline key={si} points={seg.pts} fill="none"
            stroke={lineColor(seg.yr)} strokeWidth="2.5" strokeLinejoin="round" />
        ))}

        {/* Dots */}
        {vals.map((v, i) => {
          const yr = years[i];
          const isLast = i === lastIdx;
          const isInicial = history[i]?.isInicial || history[i]?.roundName?.includes("Inicial");
          const showLabel = i === 0 || isLast || n <= 8 || yearChanges.includes(i) || isInicial;
          const cx = PAD + i * xStep;
          const cy = yScale(v);
          const iniLabel = history[i]?.roundName?.includes("2026") ? "Ini.26" : "Ini.";
          return (
            <g key={i}>
              {isInicial ? (
                // Open diamond for inicial points
                <polygon
                  points={`${cx},${cy-6} ${cx+6},${cy} ${cx},${cy+6} ${cx-6},${cy}`}
                  fill="#fff" stroke={yr===2025?"#1a472a":"#2f5f9e"} strokeWidth="2"
                />
              ) : (
                <circle cx={cx} cy={cy} r={isLast ? 6 : 4}
                  fill={dotColor(yr, isLast)} stroke="#fff" strokeWidth="1.5" />
              )}
              {showLabel && (
                <text x={isLast && !isInicial ? cx - 8 : cx} y={cy - (isInicial ? 11 : 9)} textAnchor={isLast && !isInicial ? "end" : "middle"}
                  fontSize="13" fontWeight={isLast || isInicial ? "bold" : "normal"}
                  fill={isLast ? "#92400e" : isInicial ? (yr===2025?"#1a472a":"#2f5f9e") : yr === 2025 ? "#374151" : "#2f5f9e"}>
                  {v}
                </text>
              )}
              {isInicial && (
                <text x={cx} y={cy + 20} textAnchor="middle" fontSize="13"
                  fill={yr===2025?"#1a472a":"#2f5f9e"} fontWeight="600">
                  {iniLabel}
                </text>
              )}
            </g>
          );
        })}
      </svg>
    </div>
  );
}

// ======== STATS ========
function Stats({ allRounds, players, rankings, year, hcp2026, availableYears }) {
  const [tab, setTab] = useState("hcp");
  const [selPlayer, setSelPlayer] = useState("all");
  const [perfPlayer, setPerfPlayer] = useState("all");
  const [statsYear, setStatsYear] = useState("all"); // default all years for HCP evolution

  // Filter rounds by selected statsYear
  const rounds = useMemo(() => {
    if (statsYear === "all") return allRounds;
    return allRounds.filter(r => roundYear(r) === parseInt(statsYear));
  }, [allRounds, statsYear]);

  // Compute rankings based on statsYear (independent of menu year)
  const effectiveRankings = useMemo(() => {
    // Helper: compute last HCP for a player across all rounds up to now
    const getLastHcp = (pid) => {
      // Last 2026 round played? Use calcDynamicHcp
      const rounds2026 = allRounds.filter(r => roundYear(r) >= 2026).sort((a,b) => new Date(a.date||0)-new Date(b.date||0));
      const played2026 = rounds2026.filter(r => r.scores?.[pid]);
      if (played2026.length > 0) {
        const lastIdx = rounds2026.findIndex(r => r.id === played2026[played2026.length-1].id);
        const _lastR = rounds2026[lastIdx];
          const _lpDate = _lastR.scores_log?.[pid]?.playedAt || _lastR.date;
          const _lafterDate = despuesDeLoJugado(pid, _lpDate, hcp2026);
          return calcDynamicHcp(pid, "__after__"+_lafterDate, rounds2026, players, hcp2026);
      }
      // Sin rondas pero con tarjeta en la Copa del Picado: esa tarjeta ya mueve su HCP
      const soloPicado = Object.keys((hcp2026 && hcp2026.__picado) || {}).map(Number).sort((a, b) => b - a).map(y => picadoQueCuenta(pid, y, hcp2026)).find(Boolean);
      if (soloPicado) return calcDynamicHcp(pid, despuesDelPicado(soloPicado), rounds2026, players, hcp2026);
      // No 2026 rounds — use HCP inicial 2026 if set
      if (hcp2026[pid]?.inicial != null) return hcp2026[pid].inicial;
      // Fall back to last 2025 gross-based HCP
      const gb = ANNUAL_2025[pid]?.grossPts || {};
      const grossVals = Object.values(gb);
      if (grossVals.length > 0) return 36 - grossVals[grossVals.length - 1];
      return null;
    };

    if (statsYear === "all") {
      // Combine 2025 net points + 2026 net points, correct lastHcp
      return players.map(p => {
        // 2025 data
        const a = ANNUAL_2025[p.id];
        const net2025 = a?.netPts ? Object.values(a.netPts) : [];
        // 2026 data
        const rounds2026 = allRounds.filter(r => roundYear(r) >= 2026).sort((a,b) => new Date(a.date||0)-new Date(b.date||0));
        let net2026 = [], tarj2026 = 0;
        rounds2026.forEach((r, rIdx) => {
          if (!r.scores?.[p.id]) return;
          const hcp = calcDynamicHcp(p.id, r.id, rounds2026, players, hcp2026);
          let net = 0;
          r.scores[p.id].forEach((s, i) => { net += stablefordNet(s, COURSE.pars[i], hcp, COURSE.handicapIndex[i]); });
          net2026.push(net);
          tarj2026++;
        });
        const netVals = [...net2025, ...net2026];
        const { total: totalNet, best7: best7Net } = rankingScore(netVals);
        const tarjetas = (a?.numTarjetas || 0) + tarj2026;
        return {
          ...p,
          totalNet,
          totalNetAll: netVals.reduce((s,v)=>s+v,0),
          tarjetas,
          best7Net,
          avgNet: best7Net.length > 0 ? totalNet / best7Net.length : 0,
          currentHcp: getLastHcp(p.id),
        };
      }).sort(tiebreaker);
    }

    const yr = parseInt(statsYear);
    if (yr === 2025) {
      return players.map(p => {
        const a = ANNUAL_2025[p.id];
        const netVals = a?.netPts ? Object.values(a.netPts) : [];
        const grossVals = a?.grossPts ? Object.values(a.grossPts) : [];
        const { total: totalNet, best7: best7Net } = rankingScore(netVals);
        const { total: totalGross, best7: best7Gross } = rankingScore(grossVals);
        // Last HCP for 2025 = 36 - last grossPts entry
        const grossArr = Object.values(a?.grossPts || {});
        const lastHcp2025 = grossArr.length > 0 ? 36 - grossArr[grossArr.length - 1] : null;
        return {
          ...p,
          totalNet, totalGross,
          totalNetAll: a?.totalNet || 0,
          totalGrossAll: a?.totalGross || 0,
          tarjetas: a?.numTarjetas || 0,
          best7Net, best7Gross,
          avgNet: best7Net.length > 0 ? totalNet / best7Net.length : 0,
          avgGross: best7Gross.length > 0 ? totalGross / best7Gross.length : 0,
          netByMonth: a?.netPts || {},
          grossByMonth: a?.grossPts || {},
          strokesByMonth: a?.strokes || {},
          hcpHistory: [],
          currentHcp: lastHcp2025,
        };
      }).sort(tiebreaker);
    }
    // 2026+
    const yearRounds = allRounds.filter(r => roundYear(r) === yr);
    return computeRankingsFromRounds(players, yearRounds, yr, hcp2026);
  }, [statsYear, allRounds, players, hcp2026, availableYears]);

  // Build HCP history per round (sorted by date)
  const sortedRounds = useMemo(() =>
    [...rounds].sort((a,b) => new Date(a.date||0) - new Date(b.date||0)),
  [rounds]);

  // Helper: get gross HCP for a player in a 2025 round — always from INIT_DATA
  const get2025Hcp = (pid, roundName) => {
    const gb = ANNUAL_2025[pid]?.grossPts || {};
    if (gb[roundName] != null) return 36 - gb[roundName];
    const monthMap = {"Marzo":"Mar","Abril":"Abr","Mayo":"May","Junio":"Jun","Julio":"Jul","Agosto":"Ago","Septiembre":"Sep","Octubre":"Oct","Noviembre":"Nov","Diciembre":"Dic","Adicional 1":"Adic 1","Adicional 2":"Adic 2"};
    for (const [full,abbr] of Object.entries(monthMap)) {
      if ((roundName.includes(full)||roundName.includes(abbr)) && gb[abbr]!=null) return 36-gb[abbr];
    }
    if (roundName.includes("Adic")) { const n=roundName.includes("2")?"Adic 2":"Adic 1"; if(gb[n]!=null) return 36-gb[n]; }
    return null;
  };
  // Determine if a round belongs to 2025 (for HCP calc mode)
  const isRound2025 = (r) => roundYear(r) === 2025;

  // For HCP chart: collect hcp per player per round
  const hcpData = useMemo(() => {
    const data = {};
    players.forEach(p => {
      data[p.id] = [];
      // Add HCP Inicial anchor
      const h0 = isRound2025(sortedRounds[0]) ? (ANNUAL_2025[p.id] ? p.handicap : null) : (hcp2026[p.id]?.inicial ?? p.handicap);
      if (h0 != null) data[p.id].push({ roundName: "HCP Inicial", hcp: h0, isInicial: true, year: sortedRounds.length ? roundYear(sortedRounds[0]) : undefined });
      sortedRounds.forEach((r, rIdx) => {
        if (!r.scores?.[p.id]) return;
        let hcp;
        if (isRound2025(r)) {
          // 2025: get2025Hcp = 36-grossPts = HCP after that round ✓
          hcp = get2025Hcp(p.id, r.name);
          if (hcp === null) return;
        } else {
          // 2026: rIdx+1 = HCP after this round
          const _pd3 = r.scores_log?.[p.id]?.playedAt || r.date;
              const _ad3 = new Date(new Date(_pd3).getTime()+86400000).toISOString().slice(0,10);
              hcp = calcDynamicHcp(p.id, "__after__"+_ad3, sortedRounds, players, hcp2026);
        }
        data[p.id].push({ roundName: r.name, hcp, date: r.date, year: roundYear(r) });
      });
    });
    return data;
  }, [sortedRounds, players, hcp2026, effectiveRankings]);

  // Average HCP per round — HCP after each round
  const avgHcpPerRound = useMemo(() => {
    return sortedRounds.map((r, rIdx) => {
      const hcps = players
        .filter(p => r.scores?.[p.id])
        .map(p => {
          if (isRound2025(r)) return get2025Hcp(p.id, r.name);
          const _pd4 = r.scores_log?.[p.id]?.playedAt || r.date;
              const _ad4 = new Date(new Date(_pd4).getTime()+86400000).toISOString().slice(0,10);
              return calcDynamicHcp(p.id, "__after__"+_ad4, sortedRounds, players, hcp2026);
        })
        .filter(h => h !== null);
      return {
        roundName: r.name, year: roundYear(r),
        avg: hcps.length ? Math.round(hcps.reduce((s,v)=>s+v,0)/hcps.length) : null
      };
    }).filter(x => x.avg !== null);
  }, [sortedRounds, players, hcp2026, effectiveRankings]);

  // Performance: hole avg — filterable by player
  const holePerf = useMemo(() => {
    const sums = Array(18).fill(0);
    const counts = Array(18).fill(0);
    sortedRounds.forEach(r => {
      if (!r.scores) return;
      const entries = perfPlayer === "all"
        ? Object.entries(r.scores)
        : Object.entries(r.scores).filter(([pid]) => pid === perfPlayer);
      entries.forEach(([, holes]) => {
        holes.forEach((s,i) => { if (s > 0) { sums[i]+=s; counts[i]++; } });
      });
    });
    return sums.map((s,i) => ({
      hole: i+1, par: COURSE.pars[i],
      avg: counts[i] ? s/counts[i] : null,
      count: counts[i]
    }));
  }, [sortedRounds, perfPlayer]);

  // Selected player data for HCP chart
  const selectedPlayerData = selPlayer === "all"
    ? avgHcpPerRound.map(x => ({ roundName: x.roundName, hcp: x.avg, year: x.year }))
    : (hcpData[selPlayer] || []);

  const selectedPlayerInicial = selPlayer === "all"
    ? (avgHcpPerRound[0]?.avg ?? 20)
    : (year >= 2026 ? (hcp2026[selPlayer]?.inicial ?? players.find(p=>p.id===selPlayer)?.handicap ?? 20)
       : (players.find(p=>p.id===selPlayer)?.handicap ?? 20));

  const holeColor = (avg, par) => {
    if (!avg) return "#d5dae0";
    const d = avg - par;
    if (d <= 1) return "#3f6d4e";       // par o mejor / bogey → verde
    if (d <= 2) return "#4a6a94";       // doble bogey → azul
    return "#a8322d";                   // más que doble bogey → rojo
  };

  const holeLabel = (avg, par) => {
    if (!avg) return "-";
    const d = avg - par;
    if (d <= 0) return "≤Par";
    if (d <= 1) return "Bogey";
    if (d <= 2) return "D.Bogey";
    return "+"+Math.round(d);
  };

  const tabs = [
    { id:"hcp", label:"HCP Medio" },
    { id:"perf", label:"Rendimiento" },
    { id:"ranking", label:"Ranking" },
  ];

  return (
    <div style={S.view}>
      <div style={{marginBottom:20}}>
        <h1 style={S.title}>Estadísticas</h1>
        <p style={S.sub}>{statsYear === "all" ? "Todas las temporadas" : `Temporada ${statsYear}`}</p>
      </div>

      {/* Tab switcher */}
      <div style={{display:"flex",gap:6,marginBottom:12,flexWrap:"wrap"}}>
        {tabs.map(t => (
          <button key={t.id} style={{...S.chip,...(tab===t.id?{backgroundColor:"#1a472a",color:"#fff",borderColor:"#1a472a"}:{})}}
            onClick={()=>setTab(t.id)}>{t.label}</button>
        ))}
      </div>

      {/* Year selector — all tabs */}
      <div style={{fontSize:13,fontWeight:700,color:"#374151",textTransform:"uppercase",letterSpacing:"0.03em",marginBottom:6}}>Temporada</div>
      <div style={{display:"flex",gap:6,flexWrap:"wrap",marginBottom:16}}>
        <button
          style={{...S.chip,...(statsYear==="all"?{backgroundColor:"#1a472a",color:"#fff",borderColor:"#1a472a"}:{})}}
          onClick={()=>setStatsYear("all")}
        >Todas</button>
        {availableYears.map(y => (
          <button key={y}
            style={{...S.chip,...(statsYear===String(y)?{backgroundColor:"#1a472a",color:"#fff",borderColor:"#1a472a"}:{})}}
            onClick={()=>setStatsYear(String(y))}
          >{y}</button>
        ))}
      </div>

      {/* ── HCP Medio ── */}
      {tab==="hcp" && (
        <div style={S.card}>
          <Banda>Evolución del Handicap</Banda>
          <div style={{display:"grid",gap:8,marginBottom:12}}>
            <div style={{fontSize:10,color:"#374151",marginTop:2}}>HCP mostrado = resultado <b>después</b> de cada ronda jugada · primer punto = HCP Inicial</div>
            <select style={{...S.input,width:"auto",minWidth:160}}
              value={selPlayer} onChange={e=>setSelPlayer(e.target.value)}>
              <option value="all">Promedio todos</option>
              {players.map(p => (
                <option key={p.id} value={p.id}>{p.name}</option>
              ))}
            </select>
          </div>
          {selectedPlayerData.length === 0 ? (
            <div style={{textAlign:"center",color:"#374151",padding:24}}>Sin datos de rondas para este año</div>
          ) : (
            <>
              <HcpChart history={selectedPlayerData} inicial={selectedPlayerInicial} />
              <HcpPorTemporada history={selectedPlayerData} />
              {selPlayer==="all" && (
                <p style={{fontSize:11,color:"#374151",marginTop:8}}>Promedio del HCP de todos los jugadores que participaron en cada ronda</p>
              )}
            </>
          )}
        </div>
      )}

      {/* ── Performance por hoyo ── */}
      {tab==="perf" && (
        <div style={S.card}>
          <Banda>Rendimiento por hoyo</Banda>
          <div style={{ marginBottom: 10 }}><select style={{...S.input,width:"auto",minWidth:160}}
              value={perfPlayer} onChange={e=>setPerfPlayer(e.target.value)}>
              <option value="all">Todos los jugadores</option>
              {players.map(p => (
                <option key={p.id} value={p.id}>{p.name}</option>
              ))}
            </select></div>
          <div style={{fontSize:11,color:"#374151",marginBottom:12}}>
            {perfPlayer==="all"
              ? "Promedio de todos los jugadores en todas las rondas"
              : `Promedio de ${players.find(p=>p.id===perfPlayer)?.name} en todas sus rondas`}
          </div>
          <div className="denso" style={{display:"grid",gap:16,marginBottom:16}}>
            {[0, 9].map(desde => {
              const maxAvg = Math.max(...holePerf.map(h=>h.avg||0), 1);
              return (
                <div key={desde}>
                  <div style={{fontSize:14,fontWeight:700,color:"#374151",marginBottom:4}}>{desde ? "Vuelta" : "Ida"}</div>
                  <div style={{display:"flex",gap:4,alignItems:"flex-end",height:150}}>
                    {holePerf.slice(desde, desde + 9).map(({hole,par,avg}) => (
                      <div key={hole} style={{flex:1,minWidth:0,display:"flex",flexDirection:"column",alignItems:"center",height:"100%",justifyContent:"flex-end"}}>
                        <div style={{fontSize:13,color:"#1f2937",marginBottom:3,fontWeight:700}}>{avg?avg.toFixed(1):"-"}</div>
                        <div style={{width:"100%",maxWidth:34,borderRadius:"4px 4px 0 0",
                          backgroundColor:holeColor(avg,par),
                          height:avg?`${(avg/(maxAvg+0.5))*100}%`:"2px",
                          minHeight:4,transition:"height 0.3s",opacity:0.9}} />
                        <div style={{fontSize:15,fontWeight:800,marginTop:4,color:"#1f2937"}}>{hole}</div>
                        <div style={{fontSize:12.5,color:"#374151",whiteSpace:"nowrap"}}>P{par}</div>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
          {/* Legend */}
          <div style={{display:"flex",gap:12,flexWrap:"wrap",marginBottom:16}}>
            {[{c:"#3f6d4e",l:"Par o Bogey"},
              {c:"#4a6a94",l:"Doble Bogey"},
              {c:"#a8322d",l:"Más que Doble"}
            ].map(x=>(
              <div key={x.l} style={{display:"flex",alignItems:"center",gap:5,fontSize:11,color:"#374151"}}>
                <div style={{width:12,height:12,borderRadius:3,backgroundColor:x.c}}/>
                {x.l}
              </div>
            ))}
          </div>
          {/* Table */}
          <div style={S.tblWrap}><table style={S.tbl}><thead><tr>
            <th style={S.th}>Hoyo</th><th style={S.th}>Par</th>
            <th style={S.th}>Promedio</th><th style={S.th}>vs Par</th>
            <th style={S.th} className="col-sec">Categoría</th><th style={S.th} className="col-sec">Rondas</th>
          </tr></thead><tbody>
            {holePerf.map(({hole,par,avg,count}) => (
              <tr key={hole} style={S.tr}>
                <td style={{...S.td,fontWeight:700}}>{hole}</td>
                <td style={S.td}>{par}</td>
                <td style={{...S.td,fontWeight:600}}>{avg?avg.toFixed(2):"-"}</td>
                <td style={{...S.td,fontWeight:600,color:avg&&avg-par>0?"#9b2c2c":"#1f6f43"}}>
                  {avg?(avg-par>0?"+":"")+(avg-par).toFixed(2):"-"}
                </td>
                <td style={S.td} className="col-sec">
                  <span style={{padding:"2px 8px",borderRadius:10,backgroundColor:holeColor(avg,par),
                    color:"#fff",fontSize:11,fontWeight:700,whiteSpace:"nowrap"}}>
                    {holeLabel(avg,par)}
                  </span>
                </td>
                <td style={{...S.td,color:"#374151"}} className="col-sec">{count}</td>
              </tr>
            ))}
          </tbody></table></div>
        </div>
      )}

      {/* ── Ranking completo ── */}
      {tab==="ranking" && (
        <div style={S.card}>
          <Banda>Ranking {statsYear === "all" ? "Completo" : statsYear}</Banda>
          <div style={{fontSize:11,color:"#374151",marginBottom:10}}>
            Jugadores con menos de 7 rondas: suma de todas · Con 7 o más: suma de las mejores 7
          </div>
          <div style={S.tblWrap}><table style={S.tbl}><thead><tr>
            <th style={S.th}>#</th>
            <th style={{...S.th,textAlign:"left"}}>Jugador</th>
            <th style={{...S.th,color:"#8a6508"}}>HCP★</th>
            <th style={S.th}>Tarj.</th>
            <th style={{...S.th,color:"#1a472a"}}>PTS</th>
            <th style={S.th}>Prom</th>
            <th style={S.th}>Modo</th>
          </tr></thead><tbody>
            {effectiveRankings.filter(p=>p.tarjetas>0).map((p,i) => (
              <tr key={p.id} style={S.tr}>
                <td style={S.td}><span style={{...S.rank,...(i<3?S["rank"+i]:{})}}>
                  {i<3 ? <Medalla i={i} /> : i+1}
                </span></td>
                <td style={{...S.td,textAlign:"left",fontWeight:600}}>{p.name}</td>
                <td style={{...S.td,fontWeight:700,color:"#8a6508"}}>{p.currentHcp ?? p.handicap}</td>
                <td style={S.td}>{p.tarjetas}</td>
                <td style={{...S.td,fontWeight:800,color:"#1f2933",fontSize:15}}>{p.totalNet}</td>
                <td style={{...S.td,color:"#374151"}}>{p.avgNet?.toFixed(1)}</td>
                <td style={S.td}>
                  <span style={{fontSize:10,padding:"2px 7px",borderRadius:8,
                    backgroundColor:p.tarjetas>=7?"#f1f3f5":"#f6ecd2",
                    color:p.tarjetas>=7?"#1a472a":"#92400e",fontWeight:600}}>
                    {p.tarjetas>=7?"Mejores 7":"Suma"}
                  </span>
                </td>
              </tr>
            ))}
          </tbody></table></div>
        </div>
      )}
    </div>
  );
}

// ======== SETTINGS ========
// ======== PANEL DE LIMPIEZA DE FOTOS POR AÑO ========
// ======== COMPRESIÓN DE FOTOS ANTIGUAS ========
// Las tarjetas se guardaron a 1200px / JPEG 0.75 (~120-150KB). Para archivo basta 1000px / 0.6
// (~45-70KB, legible). Sólo se reescribe si ahorra al menos 20%, y se saltan las fotos ya livianas
// para no recomprimir dos veces la misma imagen.
const FOTO_LIVIANA = { maxDim: 1000, quality: 0.6, minBytes: 75000, minAhorro: 0.2 };

function recompressDataUrl(dataUrl, maxDim, quality) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
      const w = Math.round(img.width * scale), h = Math.round(img.height * scale);
      const c = document.createElement("canvas");
      c.width = w; c.height = h;
      const ctx = c.getContext("2d");
      ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, w, h);
      ctx.drawImage(img, 0, 0, w, h);
      resolve(c.toDataURL("image/jpeg", quality));
    };
    img.onerror = () => reject(new Error("foto ilegible"));
    img.src = dataUrl;
  });
}

// Analiza una ronda y devuelve los updates (sin escribir). El índice de la ronda se rehace completo.
async function analizarFotosRonda(rid, opts = FOTO_LIVIANA) {
  const node = await fbGet(`${DB.roundPhotos}/${rid}`, null);
  const out = { fotos: 0, antes: 0, despues: 0, cambiadas: 0, muestra: null, updates: {} };
  if (!node) return out;
  const entries = Array.isArray(node) ? node.map((v, i) => [String(i), v]) : Object.entries(node);
  const index = {};
  for (const [k, v] of entries) {
    if (!v) continue;
    const src = typeof v === "string" ? v : v.src;
    if (!src || !src.startsWith("data:image")) continue;
    out.fotos++;
    const b0 = approxBytes(src);
    out.antes += b0;
    let b = b0;
    if (b0 >= opts.minBytes) {
      try {
        const nuevo = await recompressDataUrl(src, opts.maxDim, opts.quality);
        const b1 = approxBytes(nuevo);
        if (b1 <= b0 * (1 - opts.minAhorro)) {
          b = b1; out.cambiadas++;
          out.updates[`${DB.roundPhotos}/${rid}/${k}${typeof v === "string" ? "" : "/src"}`] = nuevo;
          if (!out.muestra) out.muestra = { antes: src, despues: nuevo, b0, b1 };
        }
      } catch { /* foto dañada: se deja como está */ }
    }
    out.despues += b;
    index[k] = b;
  }
  if (out.cambiadas) out.updates[`${DB.photoIndex}/${rid}`] = index;
  return out;
}

function PhotoCleanup({ rounds, photoIndex }) {
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState(null);

  const roundById = useMemo(() => {
    const m = {};
    rounds.forEach(r => { m[r.id] = r; });
    return m;
  }, [rounds]);

  // Agrupa el índice de fotos por año calendario de la ronda
  const byYear = useMemo(() => {
    const acc = {};
    Object.entries(photoIndex || {}).forEach(([rid, entry]) => {
      const r = roundById[rid];
      const y = r ? roundYear(r) : "Sin ronda";
      const items = Object.values(entry || {});
      if (!items.length) return;
      if (!acc[y]) acc[y] = { year: y, roundIds: [], photos: 0, bytes: 0 };
      acc[y].roundIds.push(rid);
      acc[y].photos += items.length;
      acc[y].bytes += items.reduce((s, b) => s + (typeof b === "number" ? b : 0), 0);
    });
    return Object.values(acc).sort((a, b) => String(b.year).localeCompare(String(a.year)));
  }, [photoIndex, roundById]);

  const currentYear = new Date().getFullYear();
  const totalBytes = byYear.reduce((s, g) => s + g.bytes, 0);
  const mb = (b) => (b / 1048576).toFixed(1);

  const purgeYear = async (g) => {
    const label = g.year === "Sin ronda" ? "rondas eliminadas" : g.year;
    if (!confirm(`¿Borrar las ${g.photos} fotos de ${label} (≈${mb(g.bytes)} MB)?\n\nLos scores NO se tocan — sólo se elimina el respaldo fotográfico. Esta acción no se puede deshacer.`)) return;
    setBusy(true); setMsg(null);
    try {
      await fbDeleteRoundPhotos(g.roundIds);
      setMsg(`✅ ${g.photos} fotos de ${label} eliminadas (≈${mb(g.bytes)} MB liberados)`);
    } catch (e) {
      setMsg("❌ Error al borrar: " + e.message);
    } finally { setBusy(false); }
  };

  // ---- Compresión por año: 1) analizar (muestra antes/después)  2) aplicar ----
  const [comp, setComp] = useState(null); // {year, fase, prog, total, fotos, antes, despues, cambiadas, muestra, porRonda}
  const analizar = async (g) => {
    setMsg(null); setBusy(true);
    const base = { year: g.year, fase: "analizando", prog: 0, total: g.roundIds.length, fotos: 0, antes: 0, despues: 0, cambiadas: 0, muestra: null, porRonda: {} };
    setComp(base);
    const acc = { ...base };
    try {
      for (const rid of g.roundIds) {
        const r = await analizarFotosRonda(rid);
        acc.fotos += r.fotos; acc.antes += r.antes; acc.despues += r.despues; acc.cambiadas += r.cambiadas;
        if (!acc.muestra && r.muestra) acc.muestra = r.muestra;
        if (r.cambiadas) acc.porRonda[rid] = r.updates;
        acc.prog++;
        setComp({ ...acc });
      }
      setComp({ ...acc, fase: "listo" });
    } catch (e) {
      setComp(null); setMsg("❌ Error al analizar: " + e.message);
    } finally { setBusy(false); }
  };
  const aplicar = async () => {
    if (!comp) return;
    const label = comp.year === "Sin ronda" ? "rondas eliminadas" : comp.year;
    if (!confirm(`¿Comprimir ${comp.cambiadas} fotos de ${label}? Pasan de ≈${mb(comp.antes)} MB a ≈${mb(comp.despues)} MB.\n\nLos scores no se tocan. Las fotos quedan en versión liviana y no se puede volver a la original.`)) return;
    setBusy(true);
    const rids = Object.keys(comp.porRonda);
    let hechas = 0;
    try {
      for (const rid of rids) {
        setComp(c => ({ ...c, fase: "aplicando", prog: hechas, total: rids.length }));
        await fbUpdateStrict(comp.porRonda[rid], 30000);
        hechas++;
      }
      setMsg(`✅ ${comp.cambiadas} fotos de ${label} comprimidas: ≈${mb(comp.antes)} MB → ≈${mb(comp.despues)} MB`);
      setComp(null);
    } catch (e) {
      setMsg(`❌ Se comprimieron ${hechas} de ${rids.length} rondas y luego falló: ${e.message}. Puedes volver a comprimir ese año; lo ya comprimido se salta.`);
      setComp(null);
    } finally { setBusy(false); }
  };

  const rebuild = async () => {
    setBusy(true); setMsg(null);
    try {
      const n = await fbRebuildPhotoIndex();
      setMsg(`✅ Índice reconstruido: ${n} fotos encontradas`);
    } catch (e) {
      setMsg("❌ Error: " + e.message);
    } finally { setBusy(false); }
  };

  return (
    <div style={S.card}>
      <Banda accion={<button style={{...S.btn,...S.btnS,fontSize:11,padding:"4px 10px"}} onClick={rebuild} disabled={busy}>
          🔄 Reconstruir índice
        </button>}>Fotos de las tarjetas</Banda>
      <p style={{fontSize:12,color:"#374151",marginBottom:12}}>
        Las fotos son lo que más pesa en la base de datos. <b>Comprimir</b> deja cada tarjeta en una versión liviana
        (entre la mitad y un tercio del peso) que se sigue leyendo bien; <b>Borrar</b> las elimina. Ninguna de las dos afecta los scores ni el ranking.
        {totalBytes > 0 && <> Total actual: <b>≈{mb(totalBytes)} MB</b>.</>}
      </p>

      {msg && (
        <div style={{padding:"10px 14px",borderRadius:8,marginBottom:12,fontSize:13,fontWeight:600,
          backgroundColor: msg.startsWith("✅") ? "#f1f7f2" : "#fef2f2",
          color: msg.startsWith("✅") ? "#065f46" : "#991b1b"}}>{msg}</div>
      )}

      {byYear.length === 0 ? (
        <div style={{fontSize:13,color:"#374151",padding:"12px 0"}}>
          No hay fotos indexadas. Si sabes que existen fotos cargadas antes de esta versión, usa "Reconstruir índice".
        </div>
      ) : (
        <div style={S.tblWrap}><table style={S.tbl}><thead><tr>
          <th style={{...S.th,textAlign:"left"}}>Año</th>
          <th style={S.th}>Rondas</th>
          <th style={S.th}>Fotos</th>
          <th style={S.th}>Peso aprox.</th>
          <th style={S.th}></th>
        </tr></thead><tbody>
          {byYear.map(g => {
            const isCurrent = g.year === currentYear;
            return (
              <tr key={g.year} style={S.tr}>
                <td style={{...S.td,textAlign:"left",fontWeight:700,fontSize:13}}>
                  {g.year}{isCurrent && <span style={{fontSize:10,color:"#374151",fontWeight:600,marginLeft:6}}>en curso</span>}
                </td>
                <td style={{...S.td,fontSize:12,color:"#374151"}}>{g.roundIds.length}</td>
                <td style={{...S.td,fontSize:12,color:"#374151"}}>{g.photos}</td>
                <td style={{...S.td,fontSize:12,fontWeight:600,color:"#374151"}}>≈{mb(g.bytes)} MB</td>
                <td style={{...S.td,display:"flex",gap:6,justifyContent:"flex-end"}}>
                  <button onClick={() => analizar(g)} disabled={busy}
                    style={{padding:"6px 12px",borderRadius:6,fontSize:12,fontWeight:600,cursor: busy ? "wait" : "pointer",
                      border:"1px solid #a9cdb5",backgroundColor:"#f1f7f2",color:"#166534"}}>
                    🗜️ Comprimir
                  </button>
                  <button
                    onClick={() => purgeYear(g)}
                    disabled={busy}
                    style={{padding:"6px 12px",borderRadius:6,fontSize:12,fontWeight:600,cursor: busy ? "wait" : "pointer",
                      border: isCurrent ? "1px solid #d1d5db" : "1px solid #e0b4ae",
                      backgroundColor: isCurrent ? "#f9fafb" : "#fef2f2",
                      color: isCurrent ? "#374151" : "#991b1b"}}>
                    🗑️ Borrar
                  </button>
                </td>
              </tr>
            );
          })}
        </tbody></table></div>
      )}

      {comp && (
        <div style={{marginTop:14,padding:14,borderRadius:10,border:"1px solid #a9cdb5",backgroundColor:"#f1f3f5"}}>
          <div style={{fontWeight:700,fontSize:13,marginBottom:6}}>
            🗜️ Comprimir fotos {comp.year}{" "}
            <span style={{fontWeight:500,color:"#374151"}}>
              {comp.fase === "analizando" ? `· analizando ronda ${comp.prog} de ${comp.total}…`
                : comp.fase === "aplicando" ? `· guardando ronda ${comp.prog + 1} de ${comp.total}…` : ""}
            </span>
          </div>
          <div style={{fontSize:13,color:"#374151",marginBottom:10}}>
            {comp.fotos} fotos · ≈{mb(comp.antes)} MB → <b>≈{mb(comp.despues)} MB</b>
            {comp.antes > 0 && <> (−{Math.round((1 - comp.despues / comp.antes) * 100)}%)</>}
            {comp.fase !== "analizando" && comp.fotos - comp.cambiadas > 0 && <span style={{color:"#374151"}}> · {comp.fotos - comp.cambiadas} ya estaban livianas</span>}
          </div>
          {comp.muestra && (
            <>
              <div style={{fontSize:12,color:"#374151",marginBottom:6}}>Revisa que la versión liviana se lea bien antes de aplicar:</div>
              <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:8,marginBottom:12}}>
                {[["Original", comp.muestra.antes, comp.muestra.b0], ["Liviana", comp.muestra.despues, comp.muestra.b1]].map(([l, src, b]) => (
                  <a key={l} href={src} target="_blank" rel="noreferrer" style={{textDecoration:"none",color:"#374151"}}>
                    <img src={src} alt={l} style={{width:"100%",borderRadius:6,border:"1px solid #d5dae0",backgroundColor:"#111"}} />
                    <div style={{fontSize:11,textAlign:"center",marginTop:2}}>{l} · {Math.round(b / 1024)} KB</div>
                  </a>
                ))}
              </div>
            </>
          )}
          <div style={{display:"flex",gap:8}}>
            <button style={{...S.btn,...S.btnS}} disabled={comp.fase === "aplicando"} onClick={() => setComp(null)}>Cancelar</button>
            {comp.fase === "listo" && (comp.cambiadas > 0
              ? <button style={{...S.btn,...S.btnP,flex:1}} disabled={busy} onClick={aplicar}>Aplicar a {comp.cambiadas} fotos</button>
              : <span style={{fontSize:12,color:"#374151",alignSelf:"center"}}>No hay nada que comprimir en este año.</span>)}
          </div>
        </div>
      )}
    </div>
  );
}

// ======== TEMPORADAS (Config) ========
// Abrir/editar una temporada: fechas, rondas, mejores N, HCP iniciales y reglamento.
const REGLAS_HCP = [
  { id: "menor", label: "Menor entre GP del año anterior y Federación" },
  { id: "gp", label: "GP del año anterior" },
  { id: "fed", label: "Federación" },
  { id: "promedio", label: "Promedio entre GP y Federación" },
];

// HCP inicial según la regla. Sin GP (jugador nuevo): Federación × % de nuevos.
function hcpInicialSegun(regla, gp, fed, pctNuevos) {
  const g = gp === "" || gp == null || isNaN(Number(gp)) ? null : Number(gp);
  const f = fed === "" || fed == null || isNaN(Number(fed)) ? null : Number(fed);
  if (g == null && f == null) return null;
  if (g == null) return Math.round(f * (Number(pctNuevos) || 100) / 100);
  if (f == null) return g;
  if (regla === "gp") return g;
  if (regla === "fed") return f;
  if (regla === "promedio") return Math.round((g + f) / 2);
  return Math.min(g, f);
}

const REGLAMENTO_BASE_2026 = [
  { titulo: "Socios", texto: "**Art. 1:** La Copa Grosspi es un campeonato entre socios del Club de Golf Lomas de La Dehesa. Su propósito es **cultivar la amistad y la camaradería**. Cualquier discusión deberá resolverse antes de llegar al hoyo 19.\n\n**Art. 2:** El socio deberá tener índice de la Federación Chilena de Golf vigente.\n\n**Art. 3:** Campeonato del [inicio] al [fin]. Premiación: [fecha].\n\n**Art. 4 - Comité Organizador:**\n\n- Presidente:\n- Tesorero:\n- Estadísticas:\n- Diversión:\n\n**Art. 5:** Nuevos socios requieren presentación por 4 integrantes, 3 juegos con diferentes jugadores, informe favorable, y HCP máximo 26 en Federación.\n\n**Art. 7:** La falta de caballerosidad será sancionada con eliminación del registro." },
  { titulo: "Competencia", texto: "**Art. 8:** Acumulación de puntajes. **12 fechas**: 10 mensuales + 2 adicionales (a elección, máx 1 adicional por mes). En noviembre se puede jugar la fecha de diciembre.\n\nSe consideran las **7 mejores tarjetas** jugadas en el campeonato anual. Se eliminan hasta 5 de las peores.\n\nTarjeta válida: mínimo **3 jugadores Grosspi** presentes. Avisar antes de la salida vía chat oficial.\n\n**Art. 9:** 18 hoyos, **Stableford Neto**, competencia individual por fecha.\n\n**Art. 10 - Excepciones:**\n\n- Mulligan en hoyo 1 (no elegible)\n- Lie mejorado según estado de cancha (definido por Comité)\n- No hay \"dada\": la pelota debe entrar al hoyo\n\n**Art. 11:** Ranking anual = suma de puntos Stableford de las 7 mejores tarjetas (score neto).\n\n**Art. 13:** Premios para 1°, 2° y 3° lugar.\n\n**Copa del Picado:** Se juega el día de la premiación. Mejor neto gana (no puede ser top 3 del campeonato)." },
  { titulo: "Handicap", texto: "**Art. 15:** HCP Grosspi = **36 - Puntos Gross** obtenidos en la fecha.\n\n- T1: HCP Inicial\n- T2: Promedio(Inicial, T1), con tope de +2 si sube\n- T3: Promedio(Inicial, T1, T2)\n- T4: Promedio de las 3 mejores (incluido Inicial)\n- T5: Promedio de las 3 mejores de las últimas 4 jugadas\n- T6+: Promedio de las 3 mejores de las últimas 5 jugadas\n\nJugadores nuevos (sin HCP Grosspi): parten con **Federación al 80%** en T1." },
  { titulo: "Empates", texto: "**Art. 16:** Los empates se dirimen por:\n\n- Suma de las **mejores 3 tarjetas**\n- Si persiste, las **mejores 2 tarjetas**\n- Luego la **mejor tarjeta**\n- Si persiste aún, se define por moneda al aire." },
  { titulo: "Cuotas", texto: "**Art. 14:** Cuota anual: **$[monto]**\n\nDestinos: compra de premios, comida anual, regalos/rifas.\n\nTodos pagan sin excepciones, independiente de si participan o asisten a la comida.\n\n**Art. 18:** Fondo extraprogramático: máx $300.000 para actividades con al menos 10 integrantes." },
];

// HCP final de una temporada (último HCP Grosspi de cada jugador, con la Copa del Picado si corresponde)
function hcpFinalAnio(players, rounds, y, hcpPorAnio) {
  const yr = rounds.filter(r => roundYear(r) === y).sort((a, b) => new Date(a.date) - new Date(b.date));
  if (!yr.length) return {};
  const base = hcpPorAnio[y >= 2027 ? y : 2026] || {};
  const rk = computeRankingsFromRounds(players, yr, y, conTemporadas(base, hcpPorAnio));
  return Object.fromEntries(rk.filter(r => r.currentHcp != null).map(r => [r.id, r.currentHcp]));
}
const finVerano = (y) => `${y}-02-${String(new Date(y, 2, 0).getDate()).padStart(2, "0")}`; // último día de febrero
const diaMes = (iso) => fechaLocal(iso).toLocaleDateString("es-CL", { day: "numeric", month: "long" });
const BASES_VERANO = (y, inicio, fin) => [
  { titulo: "Qué es", texto: "**Amistoso de verano.** Sirve para jugar en el verano y para probar la app y las reglas nuevas antes de la Copa Grosspi " + y + ".\n\n**No cuenta para la Copa " + y + ".** Antes de marzo el administrador lo cierra y se borra completo: la Copa parte de cero." },
  { titulo: "Formato", texto: "- **6 fechas libres**: Verano 1 a Verano 6. Se juegan cualquier día, del " + diaMes(inicio || (y + "-01-01")) + " al " + diaMes(fin || finVerano(y)) + ".\n- Cuentan las **3 mejores tarjetas** de cada jugador.\n- Stableford neto, igual que la Copa.\n- La tarjeta vale con **al menos 3 jugadores Grosspi** en el grupo." },
  { titulo: "HCP", texto: "Se juega con las reglas de HCP " + y + ":\n\n- HCP inicial: el HCP final " + (y - 1) + ".\n- Fechas 1 y 2: con el HCP inicial.\n- Desde la fecha 3: promedio de las 2 mejores entre el inicial y las tarjetas anteriores; desde la fecha 6, las 2 mejores de las últimas 5.\n- El HCP **nunca sube más de 1 punto** de una fecha a la siguiente.\n- Antes de jugar se anota el **HCP de Federación** de cada uno. Si es menor que el de la app, se juega con ese." },
  { titulo: "Tarjetas", texto: "Igual que en la Copa: se anota en vivo o se sube la tarjeta con foto, y el administrador la aprueba." },
];
// Un Abierto creado con las fechas antiguas (parte más adelante, o termina el 1 de marzo): un toque para dejarlo de hoy al último día de febrero
function AjusteFechasVerano({ temporadas, saveTemporada, enInicio }) {
  const [ocupado, setOcupado] = useState(false);
  const [msg, setMsg] = useState(null);
  const yVer = Object.keys(temporadas || {}).map(Number).filter(y => temporadas[y]?.verano).sort((a, b) => b - a)[0] || null;
  const tVer = yVer ? temporadas[yVer] : null, hoy = hoyISO();
  const parteDespues = !!(tVer && tVer.inicio && tVer.inicio > hoy);
  const finViejo = !!(tVer && tVer.fin === `${yVer}-03-01`);
  const caja = { marginTop: enInicio ? 0 : 10, marginBottom: enInicio ? 12 : 0, padding: "10px 12px", borderRadius: 8, border: "1px solid #d9c48f", backgroundColor: "#fbf7ea" };
  if (!tVer || !(parteDespues || finViejo)) return msg ? <div role="status" style={{ ...caja, fontSize: 15, fontWeight: 600, color: msg.type === "ok" ? "#14532d" : "#991b1b" }}>{msg.text}</div> : null;
  const iniNuevo = parteDespues ? hoy : tVer.inicio, finNuevo = finViejo ? finVerano(yVer) : tVer.fin;
  const aplicar = async () => {
    setOcupado(true); setMsg(null);
    try {
      const frase = "del " + diaMes(iniNuevo) + " al " + diaMes(finNuevo);
      const reglamento = (tVer.reglamento || []).map(c => ({ ...c, texto: String(c.texto || "").replace(/del \d{1,2} de [a-záéíóú]+ al \d{1,2} de [a-záéíóú]+/i, frase) }));
      await saveTemporada(yVer, { ...tVer, inicio: iniNuevo, fin: finNuevo, reglamento, actualizada: new Date().toISOString() });
      setMsg({ type: "ok", text: `Listo: el Abierto va ${frase}.` });
    } catch (e) { setMsg({ type: "err", text: e.message === "TIMEOUT" ? "Sin confirmación del servidor (¿sin señal?). Revisa antes de repetir." : "No se pudo: " + e.message }); }
    finally { setOcupado(false); }
  };
  return (
    <div style={caja}>
      <div style={{ fontSize: 15, color: "#1f2937" }}>
        {enInicio ? <><b>Abierto de Verano:</b> hoy </> : "Hoy "}está fijado del {diaMes(tVer.inicio)} al {diaMes(tVer.fin)}.{parteDespues ? <> Lo que se juegue o agende antes <b>no entra al Abierto</b>.</> : null}
      </div>
      {msg && <div role="status" style={{ marginTop: 6, fontSize: 14.5, fontWeight: 600, color: "#991b1b" }}>{msg.text}</div>}
      <button disabled={ocupado} style={{ ...S.btn, ...S.btnP, marginTop: 8, whiteSpace: "normal" }} onClick={aplicar}>{ocupado ? "Guardando…" : `Dejarlo ${parteDespues ? "de hoy" : `del ${diaMes(iniNuevo)}`} al ${diaMes(finNuevo)}`}</button>
    </div>
  );
}

function AbiertoVeranoAdmin({ players, rounds, temporadas, saveTemporada, saveRounds, hcpPorAnio, siguiente, onEditar }) {
  const [paso, setPaso] = useState(null); // null | "crear" | "cerrar"
  const [ocupado, setOcupado] = useState(false);
  const [msg, setMsg] = useState(null);
  const yVer = Object.keys(temporadas || {}).map(Number).filter(y => temporadas[y]?.verano).sort((a, b) => b - a)[0] || null;
  const hoy = hoyISO();
  const puedeCrear = !yVer && !temporadas?.[siguiente] && hoy >= `${siguiente - 1}-11-15` && hoy <= `${siguiente}-03-01`;
  if (!yVer && !puedeCrear && !msg) return null;
  const rondasVer = yVer ? rounds.filter(r => roundYear(r) === yVer && esFechaVerano(r.name)) : [];
  const nTarjetas = rondasVer.reduce((a, r) => a + Object.keys(r.scores || {}).length, 0);
  const err = (e) => setMsg({ type: "err", text: e.message === "TIMEOUT" ? "Sin confirmación del servidor (¿sin señal?). Revisa antes de repetir." : "No se pudo: " + e.message });
  const crear = async () => {
    setOcupado(true); setMsg(null);
    try {
      const y = siguiente, fin = hcpFinalAnio(players, rounds, y - 1, hcpPorAnio), ini = hcpPorAnio[y - 1 >= 2027 ? y - 1 : 2026] || {};
      const hcp = {};
      players.forEach(p => { const gp = fin[p.id] ?? ini[p.id]?.inicial; if (gp != null) hcp[p.id] = { gp, fed: null, inicial: gp }; });
      const inicio = hoy < `${y}-01-01` ? hoy : `${y}-01-01`;
      await saveTemporada(y, { year: y, verano: true, nombre: VERANO_NOMBRE, inicio, fin: finVerano(y), premiacion: "",
        mejores: VERANO_MEJORES, minJugadores: 3, cuota: "", rondas: VERANO_RONDAS, reglaHcp: "menor", pctNuevos: 80, hcp,
        reglamento: BASES_VERANO(y, inicio, finVerano(y)), actualizada: new Date().toISOString() });
      setPaso(null); setMsg({ type: "ok", text: `Abierto de Verano ${y} creado. Las tarjetas y salidas desde hoy van al Abierto.` });
    } catch (e) { err(e); } finally { setOcupado(false); }
  };
  const tVer = yVer ? temporadas[yVer] : null;
  const parteDespues = !!(tVer && tVer.inicio && tVer.inicio > hoy);
  const cerrar = async () => {
    setOcupado(true); setMsg(null);
    try {
      const ids = rondasVer.map(r => r.id);
      if (ids.length) { await saveRounds(rounds.filter(r => !ids.includes(r.id))); await fbDeleteRoundPhotos(ids); }
      await saveTemporada(yVer, null);
      setPaso(null); setMsg({ type: "ok", text: `Abierto de Verano borrado. Ya puedes abrir la temporada ${yVer}.` });
    } catch (e) { err(e); } finally { setOcupado(false); }
  };
  return (
    <div style={{ border: "1px solid #e6dfcf", backgroundColor: "#f8f5ee", borderRadius: 10, padding: "12px 14px", marginBottom: 12 }}>
      <div style={{ fontSize: 16, fontWeight: 700, color: "#1f2933" }}>{VERANO_NOMBRE}{yVer ? ` ${yVer}` : ""}</div>
      {msg && <div role="status" style={{ marginTop: 8, fontSize: 14.5, fontWeight: 600, color: msg.type === "ok" ? "#14532d" : "#991b1b" }}>{msg.text}</div>}
      {yVer ? (
        <>
          <div style={{ fontSize: 14.5, color: "#374151", marginTop: 4 }}>
            {parteDespues ? `Parte el ${diaMes(tVer.inicio)}` : "Amistoso en curso"} · {nTarjetas === 1 ? "1 tarjeta" : `${nTarjetas} tarjetas`} en {rondasVer.length === 1 ? "1 fecha" : `${rondasVer.length} fechas`} · cuentan las {mejoresAnio(yVer)} mejores de {rondasAnio(yVer).length}.
          </div>
          {paso !== "cerrar" && <AjusteFechasVerano temporadas={temporadas} saveTemporada={saveTemporada} />}
          {paso === "cerrar" ? (
            <div style={{ marginTop: 10, padding: "10px 12px", borderRadius: 8, border: "1px solid #e0b4ae", backgroundColor: "#fef2f2" }}>
              <div style={{ fontSize: 15, color: "#7f1d1d", fontWeight: 600 }}>
                Se borran {nTarjetas === 1 ? "la tarjeta" : `las ${nTarjetas} tarjetas`} del Abierto, sus fotos y su configuración. No se puede deshacer. Las temporadas 2025 y 2026 no se tocan.
              </div>
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 10 }}>
                <button disabled={ocupado} style={{ ...S.btn, ...S.btnP, backgroundColor: "#9b2c2c", border: "1px solid #9b2c2c" }} onClick={cerrar}>{ocupado ? "Borrando…" : "Sí, borrar el Abierto"}</button>
                <button disabled={ocupado} style={{ ...S.btn, ...S.btnS }} onClick={() => setPaso(null)}>No, volver</button>
              </div>
            </div>
          ) : (
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 10 }}>
              <button style={{ ...S.btn, ...S.btnS }} onClick={() => onEditar(yVer)}>Editar HCP y fechas</button>
              <button style={{ ...S.btn, ...S.btnS, border: "1px solid #e0b4ae", backgroundColor: "#fef2f2", color: "#9b2c2c" }} onClick={() => setPaso("cerrar")}>Cerrar y borrar el Abierto</button>
            </div>
          )}
        </>
      ) : puedeCrear ? (
        <>
          <div style={{ fontSize: 14.5, color: "#374151", marginTop: 4 }}>
            Amistoso de verano para probar la app y las reglas {siguiente} antes de marzo. 6 fechas libres desde hoy hasta el {diaMes(finVerano(siguiente))}, cuentan las 3 mejores. Parte con el HCP final {siguiente - 1} de cada jugador. Después se borra y la Copa {siguiente} parte de cero.
          </div>
          {paso === "crear" ? (
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 10 }}>
              <button disabled={ocupado} style={{ ...S.btn, ...S.btnP }} onClick={crear}>{ocupado ? "Creando…" : "Sí, crear el Abierto"}</button>
              <button disabled={ocupado} style={{ ...S.btn, ...S.btnS }} onClick={() => setPaso(null)}>No, volver</button>
            </div>
          ) : (
            <button style={{ ...S.btn, ...S.btnP, marginTop: 10 }} onClick={() => setPaso("crear")}>Crear el Abierto de Verano {siguiente}</button>
          )}
        </>
      ) : null}
    </div>
  );
}

function TemporadasAdmin({ players, rounds, temporadas, saveTemporada, saveRounds, hcpPorAnio }) {
  const todos = Object.keys(temporadas || {}).map(Number).filter(y => y >= 2027);
  const anios = todos.filter(y => !temporadas[y]?.verano).sort((a, b) => b - a);
  const hayVerano = todos.some(y => temporadas[y]?.verano);
  const siguiente = Math.max(2026, ...anios) + 1;
  const [editando, setEditando] = useState(null); // año
  if (editando) {
    return <TemporadaEditor key={editando} year={editando} actual={temporadas?.[editando]} players={players} rounds={rounds}
      hcpPorAnio={hcpPorAnio} saveTemporada={saveTemporada} onClose={() => setEditando(null)} />;
  }
  return (
    <div style={S.card}>
      <Banda>Temporadas</Banda>
          <div style={{ marginBottom: 10 }}>{!hayVerano && <button style={{...S.btn,...S.btnP}} onClick={() => setEditando(siguiente)}>＋ Abrir temporada {siguiente}</button>}</div>
      <AbiertoVeranoAdmin players={players} rounds={rounds} temporadas={temporadas} saveTemporada={saveTemporada} saveRounds={saveRounds} hcpPorAnio={hcpPorAnio} siguiente={siguiente} onEditar={setEditando} />
      <p style={{fontSize:12,color:"#374151",margin:"0 0 10px"}}>
        Cada temporada define fechas, rondas, cuántas tarjetas cuentan, los HCP iniciales y el reglamento. 2025 y 2026 quedan como están.
      </p>
      <div style={S.tblWrap}><table style={S.tbl}><thead><tr>
        <th style={{...S.th,textAlign:"left"}}>Año</th><th style={S.th}>Fechas</th><th style={S.th}>Mejores</th><th style={S.th}>HCP</th><th style={S.th}>Reglamento</th><th style={S.th}></th>
      </tr></thead><tbody>
        {anios.map(y => {
          const t = temporadas[y] || {};
          return (
            <tr key={y} style={S.tr}>
              <td style={{...S.td,textAlign:"left",fontWeight:700}}>{y}</td>
              <td style={{...S.td,fontSize:12}}>{t.inicio ? `${fmtFecha(t.inicio)} – ${fmtFecha(t.fin)}` : "—"}</td>
              <td style={S.td}>{t.mejores || 7}</td>
              <td style={S.td}>{Object.keys(t.hcp || {}).length} jug.</td>
              <td style={S.td}>{(t.reglamento || []).length ? `${t.reglamento.length} cap.` : <span style={{color:"#8a5a14"}}>pendiente</span>}</td>
              <td style={S.td}><button style={{...S.btn,...S.btnS,padding:"5px 12px"}} onClick={() => setEditando(y)}>Editar</button></td>
            </tr>
          );
        })}
        <tr style={S.tr}><td style={{...S.td,textAlign:"left",fontWeight:700,color:"#374151"}}>2026</td><td colSpan={5} style={{...S.td,fontSize:12,color:"#374151",textAlign:"left"}}>Cerrada · configuración fija del reglamento 2026</td></tr>
        <tr style={S.tr}><td style={{...S.td,textAlign:"left",fontWeight:700,color:"#374151"}}>2025</td><td colSpan={5} style={{...S.td,fontSize:12,color:"#374151",textAlign:"left"}}>Cerrada · datos históricos</td></tr>
      </tbody></table></div>
    </div>
  );
}

function TemporadaEditor({ year, actual, players, rounds, hcpPorAnio, saveTemporada, onClose }) {
  const prev = year - 1;
  // GP del año anterior = último HCP Grosspi de cada jugador en esa temporada
  const gpPrev = useMemo(() => {
    const yr = rounds.filter(r => roundYear(r) === prev).sort((a, b) => new Date(a.date) - new Date(b.date));
    if (!yr.length) return {};
    const base = prev >= 2027 ? (hcpPorAnio[prev] || {}) : (hcpPorAnio[2026] || {});
    const rk = computeRankingsFromRounds(players, yr, prev, conTemporadas(base, hcpPorAnio));
    return Object.fromEntries(rk.filter(r => r.currentHcp != null).map(r => [r.id, r.currentHcp]));
  }, [rounds, prev, players, hcpPorAnio]);

  const [d, setD] = useState(() => ({
    inicio: actual?.inicio || (year === 2027 ? "2027-03-02" : `${year}-03-01`),
    fin: actual?.fin || (year === 2027 ? "2027-12-12" : `${year}-12-06`),
    premiacion: actual?.premiacion || (year === 2027 ? "2027-12-15" : `${year}-12-10`),
    mejores: String(actual?.mejores ?? 7),
    minJugadores: String(actual?.minJugadores ?? 3),
    cuota: actual?.cuota || (year === 2027 && !actual ? "$100.000" : ""),
    rondas: (actual?.rondas?.length ? actual.rondas : ROUND_NAMES).join("\n"),
    reglaHcp: actual?.reglaHcp || "menor",
    pctNuevos: String(actual?.pctNuevos ?? 80),
  }));
  const [filas, setFilas] = useState(() => Object.fromEntries(players.map(p => {
    const h = actual?.hcp?.[p.id];
    const calc = h ? hcpInicialSegun(actual?.reglaHcp || "menor", gpPrev[p.id], h.fed, actual?.pctNuevos ?? 80) : null;
    return [p.id, { fed: h?.fed != null ? String(h.fed) : "", manual: h && h.inicial != null && h.inicial !== calc ? String(h.inicial) : "", incluir: actual ? !!h : true }];
  })));
  const [caps, setCaps] = useState(() => actual?.reglamento?.length ? actual.reglamento : []);
  const [tab, setTab] = useState("datos");
  const [msg, setMsg] = useState(null);
  const [saving, setSaving] = useState(false);

  const set = (k, v) => setD(x => ({ ...x, [k]: v }));
  const setFila = (pid, k, v) => setFilas(f => ({ ...f, [pid]: { ...f[pid], [k]: v } }));
  const calculado = (pid) => hcpInicialSegun(d.reglaHcp, gpPrev[pid], filas[pid]?.fed, d.pctNuevos);
  const inicialDe = (pid) => {
    const m = filas[pid]?.manual;
    return m !== "" && m != null && !isNaN(Number(m)) ? Number(m) : calculado(pid);
  };
  const incluidos = players.filter(p => filas[p.id]?.incluir);
  const sinHcp = incluidos.filter(p => inicialDe(p.id) == null);

  const guardar = async () => {
    setMsg(null);
    const mejores = Number(d.mejores), minJ = Number(d.minJugadores);
    if (!(mejores > 0)) { setMsg({ type: "err", text: "Indica cuántas tarjetas cuentan." }); setTab("datos"); return; }
    const rondas = d.rondas.split("\n").map(x => x.trim()).filter(Boolean);
    if (!rondas.length) { setMsg({ type: "err", text: "Falta la lista de rondas." }); setTab("datos"); return; }
    if (sinHcp.length && !confirm(`${sinHcp.length} jugador(es) sin HCP inicial: ${sinHcp.map(p => p.name).join(", ")}. Partirán en 20. ¿Guardar igual?`)) { setTab("hcp"); return; }
    const hcp = {};
    incluidos.forEach(p => {
      const ini = inicialDe(p.id);
      if (ini == null) return;
      const fed = filas[p.id].fed;
      hcp[p.id] = { gp: gpPrev[p.id] ?? null, fed: fed === "" ? null : Number(fed), inicial: ini };
    });
    const data = {
      year, inicio: d.inicio, fin: d.fin, premiacion: d.premiacion,
      mejores, minJugadores: minJ > 0 ? minJ : 3, cuota: d.cuota.trim(), rondas,
      reglaHcp: d.reglaHcp, pctNuevos: Number(d.pctNuevos) || 80, hcp,
      ...(actual?.verano ? { verano: true, nombre: actual.nombre || VERANO_NOMBRE } : {}),
      reglamento: caps.filter(c => (c.titulo || "").trim() || (c.texto || "").trim()).map(c => ({ titulo: (c.titulo || "").trim(), texto: c.texto || "" })),
      actualizada: new Date().toISOString(),
    };
    setSaving(true);
    try {
      await saveTemporada(year, data);
      setMsg({ type: "ok", text: `Temporada ${year} guardada.` });
    } catch (e) {
      setMsg({ type: "err", text: e.message === "TIMEOUT" ? "Sin confirmación del servidor (¿sin señal?). Quedó en este teléfono; no cierres la app." : "No se pudo guardar: " + e.message });
    } finally { setSaving(false); }
  };

  const chipOn = { backgroundColor: "#1a472a", color: "#fff", borderColor: "#1a472a" };
  const lbl = (t) => <label style={{...S.label,marginTop:10}}>{t}</label>;
  return (
    <div style={S.card}>
      <Banda accion={<button style={{...S.btn,...S.btnS,padding:"6px 12px"}} onClick={onClose}>← Volver</button>}>{actual?.verano ? `Abierto de Verano ${year}` : `Temporada ${year}`}{actual ? "" : " · nueva"}</Banda>
      <div style={{display:"flex",gap:6,flexWrap:"wrap",marginBottom:12}}>
        {[["datos","1 · Datos"],["hcp","2 · HCP iniciales"],["reglamento","3 · Reglamento"]].map(([k,l]) => (
          <button key={k} style={{...S.chip,...(tab===k?chipOn:{})}} onClick={()=>setTab(k)}>{l}</button>
        ))}
      </div>

      {tab === "datos" && (
        <div style={{maxWidth:520}}>
          <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(150px,1fr))",gap:10}}>
            <div>{lbl("Inicio")}<input type="date" style={S.input} value={d.inicio} onChange={e=>set("inicio",e.target.value)} /></div>
            <div>{lbl("Fin")}<input type="date" style={S.input} value={d.fin} onChange={e=>set("fin",e.target.value)} /></div>
            <div>{lbl("Premiación")}<input type="date" style={S.input} value={d.premiacion} onChange={e=>set("premiacion",e.target.value)} /></div>
          </div>
          <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(150px,1fr))",gap:10}}>
            <div>{lbl("Tarjetas que cuentan")}<input inputMode="numeric" style={S.input} value={d.mejores} onChange={e=>set("mejores",e.target.value.replace(/\D/g,""))} /></div>
            <div>{lbl("Mín. jugadores por tarjeta")}<input inputMode="numeric" style={S.input} value={d.minJugadores} onChange={e=>set("minJugadores",e.target.value.replace(/\D/g,""))} /></div>
            <div>{lbl("Cuota anual")}<input style={S.input} placeholder="$100.000" value={d.cuota} onChange={e=>set("cuota",e.target.value)} /></div>
          </div>
          {lbl("Rondas (una por línea, en orden)")}
          <textarea style={{...S.input,minHeight:200,fontFamily:"inherit"}} value={d.rondas} onChange={e=>set("rondas",e.target.value)} />
          <div style={{fontSize:11,color:"#374151",marginTop:4}}>El nombre debe incluir el mes (p. ej. "T1 - Marzo") para que la carga sugiera la ronda según la fecha.</div>
        </div>
      )}

      {tab === "hcp" && (
        <>
          <div style={{display:"flex",gap:10,flexWrap:"wrap",alignItems:"flex-end",marginBottom:10}}>
            <div style={{flex:"1 1 260px"}}>{lbl("Regla del HCP inicial")}
              <select style={S.input} value={d.reglaHcp} onChange={e=>set("reglaHcp",e.target.value)}>
                {REGLAS_HCP.map(r => <option key={r.id} value={r.id}>{r.label.replace("año anterior", String(prev))}</option>)}
              </select>
            </div>
            <div style={{width:150}}>{lbl("Nuevos: % de Federación")}<input inputMode="numeric" style={S.input} value={d.pctNuevos} onChange={e=>set("pctNuevos",e.target.value.replace(/\D/g,""))} /></div>
          </div>
          <div style={{fontSize:12,color:"#374151",marginBottom:8}}>
            GP {prev} = último HCP Grosspi del año (se calcula solo). Ingresa la Federación; la columna Inicial se calcula con la regla y se puede corregir a mano.
          </div>
          <div style={S.tblWrap}><table style={S.tbl}><thead><tr>
            <th style={S.th}></th><th style={{...S.th,textAlign:"left"}}>Jugador</th><th style={S.th}>GP {prev}</th><th style={S.th}>Fed</th><th style={{...S.th,color:"#1a472a"}}>Inicial {year}</th>
          </tr></thead><tbody>
            {players.map(p => {
              const f = filas[p.id] || {};
              const ini = inicialDe(p.id);
              return (
                <tr key={p.id} style={{...S.tr,opacity:f.incluir?1:0.45}}>
                  <td style={S.td}><input type="checkbox" checked={!!f.incluir} onChange={e=>setFila(p.id,"incluir",e.target.checked)} style={{width:18,height:18}} title="Juega esta temporada" /></td>
                  <td style={{...S.td,textAlign:"left",fontWeight:600,whiteSpace:"normal"}}>{p.name}</td>
                  <td style={S.td}>{gpPrev[p.id] ?? <span style={{color:"#374151"}}>nuevo</span>}</td>
                  <td style={S.td}><input inputMode="numeric" value={f.fed || ""} disabled={!f.incluir} onChange={e=>setFila(p.id,"fed",e.target.value.replace(/[^0-9]/g,""))} style={{...S.input,width:56,padding:"6px",textAlign:"center"}} /></td>
                  <td style={S.td}>
                    <input inputMode="numeric" value={f.manual !== "" ? f.manual : (ini ?? "")} disabled={!f.incluir}
                      onChange={e=>setFila(p.id,"manual",e.target.value.replace(/[^0-9]/g,""))}
                      style={{...S.input,width:56,padding:"6px",textAlign:"center",fontWeight:700,color:"#1a472a",borderColor:f.manual!==""?"#b7791f":"#d1d5db"}} />
                  </td>
                </tr>
              );
            })}
          </tbody></table></div>
          <div style={{fontSize:11,color:"#374151",marginTop:6}}>Borde naranjo = valor corregido a mano. Desmarca a quien no juega {year}.</div>
        </>
      )}

      {tab === "reglamento" && (
        <>
          {caps.length === 0 && (
            <div style={{fontSize:13,color:"#374151",marginBottom:10}}>
              Aún no hay reglamento {year}. Puedes partir del de 2026 y editarlo cuando el Comité lo apruebe.
              <div style={{marginTop:8}}><button style={{...S.btn,...S.btnS}} onClick={()=>setCaps(REGLAMENTO_BASE_2026.map(c=>({...c})))}>Usar reglamento 2026 como base</button></div>
            </div>
          )}
          {caps.map((c, i) => (
            <div key={i} style={{border:"1px solid #d5dae0",borderRadius:8,padding:10,marginBottom:8}}>
              <div style={{display:"flex",gap:8,alignItems:"center",marginBottom:6}}>
                <input style={{...S.input,fontWeight:700}} value={c.titulo} placeholder="Título del capítulo" onChange={e=>setCaps(cs=>cs.map((x,j)=>j===i?{...x,titulo:e.target.value}:x))} />
                <button style={{...S.btn,...S.btnS,padding:"6px 10px",color:"#9b2c2c"}} onClick={()=>confirm(`¿Quitar el capítulo "${c.titulo}"?`) && setCaps(cs=>cs.filter((_,j)=>j!==i))}>✕</button>
              </div>
              <textarea style={{...S.input,minHeight:140,fontFamily:"inherit",lineHeight:1.5}} value={c.texto} onChange={e=>setCaps(cs=>cs.map((x,j)=>j===i?{...x,texto:e.target.value}:x))} />
            </div>
          ))}
          <button style={{...S.btn,...S.btnS}} onClick={()=>setCaps(cs=>[...cs,{titulo:"",texto:""}])}>＋ Capítulo</button>
          <div style={{fontSize:11,color:"#374151",marginTop:8}}>Formato: línea en blanco = nuevo párrafo · "- " al inicio = viñeta · **texto** = negrita.</div>
        </>
      )}

      {msg && <div style={{marginTop:12,padding:"10px 14px",borderRadius:8,fontSize:13,fontWeight:600,backgroundColor:msg.type==="ok"?"#f1f7f2":"#fef2f2",color:msg.type==="ok"?"#166534":"#991b1b"}}>{msg.text}</div>}
      <div style={{display:"flex",gap:8,marginTop:14,alignItems:"center",flexWrap:"wrap"}}>
        <button style={{...S.btn,...S.btnP,padding:"12px 20px",opacity:saving?0.5:1}} disabled={saving} onClick={guardar}>{saving ? "Guardando…" : `💾 Guardar temporada ${year}`}</button>
        <span style={{fontSize:12,color:"#374151"}}>{incluidos.length} jugadores · {sinHcp.length ? `${sinHcp.length} sin HCP inicial` : "todos con HCP inicial"}</span>
      </div>
    </div>
  );
}

function ModoPruebaCard() {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState(null);
  return (
    <div style={{...S.card,borderLeft:`4px solid ${MODO_PRUEBA ? "#334155" : "#d1d5db"}`}}>
      <Banda>Modo prueba</Banda>
      {MODO_PRUEBA ? (
        <>
          <p style={{fontSize:13,color:"#374151",marginTop:0}}>Este teléfono está usando una <b>copia de prueba</b>. Lo que se cargue o borre aquí no afecta la app real.</p>
          <div style={{display:"flex",gap:8,flexWrap:"wrap"}}>
            <button style={{...S.btn,...S.btnP,backgroundColor:"#334155"}} onClick={salirModoPrueba}>Volver a los datos reales</button>
            <button style={{...S.btn,...S.btnS}} disabled={busy} onClick={async()=>{ if(!confirm("¿Rehacer la copia de prueba con los datos reales de hoy? Se pierde lo cargado en prueba.")) return; setBusy(true); setErr(null); try { await activarModoPrueba(); } catch(e) { setErr(e.message); setBusy(false); } }}>{busy ? "Copiando…" : "Rehacer copia"}</button>
          </div>
        </>
      ) : (
        <>
          <p style={{fontSize:13,color:"#374151",marginTop:0}}>Copia los datos reales (sin fotos) a una zona de prueba y deja este teléfono trabajando ahí. Sirve para probar la temporada 2027 o la carga de tarjetas sin tocar la app que ven todos.</p>
          <button style={{...S.btn,...S.btnS,borderColor:"#334155",color:"#334155",whiteSpace:"normal"}} disabled={busy} onClick={async()=>{ setBusy(true); setErr(null); try { await activarModoPrueba(); } catch(e) { setErr(e.message); setBusy(false); } }}>{busy ? "Copiando…" : "Activar modo prueba en este teléfono"}</button>
        </>
      )}
      {err && <div style={{fontSize:12,color:"#991b1b",marginTop:8}}>No se pudo: {err === "TIMEOUT" ? "sin respuesta del servidor" : err}</div>}
    </div>
  );
}

function RespaldoCard() {
  const [indice, setIndice] = useState(null);
  const [clave, setClave] = useState("");
  const [ocupado, setOcupado] = useState(null); // "copia" | "bajar" | "restaurar"
  const [msg, setMsg] = useState(null);
  const archivo = useRef(null);
  const cargar = useCallback(() => fbGetStrict(`${RESPALDOS}/indice`).then(v => setIndice(v || {})).catch(() => setIndice({})), []);
  useEffect(() => { cargar(); window.addEventListener("grosspi:respaldo", cargar); return () => window.removeEventListener("grosspi:respaldo", cargar); }, [cargar]);
  const cuando = (iso) => { const h = new Date(iso); return `${h.toLocaleDateString("es-CL", { day: "numeric", month: "short" }).replace(/\./g, "")}, ${String(h.getHours()).padStart(2, "0")}:${String(h.getMinutes()).padStart(2, "0")}`; };
  const claves = Object.keys(indice || {}).sort().reverse();
  const ultimo = claves[0] && indice[claves[0]];
  const cuenta = (r) => `${r.jugadores} jugadores, ${r.rondas} rondas y ${r.tarjetas} tarjetas`;
  const error = (e) => setMsg({ ok: false, t: e.message === "VACIO" ? "Ese respaldo no trae jugadores o rondas: no se usó." : e.message === "TIMEOUT" ? "Sin señal: no se pudo confirmar. Revisa la conexión y prueba de nuevo." : "No se pudo completar. Prueba de nuevo." });
  const correr = async (que, f) => { setOcupado(que); setMsg(null); try { await f(); } catch (e) { error(e); } finally { setOcupado(null); } };
  const copiar = () => correr("copia", async () => { await hacerRespaldo("a mano"); await cargar(); setMsg({ ok: true, t: "Respaldo guardado." }); });
  const bajar = () => correr("bajar", async () => {
    const datos = await leerParaRespaldo();
    const nombre = `Respaldo Copa Grosspi ${hoyISO()}.json`;
    const file = new File([JSON.stringify({ app: "grosspi", version: 1, at: new Date().toISOString(), datos })], nombre, { type: "application/json" });
    const movil = window.matchMedia && window.matchMedia("(pointer: coarse)").matches;
    if (movil && navigator.canShare && navigator.canShare({ files: [file] })) {
      try { await navigator.share({ files: [file], title: nombre }); return; } catch (e) { if (e && e.name === "AbortError") return; }
    }
    const a = document.createElement("a");
    a.href = URL.createObjectURL(file); a.download = nombre; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    setMsg({ ok: true, t: "Archivo descargado." });
  });
  const confirmar = (datos, desde) => {
    const r = resumenRespaldo(datos);
    if (!r.jugadores || !r.rondas) throw new Error("VACIO");
    const ok = prompt(`La app vuelve al respaldo del ${desde}: ${cuenta(r)}.\n\nLo que se haya cargado después desaparece. Antes se guarda una copia de cómo está ahora.\n\nPara confirmar, escribe RESTAURAR`);
    return (ok || "").trim().toUpperCase() === "RESTAURAR";
  };
  const aplicar = async (datos, desde) => {
    if (!confirmar(datos, desde)) return;
    const r = await restaurarRespaldo(datos);
    await cargar(); setClave("");
    setMsg({ ok: true, t: `Listo: la app quedó con ${cuenta(r)}.` });
  };
  const restaurar = () => correr("restaurar", async () => {
    const datos = await fbGetStrict(`${RESPALDOS}/datos/${clave}`, 30000);
    await aplicar(datos || {}, cuando(indice[clave].at));
  });
  const desdeArchivo = (f) => correr("restaurar", async () => {
    let j = null;
    try { j = JSON.parse(await f.text()); } catch {}
    if (!j || j.app !== "grosspi" || !j.datos) { setMsg({ ok: false, t: "Ese archivo no es un respaldo de la Copa Grosspi." }); return; }
    await aplicar(j.datos, cuando(j.at));
  });
  return (
    <div style={S.card}>
      <Banda>Respaldo de los datos</Banda>
      <p style={{ fontSize: 15.5, color: "#374151", margin: "0 0 10px" }}>
        Se guarda una copia sola cada día que entra un administrador, y quedan las últimas {RESPALDOS_MAX}. Incluye jugadores, rondas, HCP, temporadas, Copa del Picado y cuotas. No incluye las fotos.
      </p>
      <div style={{ fontSize: 16, color: "#1f2937", marginBottom: 12 }}>{indice === null ? "Buscando respaldos…" : ultimo ? <>Último: <b>{cuando(ultimo.at)}</b> · {ultimo.tarjetas} tarjetas</> : "Todavía no hay respaldos."}</div>
      {msg && <div role="status" style={{ padding: "10px 12px", borderRadius: 8, marginBottom: 12, fontSize: 15.5, fontWeight: 600, backgroundColor: msg.ok ? "#f1f7f2" : "#fef2f2", color: msg.ok ? "#065f46" : "#991b1b", border: `1px solid ${msg.ok ? "#a9cdb5" : "#e0b4ae"}` }}>{msg.t}</div>}
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
        <button style={{ ...S.btn, ...S.btnP, flex: "1 1 150px" }} disabled={!!ocupado} onClick={copiar}>{ocupado === "copia" ? "Guardando…" : "Respaldar ahora"}</button>
        <button style={{ ...S.btn, ...S.btnS, flex: "1 1 150px" }} disabled={!!ocupado} onClick={bajar}>{ocupado === "bajar" ? "Preparando…" : "Descargar archivo"}</button>
      </div>
      <div style={{ borderTop: "1px solid #c9cfd5", marginTop: 16, paddingTop: 12 }}>
        <div style={{ fontSize: 16, fontWeight: 700, marginBottom: 6 }}>Volver a un respaldo</div>
        {claves.length > 0 && <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 4 }}>
          <select aria-label="Respaldo" value={clave} onChange={e => setClave(e.target.value)} style={{ ...S.input, flex: "2 1 220px", width: "auto", minWidth: 0 }}>
            <option value="">Elige una copia</option>
            {claves.map(k => <option key={k} value={k}>{cuando(indice[k].at)} · {indice[k].tarjetas} tarjetas{indice[k].motivo === "diario" ? "" : ` (${indice[k].motivo})`}</option>)}
          </select>
          <button style={{ ...S.btn, ...S.btnS, flex: "1 1 120px" }} disabled={!clave || !!ocupado} onClick={restaurar}>{ocupado === "restaurar" ? "Restaurando…" : "Restaurar"}</button>
        </div>}
        <button style={{ ...S.link, minHeight: 44 }} disabled={!!ocupado} onClick={() => archivo.current && archivo.current.click()}>Usar un archivo descargado</button>
        <input ref={archivo} type="file" accept=".json,application/json" style={{ display: "none" }} onChange={e => { const f = e.target.files[0]; e.target.value = ""; if (f) desdeArchivo(f); }} />
      </div>
    </div>
  );
}
function Settings({players, savePlayers, rounds, saveRounds, hcp2026, saveHcp2026, photoIndex, adminPin, saveAdminPin, temporadas, saveTemporada, hcpPorAnio}) {
  // Antes de un borrado total se guarda una copia; si no se puede, se pregunta
  const conCopia = async () => {
    try { await hacerRespaldo("antes de borrar"); return true; }
    catch { return confirm("No se pudo guardar un respaldo antes. ¿Seguir igual?"); }
  };
  const resetToDefault = async () => {
    // Reemplaza jugadores y TODAS las rondas: se pide escribir la palabra para que no pase por un toque accidental
    const ok = prompt("Esto reemplaza TODOS los jugadores y TODAS las rondas (2025, 2026 y siguientes) por los datos del Excel 2025. Antes se guarda un respaldo.\n\nPara confirmar, escribe RESTAURAR");
    if ((ok || "").trim().toUpperCase() !== "RESTAURAR") return;
    if (!(await conCopia())) return;
    await loadHistoric2025(); // el histórico vive fuera del bundle
    savePlayers(INIT_PLAYERS);
    saveRounds(ROUNDS_2025);
  };
  const resetHcp = () => {
    if (confirm("¿Restaurar HCP iniciales 2026 del reglamento?")) {
      saveHcp2026(HCP_2026_DEFAULT);
    }
  };
  const clearAll = async () => {
    const ok = prompt("Esto borra TODOS los jugadores y TODAS las rondas de todos los años. Antes se guarda un respaldo.\n\nPara confirmar, escribe BORRAR");
    if ((ok || "").trim().toUpperCase() !== "BORRAR") return;
    if (!(await conCopia())) return;
    savePlayers([]); saveRounds([]);
  };

  // ===== Cambio de contraseña admin =====
  const [pinForm, setPinForm] = useState({current:"", nuevo:"", confirm:""});
  const [pinMsg, setPinMsg] = useState(null); // {type:"ok"|"err", text}
  const [showPins, setShowPins] = useState(false);

  const changePin = async () => {
    const {current, nuevo, confirm: conf} = pinForm;
    if (!current || !nuevo || !conf) {
      setPinMsg({type:"err", text:"Completa todos los campos"}); return;
    }
    if (current !== adminPin) {
      setPinMsg({type:"err", text:"Contraseña actual incorrecta"}); return;
    }
    if (nuevo.length < 4) {
      setPinMsg({type:"err", text:"La nueva contraseña debe tener al menos 4 caracteres"}); return;
    }
    if (nuevo !== conf) {
      setPinMsg({type:"err", text:"Las contraseñas nuevas no coinciden"}); return;
    }
    if (nuevo === current) {
      setPinMsg({type:"err", text:"La nueva contraseña es igual a la actual"}); return;
    }
    await saveAdminPin(nuevo);
    setPinForm({current:"", nuevo:"", confirm:""});
    setPinMsg({type:"ok", text:"✅ Contraseña actualizada correctamente"});
    setTimeout(() => setPinMsg(null), 4000);
  };

  // ===== Gestión de Jugadores =====
  const [newPlayer, setNewPlayer] = useState({name:"", inicial:"", fed:""});
  const [editingId, setEditingId] = useState(null);
  const [editForm, setEditForm] = useState({name:"", inicial:"", fed:""});

  const nextPlayerId = () => {
    const nums = players.map(p => parseInt((p.id||"").replace(/\D/g,""), 10)).filter(n => !isNaN(n));
    const next = nums.length ? Math.max(...nums) + 1 : 1;
    return "p" + String(next).padStart(2, "0");
  };

  const addPlayer = async () => {
    const name = (newPlayer.name || "").trim();
    const inicial = parseInt(newPlayer.inicial, 10);
    const fed = newPlayer.fed === "" ? inicial : parseInt(newPlayer.fed, 10);
    if (!name) { alert("Ingresa el nombre del jugador"); return; }
    if (isNaN(inicial) || inicial < 0 || inicial > 54) { alert("HCP inicial inválido (0-54)"); return; }
    if (players.some(p => p.name.trim().toLowerCase() === name.toLowerCase())) {
      if (!confirm(`Ya existe un jugador con nombre similar. ¿Agregar de todas formas?`)) return;
    }
    const id = nextPlayerId();
    const newP = {id, name, handicap: inicial};
    const updatedPlayers = [...players, newP];
    const updatedHcp = {...hcp2026, [id]: {gp2025: inicial, fed: isNaN(fed) ? inicial : fed, inicial}};
    await savePlayers(updatedPlayers);
    await saveHcp2026(updatedHcp);
    setNewPlayer({name:"", inicial:"", fed:""});
    alert(`✅ Jugador "${name}" agregado (${id})`);
  };

  const startEdit = (p) => {
    const h = hcp2026[p.id] || {gp2025:20, fed:20, inicial:20};
    setEditingId(p.id);
    setEditForm({name: p.name, inicial: String(h.inicial), fed: String(h.fed)});
  };

  const saveEdit = async () => {
    const name = (editForm.name || "").trim();
    const inicial = parseInt(editForm.inicial, 10);
    const fed = parseInt(editForm.fed, 10);
    if (!name) { alert("Nombre no puede estar vacío"); return; }
    if (isNaN(inicial) || inicial < 0 || inicial > 54) { alert("HCP inicial inválido (0-54)"); return; }
    const updatedPlayers = players.map(p => p.id === editingId ? {...p, name, handicap: inicial} : p);
    const currentH = hcp2026[editingId] || {gp2025: inicial, fed: isNaN(fed) ? inicial : fed, inicial};
    const updatedHcp = {...hcp2026, [editingId]: {...currentH, fed: isNaN(fed) ? currentH.fed : fed, inicial}};
    await savePlayers(updatedPlayers);
    await saveHcp2026(updatedHcp);
    setEditingId(null);
  };

  const cancelEdit = () => { setEditingId(null); setEditForm({name:"", inicial:"", fed:""}); };

  const deletePlayer = async (p) => {
    // Chequear si tiene rondas cargadas
    const playedRounds = rounds.filter(r => r.scores && r.scores[p.id]);
    let msg = `¿Eliminar a "${p.name}" (${p.id})?`;
    if (playedRounds.length > 0) {
      msg = `⚠️ "${p.name}" tiene ${playedRounds.length} ronda(s) cargada(s). Al eliminarlo, sus scores se PERDERÁN.\n\n¿Continuar?`;
    }
    if (!confirm(msg)) return;
    const updatedPlayers = players.filter(x => x.id !== p.id);
    const updatedHcp = {...hcp2026};
    delete updatedHcp[p.id];
    // Limpiar scores de rondas
    const updatedRounds = rounds.map(r => {
      if (!r.scores || !r.scores[p.id]) return r;
      const {[p.id]: _, ...restScores} = r.scores;
      return {...r, scores: restScores};
    });
    await savePlayers(updatedPlayers);
    await saveHcp2026(updatedHcp);
    await saveRounds(updatedRounds);
    alert(`Jugador "${p.name}" eliminado`);
  };

  return (
    <div style={S.view}>
      <div style={S.hdr}><h1 style={S.title}>Configuración</h1></div>
      <TemporadasAdmin players={players} rounds={rounds} temporadas={temporadas || {}} saveTemporada={saveTemporada} saveRounds={saveRounds} hcpPorAnio={hcpPorAnio || {2026: hcp2026}} />
      {MODO_PRUEBA && <ModoPruebaCard />}
      <div style={S.card}>
        <Banda>Cancha</Banda>
        <p style={{color:"#374151",fontSize:13}}>Las Lomas de La Dehesa · Par {PAR_TOTAL}</p>
        <div style={S.tblWrap}><table style={S.tbl}><thead><tr>
          <th style={S.thS}>Hoyo</th>{COURSE.pars.map((_,i)=><th key={i} style={S.thS}>{i+1}</th>)}
        </tr></thead><tbody>
          <tr><td style={{...S.tdS,fontWeight:600}}>Par</td>{COURSE.pars.map((p,i)=><td key={i} style={S.tdS}>{p}</td>)}</tr>
          <tr><td style={{...S.tdS,fontWeight:600}}>HCP</td>{COURSE.handicapIndex.map((h,i)=><td key={i} style={S.tdS}>{h}</td>)}</tr>
        </tbody></table></div>
      </div>

      {/* Gestión de Jugadores */}
      <div style={S.card}>
        <Banda>Jugadores ({players.length})</Banda>
        <p style={{fontSize:12,color:"#374151",marginBottom:12}}>Agrega nuevos jugadores o edita los existentes. Los cambios se sincronizan con Firebase.</p>

        {/* Formulario para agregar */}
        <div style={{backgroundColor:"#f1f3f5",padding:12,borderRadius:8,marginBottom:14,border:"1px solid #c4cbd2"}}>
          <div style={{fontSize:12,fontWeight:600,color:"#1a472a",marginBottom:8}}>➕ Agregar jugador nuevo</div>
          <div className="form-jugador" style={{display:"grid",gridTemplateColumns:"2fr 1fr 1fr auto",gap:8,alignItems:"end"}}>
            <div>
              <label style={{fontSize:11,color:"#374151"}}>Nombre completo</label>
              <input style={S.input} type="text" placeholder="Ej: Juan Pérez" value={newPlayer.name}
                onChange={e => setNewPlayer({...newPlayer, name: e.target.value})} />
            </div>
            <div>
              <label style={{fontSize:11,color:"#374151"}}>HCP Inicial</label>
              <input style={S.input} type="number" min={0} max={54} placeholder="18" value={newPlayer.inicial}
                onChange={e => setNewPlayer({...newPlayer, inicial: e.target.value})} />
            </div>
            <div>
              <label style={{fontSize:11,color:"#374151"}}>HCP Fed</label>
              <input style={S.input} type="number" min={0} max={54} placeholder="Opcional" value={newPlayer.fed}
                onChange={e => setNewPlayer({...newPlayer, fed: e.target.value})} />
            </div>
            <button style={{...S.btn,...S.btnP,padding:"9px 14px",fontSize:12}} onClick={addPlayer}>Agregar</button>
          </div>
        </div>

        {/* Celular: lista con botones grandes; la edición se abre en la misma fila */}
        <div className="solo-movil">
          {players.map((p, i) => {
            const h = hcp2026[p.id] || HCP_2026_DEFAULT[p.id] || {gp2025:20,fed:20,inicial:20};
            const marco = {padding:"10px 0",borderTop:i?"1px solid #d5dae0":"none"};
            const rotulo = {display:"block",fontSize:14.5,fontWeight:600,color:"#374151",marginBottom:4};
            if (editingId !== p.id) return (
              <div key={p.id} style={{...marco,display:"flex",alignItems:"center",gap:8}}>
                <div style={{flex:1,minWidth:0}}>
                  <div style={{fontSize:16.5,fontWeight:700,color:"#16202b",lineHeight:1.25}}>{p.name}</div>
                  <div style={{fontSize:14.5,color:"#374151"}}>Inicial <b style={{color:"#1f2933"}}>{h.inicial}</b> · Fed {h.fed}</div>
                </div>
                <button style={{...S.btn,...S.btnS,padding:"8px 14px",minHeight:44}} onClick={()=>startEdit(p)}>Editar</button>
                <button aria-label={`Eliminar a ${p.name}`} style={{...S.btn,minWidth:44,minHeight:44,padding:0,borderRadius:10,border:"1px solid #d4a09a",backgroundColor:"#fff",fontSize:16}} onClick={()=>deletePlayer(p)}>🗑️</button>
              </div>
            );
            return (
              <div key={p.id} style={{...marco,padding:"12px 0"}}>
                <div style={{backgroundColor:"#f1f3f5",border:"1px solid #c4cbd2",borderRadius:10,padding:12}}>
                  <label style={rotulo}>Nombre completo<input style={{...S.input,marginTop:4,fontWeight:400}} type="text" value={editForm.name} onChange={e => setEditForm({...editForm, name: e.target.value})} /></label>
                  <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10,margin:"8px 0 12px"}}>
                    <label style={rotulo}>HCP Inicial<input style={{...S.input,marginTop:4,fontWeight:400}} type="number" inputMode="numeric" min={0} max={54} value={editForm.inicial} onChange={e => setEditForm({...editForm, inicial: e.target.value})} /></label>
                    <label style={rotulo}>HCP Fed<input style={{...S.input,marginTop:4,fontWeight:400}} type="number" inputMode="numeric" min={0} max={54} value={editForm.fed} onChange={e => setEditForm({...editForm, fed: e.target.value})} /></label>
                  </div>
                  <div style={{display:"flex",gap:8}}>
                    <button style={{...S.btn,...S.btnS,flex:1}} onClick={cancelEdit}>Cancelar</button>
                    <button style={{...S.btn,...S.btnP,flex:1.4}} onClick={saveEdit}>Guardar</button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Computador: tabla de edición */}
        <div style={S.tblWrap} className="solo-escritorio"><table style={S.tbl}><thead><tr>
          <th style={{...S.th,textAlign:"left",width:60}}>ID</th>
          <th style={{...S.th,textAlign:"left"}}>Nombre</th>
          <th style={S.th}>Inicial</th>
          <th style={S.th}>Fed</th>
          <th style={{...S.th,width:150}}>Acciones</th>
        </tr></thead><tbody>
          {players.map(p => {
            const h = hcp2026[p.id] || HCP_2026_DEFAULT[p.id] || {gp2025:20,fed:20,inicial:20};
            const isEditing = editingId === p.id;
            return (
              <tr key={p.id} style={S.tr}>
                <td style={{...S.td,textAlign:"left",fontSize:11,color:"#374151",fontFamily:"monospace"}}>{p.id}</td>
                <td style={{...S.td,textAlign:"left",fontSize:12}}>
                  {isEditing
                    ? <input style={{...S.input,padding:"4px 6px",fontSize:12}} type="text" value={editForm.name}
                        onChange={e => setEditForm({...editForm, name: e.target.value})} />
                    : <span style={{fontWeight:500}}>{p.name}</span>}
                </td>
                <td style={S.td}>
                  {isEditing
                    ? <input style={{...S.input,width:55,textAlign:"center",padding:"4px",fontSize:12}} type="number" min={0} max={54} value={editForm.inicial}
                        onChange={e => setEditForm({...editForm, inicial: e.target.value})} />
                    : <span style={{fontWeight:700,color:"#1f2933"}}>{h.inicial}</span>}
                </td>
                <td style={S.td}>
                  {isEditing
                    ? <input style={{...S.input,width:55,textAlign:"center",padding:"4px",fontSize:12}} type="number" min={0} max={54} value={editForm.fed}
                        onChange={e => setEditForm({...editForm, fed: e.target.value})} />
                    : <span style={{color:"#374151"}}>{h.fed}</span>}
                </td>
                <td style={S.td}>
                  <div style={{display:"flex",gap:4,justifyContent:"center"}}>
                    {isEditing ? <>
                      <button style={{...S.btn,padding:"4px 8px",fontSize:11,borderRadius:5,border:"none",backgroundColor:"#1a472a",color:"#fff",fontWeight:600}} onClick={saveEdit}>✓ Guardar</button>
                      <button style={{...S.btn,padding:"4px 8px",fontSize:11,borderRadius:5,border:"1px solid #d1d5db",backgroundColor:"#fff"}} onClick={cancelEdit}>Cancelar</button>
                    </> : <>
                      <button style={{...S.btn,padding:"4px 8px",fontSize:11,borderRadius:5,border:"1px solid #d1d5db",backgroundColor:"#fff"}} onClick={()=>startEdit(p)}>✏️ Editar</button>
                      <button style={{...S.btn,padding:"4px 8px",fontSize:11,borderRadius:5,border:"1px solid #e0b4ae",backgroundColor:"#fef2f2",color:"#991b1b"}} onClick={()=>deletePlayer(p)}>🗑️</button>
                    </>}
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody></table></div>
      </div>

      {/* HCP Inicial 2026 - Editable */}
      <div style={S.card}>
        <Banda accion={<button style={{...S.btn,...S.btnS,fontSize:11,padding:"4px 10px"}} onClick={resetHcp}>🔄 Restaurar</button>}>HCP Inicial 2026</Banda>
        <p style={{fontSize:12,color:"#374151",marginBottom:12}}>Art. 15: Menor entre GP 2025 y Federación. Edita si necesitas ajustar.</p>
        <div style={S.tblWrap}><table style={S.tbl}><thead><tr>
          <th style={{...S.th,textAlign:"left"}}>Jugador</th>
          <th style={S.th}>GP 2025</th>
          <th style={S.th}>Fed</th>
          <th style={{...S.th,color:"#1a472a"}}>Inicial 2026</th>
        </tr></thead><tbody>
          {players.map(p => {
            const h = hcp2026[p.id] || HCP_2026_DEFAULT[p.id] || {gp2025:20,fed:20,inicial:20};
            return (
              <tr key={p.id} style={S.tr}>
                <td style={{...S.td,textAlign:"left",fontWeight:500,fontSize:12}}>{p.name}</td>
                <td style={{...S.td,fontSize:12,color:"#374151"}}>{h.gp2025}</td>
                <td style={{...S.td,fontSize:12,color:"#374151"}}>{h.fed}</td>
                <td style={S.td}>
                  <input style={{...S.input,width:55,textAlign:"center",fontWeight:700,color:"#1a472a",padding:"4px"}} type="number" min={0} max={36}
                    value={h.inicial}
                    onChange={e => {
                      const val = parseInt(e.target.value) || 0;
                      saveHcp2026({...hcp2026, [p.id]: {...h, inicial: val}});
                    }}
                  />
                </td>
              </tr>
            );
          })}
        </tbody></table></div>
      </div>

      {/* Cambio de Contraseña Admin */}
      <div style={S.card}>
        <Banda accion={<button
            style={{...S.btn,...S.btnS,fontSize:11,padding:"4px 10px"}}
            onClick={()=>setShowPins(v => !v)}
          >{showPins ? "🙈 Ocultar" : "👁️ Mostrar"}</button>}>Cambiar Contraseña Admin</Banda>
        <p style={{fontSize:12,color:"#374151",marginBottom:12}}>La nueva contraseña se guardará en Firebase y aplicará a todos los dispositivos.</p>
        <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(150px,1fr))",gap:8,alignItems:"end"}}>
          <div>
            <label style={{fontSize:11,color:"#374151"}}>Contraseña actual</label>
            <input style={S.input} type={showPins ? "text" : "password"} value={pinForm.current}
              onChange={e => { setPinForm({...pinForm, current: e.target.value}); setPinMsg(null); }} />
          </div>
          <div>
            <label style={{fontSize:11,color:"#374151"}}>Nueva contraseña</label>
            <input style={S.input} type={showPins ? "text" : "password"} value={pinForm.nuevo}
              onChange={e => { setPinForm({...pinForm, nuevo: e.target.value}); setPinMsg(null); }} />
          </div>
          <div>
            <label style={{fontSize:11,color:"#374151"}}>Confirmar nueva</label>
            <input style={S.input} type={showPins ? "text" : "password"} value={pinForm.confirm}
              onChange={e => { setPinForm({...pinForm, confirm: e.target.value}); setPinMsg(null); }} />
          </div>
          <button style={{...S.btn,...S.btnP,padding:"9px 14px",fontSize:12}} onClick={changePin}>Guardar</button>
        </div>
        {pinMsg && (
          <div style={{marginTop:10,padding:"8px 12px",borderRadius:7,fontSize:12,fontWeight:600,
            backgroundColor: pinMsg.type==="ok" ? "#f1f7f2" : "#fef2f2",
            color: pinMsg.type==="ok" ? "#065f46" : "#991b1b",
            border: `1px solid ${pinMsg.type==="ok" ? "#a9cdb5" : "#e0b4ae"}`}}>
            {pinMsg.text}
          </div>
        )}
      </div>

      <RespaldoCard />

      <PhotoCleanup rounds={rounds} photoIndex={photoIndex} />

      <div style={S.card}>
        <Banda>⚠️ Zona de riesgo</Banda>
        <p style={{fontSize:13,color:"#7f1d1d",marginTop:0}}>Estas acciones reemplazan o borran todos los datos de la app. Piden escribir una palabra para confirmar y antes guardan un respaldo.</p>
        <div style={{display:"flex",gap:8,flexWrap:"wrap"}}>
          <button style={{...S.btn,...S.btnS}} onClick={resetToDefault}>🔄 Restaurar datos Excel 2025</button>
          <button style={{...S.btn,padding:"10px 20px",borderRadius:8,border:"1px solid #e0b4ae",backgroundColor:"#fef2f2",color:"#991b1b",fontWeight:600,fontSize:13,cursor:"pointer"}} onClick={clearAll}>🗑️ Borrar Todo</button>
        </div>
      </div>
    </div>
  );
}


// ======== REGLAMENTO ========
// Texto simple: párrafos separados por línea en blanco, "- " para viñetas y **negrita**
function TextoReglamento({ texto }) {
  const negrita = (t) => String(t).split(/(\*\*[^*]+\*\*)/g).map((x, i) =>
    x.startsWith("**") && x.endsWith("**") ? <b key={i}>{x.slice(2, -2)}</b> : <React.Fragment key={i}>{x}</React.Fragment>);
  return (
    <div style={S.regText}>
      {String(texto || "").split(/\n\s*\n/).map((bloque, i) => {
        const lineas = bloque.split("\n").filter(l => l.trim());
        if (lineas.length && lineas.every(l => /^\s*-\s+/.test(l))) {
          return <ul key={i} style={{margin:"0 0 10px",paddingLeft:20}}>{lineas.map((l, j) => <li key={j}>{negrita(l.replace(/^\s*-\s+/, ""))}</li>)}</ul>;
        }
        return <p key={i}>{lineas.map((l, j) => <React.Fragment key={j}>{j > 0 && <br/>}{negrita(l)}</React.Fragment>)}</p>;
      })}
    </div>
  );
}

function Reglamento({ hcp2026, saveHcp2026, isAdmin, year, temporada }) {
  const caps = Array.isArray(temporada?.reglamento) ? temporada.reglamento.filter(c => c && (c.titulo || c.texto)) : [];
  const [sec, setSec] = useState(0);
  if (year >= 2027 && caps.length) {
    const hcpT = temporada?.hcp || {};
    const filas = Object.entries(hcpT).map(([pid, h]) => ({ pid, ...h, name: INIT_PLAYERS.find(x => x.id === pid)?.name })).filter(f => f.name || f.pid);
    const secciones = [...caps.map((c, i) => ({ id: i, label: c.titulo || `Capítulo ${i + 1}` })), { id: "hcp", label: `HCP ${year}` }];
    return (
      <div style={S.view}>
        <div style={S.hdr}><h1 style={S.title}>{esVerano(year) ? "Bases del Abierto de Verano" : `Reglamento Copa Grosspi ${year}`}</h1></div>
        <div style={{display:"flex",gap:6,flexWrap:"wrap",marginBottom:16}}>
          {secciones.map(x => (
            <button key={x.id} style={{...S.chip,...(sec===x.id?{backgroundColor:"#1a472a",color:"#fff",borderColor:"#1a472a"}:{})}} onClick={()=>setSec(x.id)}>{x.label}</button>
          ))}
        </div>
        {sec === "hcp" ? (
          <div style={S.card}>
            <Banda>Handicaps Iniciales {year}</Banda>
            <div style={S.tblWrap}><table style={S.tbl}><thead><tr>
              <th style={S.th}>#</th><th style={{...S.th,textAlign:"left"}}>Jugador</th>
              <th style={S.th}>GP {year - 1}</th><th style={S.th}>Fed</th><th style={{...S.th,color:"#1a472a"}}>Inicial {year}</th>
            </tr></thead><tbody>
              {filas.sort((a, b) => (a.inicial ?? 99) - (b.inicial ?? 99)).map((f, i) => (
                <tr key={f.pid} style={S.tr}>
                  <td style={S.td}>{i + 1}</td>
                  <td style={{...S.td,textAlign:"left",fontWeight:500}}>{f.name || f.pid}</td>
                  <td style={S.td}>{f.gp ?? "—"}</td><td style={S.td}>{f.fed ?? "—"}</td>
                  <td style={{...S.td,fontWeight:700,color:"#1f2933"}}>{f.inicial}</td>
                </tr>
              ))}
            </tbody></table></div>
          </div>
        ) : (
          <div style={S.card}>
            <Banda>{caps[sec]?.titulo}</Banda>
            <TextoReglamento texto={caps[sec]?.texto} />
          </div>
        )}
      </div>
    );
  }
  return (
    <>
      {year >= 2027 && (
        <div style={{...S.card,maxWidth:960,borderLeft:"4px solid #b7791f",backgroundColor:"#fffbeb",fontSize:13,color:"#92400e"}}>
          El reglamento {year} aún no está cargado. Se muestra el de 2026.
        </div>
      )}
      <Reglamento2026 hcp2026={hcp2026} saveHcp2026={saveHcp2026} isAdmin={isAdmin} />
    </>
  );
}

function Reglamento2026({hcp2026, saveHcp2026, isAdmin}) {
  const [section, setSection] = useState("general");
  const sections = [
    {id:"general",label:"General"},
    {id:"competencia",label:"Competencia"},
    {id:"handicap",label:"Handicap"},
    {id:"empates",label:"Empates"},
    {id:"cuotas",label:"Cuotas"},
    {id:"hcp2026",label:"HCP 2026"},
  ];
  return (
    <div style={S.view}>
      <div style={S.hdr}><h1 style={S.title}>Reglamento Copa Grosspi 2026</h1></div>
      <div style={{display:"flex",gap:6,flexWrap:"wrap",marginBottom:16}}>
        {sections.map(s => (
          <button key={s.id} style={{...S.chip,...(section===s.id?{backgroundColor:"#1a472a",color:"#fff",borderColor:"#1a472a"}:{})}} onClick={()=>setSection(s.id)}>{s.label}</button>
        ))}
      </div>

      {section==="general" && <div style={S.card}>
        <Banda>Capítulo I: Socios</Banda>
        <div style={S.regText}>
          <p><b>Art. 1:</b> La Copa Grosspi es un campeonato entre socios del Club de Golf Lomas de La Dehesa. Su propósito es <b>cultivar la amistad y la camaradería</b>. Cualquier discusión deberá resolverse antes de llegar al hoyo 19.</p>
          <p><b>Art. 2:</b> El socio deberá tener índice de la Federación Chilena de Golf vigente.</p>
          <p><b>Art. 3:</b> Campeonato del 3 de marzo al 7 de diciembre 2026. Premiación: jueves 12 de diciembre.</p>
          <p><b>Art. 4 - Comité Organizador:</b></p>
          <p>🏌️ Jaime Gutiérrez - Presidente<br/>💰 Ricardo Marín - Tesorero<br/>📊 Sergio Beckdorf - Estadísticas<br/>🎉 Agustín Larraín - Diversión</p>
          <p><b>Art. 5:</b> Nuevos socios requieren presentación por 4 integrantes, 3 juegos con diferentes jugadores, informe favorable, y HCP máximo 26 en Federación.</p>
          <p><b>Art. 7:</b> La falta de caballerosidad será sancionada con eliminación del registro.</p>
        </div>
      </div>}

      {section==="competencia" && <div style={S.card}>
        <Banda>Capítulo II: Competencia</Banda>
        <div style={S.regText}>
          <p><b>Art. 8:</b> Acumulación de puntajes. <b>12 fechas</b>: 10 mensuales + 2 adicionales (a elección, máx 1 adicional por mes). En noviembre se puede jugar la fecha de diciembre.</p>
          <p style={{backgroundColor:"#f1f3f5",padding:12,borderRadius:8,fontWeight:600}}>Se consideran las <b>7 mejores tarjetas</b> jugadas en el campeonato anual. Se eliminan hasta 5 de las peores.</p>
          <p>Tarjeta válida: mínimo <b>3 jugadores Grosspi</b> presentes. Avisar antes de la salida vía chat oficial.</p>
          <p><b>Art. 9:</b> 18 hoyos, <b>Stableford Neto</b>, competencia individual por fecha.</p>
          <p><b>Art. 10 - Excepciones:</b></p>
          <p>✅ Mulligan en hoyo 1 (no elegible)<br/>✅ Lie mejorado según estado de cancha (definido por Comité)<br/>❌ No hay "dada" — la pelota debe entrar al hoyo</p>
          <p><b>Art. 11:</b> Ranking anual = suma de puntos Stableford de las 7 mejores tarjetas (score neto).</p>
          <p><b>Art. 13:</b> Premios para 1°, 2° y 3° lugar.</p>
          <p><b>Copa del Picado:</b> Se juega el día de la premiación. Mejor neto gana (no puede ser top 3 del campeonato).</p>
        </div>
      </div>}

      {section==="handicap" && <div style={S.card}>
        <Banda>Capítulo IV: Reglamento del Handicap</Banda>
        <div style={S.regText}>
          <p><b>Art. 15:</b> HCP Grosspi = <b>36 - Puntos Gross</b> obtenidos en la fecha.</p>
          <p>Ejemplo: 14 pts gross → HCP = 36 - 14 = 22</p>
          <div style={{overflowX:"auto"}}><table style={{...S.tbl,fontSize:12,marginTop:12}}>
            <thead><tr><th style={{...S.th,textAlign:"left"}}>Fecha</th><th style={{...S.th,textAlign:"left"}}>Cálculo del HCP</th></tr></thead>
            <tbody>
              <tr style={S.tr}><td style={{...S.td,textAlign:"left",fontWeight:600}}>T1</td><td style={{...S.td,textAlign:"left"}}>HCP Inicial (menor entre GP 2025 y Federación)</td></tr>
              <tr style={S.tr}><td style={{...S.td,textAlign:"left",fontWeight:600}}>T2</td><td style={{...S.td,textAlign:"left"}}>Promedio(Inicial, T1), con tope de +2 si sube</td></tr>
              <tr style={S.tr}><td style={{...S.td,textAlign:"left",fontWeight:600}}>T3</td><td style={{...S.td,textAlign:"left"}}>Promedio(Inicial, T1, T2)</td></tr>
              <tr style={S.tr}><td style={{...S.td,textAlign:"left",fontWeight:600}}>T4</td><td style={{...S.td,textAlign:"left"}}>Promedio de las 3 mejores (incluido Inicial)</td></tr>
              <tr style={S.tr}><td style={{...S.td,textAlign:"left",fontWeight:600}}>T5</td><td style={{...S.td,textAlign:"left"}}>Promedio de las 3 mejores de las últimas 4 jugadas</td></tr>
              <tr style={S.tr}><td style={{...S.td,textAlign:"left",fontWeight:600}}>T6+</td><td style={{...S.td,textAlign:"left"}}>Promedio de las 3 mejores de las últimas 5 jugadas</td></tr>
            </tbody>
          </table></div>
          <p style={{marginTop:12}}>Jugadores nuevos (sin HCP Grosspi): parten con <b>Federación al 80%</b> en T1.</p>
        </div>
      </div>}

      {section==="empates" && <div style={S.card}>
        <Banda>Capítulo V: Empates</Banda>
        <div style={S.regText}>
          <p><b>Art. 16:</b> Los empates se dirimen por:</p>
          <p>1️⃣ Suma de las <b>mejores 3 tarjetas</b><br/>2️⃣ Si persiste, las <b>mejores 2 tarjetas</b><br/>3️⃣ Luego las <b>mejor tarjeta</b><br/>🪙 Si persiste aún, se define por moneda al aire.</p>
        </div>
      </div>}

      {section==="cuotas" && <div style={S.card}>
        <Banda>Capítulo III: Cuotas</Banda>
        <div style={S.regText}>
          <p><b>Art. 14:</b> Cuota anual 2026: <b>$100.000</b></p>
          <p>Destinos: compra de premios, comida anual, regalos/rifas.</p>
          <p>Todos pagan sin excepciones, independiente de si participan o asisten a la comida.</p>
          <p><b>Art. 18:</b> Fondo extraprogramático: máx $300.000 para actividades con al menos 10 integrantes.</p>
          <p style={{marginTop:12,backgroundColor:"#f9fafb",padding:12,borderRadius:8}}>
            <b>Rendición 2025:</b> Ingresos $3.439.648 · Gastos $2.890.392<br/>
            <b>Saldo Caja 2025: $549.256</b>
          </p>
        </div>
      </div>}

      {section==="hcp2026" && <div style={S.card}>
        <Banda>Handicaps Iniciales 2026</Banda>
        <p style={{fontSize:12,color:"#374151",marginBottom:12}}>Menor entre GP 2025 y Federación Marzo 2026</p>
        <div style={S.tblWrap}><table style={S.tbl}><thead><tr>
          <th style={S.th}>#</th><th style={{...S.th,textAlign:"left"}}>Jugador</th>
          <th style={S.th}>GP 2025</th><th style={S.th}>Fed 03/26</th>
          <th style={{...S.th,color:"#1a472a"}}>Inicial 2026</th>
        </tr></thead><tbody>
          {Object.entries(hcp2026).sort((a,b) => a[1].inicial - b[1].inicial).map(([pid, h], i) => {
            const p = INIT_PLAYERS.find(x => x.id === pid);
            return p ? (
              <tr key={pid} style={S.tr}>
                <td style={S.td}>{i+1}</td>
                <td style={{...S.td,textAlign:"left",fontWeight:500}}>{p.name}</td>
                <td style={S.td}>{h.gp2025}</td>
                <td style={S.td}>{h.fed}</td>
                <td style={{...S.td,fontWeight:700,color:"#1f2933"}}>{h.inicial}</td>
              </tr>
            ) : null;
          })}
        </tbody></table></div>
      </div>}
    </div>
  );
}

// ======== COPA DEL PICADO ========
// Torneo de un día que se juega al cierre de temporada (día de la premiación).
// Mismo Stableford que la Copa Grosspi, con el último HCP Grosspi disponible de cada jugador.
// Se guarda aparte (grosspi/picado/{año}) para no tocar el ranking ni el HCP del campeonato.
// Edición: { year, date, status: "abierta"|"finalizada", scores: { pid: { holes:[18], hcp, card, savedAt } } }
// holes = golpes por hoyo; 0 = levantó (0 pts). El HCP queda fijo al guardar la tarjeta.
// Reglamento: gana el mejor neto; los 3 primeros del campeonato no pueden ganar.

const PICADO_TOP_EXCLUIDOS = 3;
const PICADO_MAX_TARJETA = 4;
// Desempate en una sola ronda: últimos 9, 6, 3 y último hoyo (mismo criterio en neto y gross)
const PICADO_COUNTBACK = [9, 6, 3, 1];

function picadoTerminada(ed) {
  if (!ed) return false;
  if (ed.status === "finalizada") return true;
  if (!ed.date) return false;
  return Math.round((fechaLocal(hoyISO()) - fechaLocal(ed.date)) / 86400000) > 2;
}
function picadoYearRounds(allRounds, year) {
  return allRounds
    .filter(r => roundYear(r) === year)
    .sort((a, b) => new Date(a.date) - new Date(b.date));
}

// Último HCP Grosspi: el que resulta de todas las rondas del año jugadas antes del Picado
function picadoHcp(pid, year, date, yrRounds, players, hcpData) {
  if (year >= 2026) return calcDynamicHcp(pid, "__after__" + (date || "9999-12-31"), yrRounds, players, hcpData);
  return players.find(p => p.id === pid)?.handicap ?? 20;
}

function picadoResult(holes, hcp) {
  const h = Number(hcp) || 0;
  const out = { net: 0, gross: 0, strokes: 0, ida: 0, vuelta: 0, levanto: 0, vacios: 0, netByHole: [], grossByHole: [] };
  for (let i = 0; i < 18; i++) {
    const v = holes?.[i];
    if (v === null || v === undefined || v === "") out.vacios++;
    if (v === 0) out.levanto++;
    const s = Number(v) || 0;
    const n = stablefordNet(s, COURSE.pars[i], h, COURSE.handicapIndex[i]);
    const g = stablefordGross(s, COURSE.pars[i]);
    out.netByHole.push(n); out.grossByHole.push(g);
    out.net += n; out.gross += g; out.strokes += s;
    if (i < 9) out.ida += s; else out.vuelta += s;
  }
  return out;
}

function picadoCmp(a, b, modo) {
  const tot = modo === "gross" ? "gross" : "net";
  const byHole = modo === "gross" ? "grossByHole" : "netByHole";
  if (a[tot] !== b[tot]) return b[tot] - a[tot];
  for (const k of PICADO_COUNTBACK) {
    const sa = a[byHole].slice(18 - k).reduce((s, v) => s + v, 0);
    const sb = b[byHole].slice(18 - k).reduce((s, v) => s + v, 0);
    if (sa !== sb) return sb - sa;
  }
  return 0;
}

// Ordena y asigna posición. En neto, los excluidos (top 3 del campeonato) quedan sin posición.
function picadoTabla(rows, modo) {
  const sorted = [...rows].sort((a, b) => picadoCmp(a, b, modo));
  let n = 0, prev = null;
  return sorted.map(r => {
    const sinPos = modo === "net" && r.excluido;
    if (sinPos) return { ...r, pos: null, empate: false };
    n++;
    const pos = prev && picadoCmp(prev.r, r, modo) === 0 ? prev.pos : n;
    if (prev && prev.pos === pos) prev.out.empate = true;
    const out = { ...r, pos, empate: !!(prev && prev.pos === pos) };
    prev = { r, pos, out };
    return out;
  });
}

function nombreCorto(name = "") {
  const parts = name.trim().split(/\s+/);
  return { nombre: parts[0] || "", apellido: parts.slice(1).join(" ") };
}

function fmtFecha(d) {
  if (!d) return "—";
  const [y, m, dd] = d.split("-");
  const meses = ["ene","feb","mar","abr","may","jun","jul","ago","sep","oct","nov","dic"];
  return `${Number(dd)} ${meses[Number(m) - 1] || ""} ${y}`;
}

function CopaPicado({ players, allRounds, hcp2026, picado, isAdmin, initialYear, savePicado }) {
  const ediciones = useMemo(() =>
    Object.keys(picado || {}).map(Number).filter(y => y > 2000 && picado[y]).sort((a, b) => b - a)
  , [picado]);
  const [selYear, setSelYear] = useState(null);
  const year = selYear ?? (ediciones.includes(initialYear) ? initialYear : ediciones[0]) ?? null;
  const ed = year ? picado[year] : null;
  const [modo, setModo] = useState("board");     // board | carga | nueva
  const [cargaPids, setCargaPids] = useState(null);
  const [tabla, setTabla] = useState("net");      // net | gross
  const [abierto, setAbierto] = useState(null);
  const [msg, setMsg] = useState(null);

  const yr = useMemo(() => year ? picadoYearRounds(allRounds, year) : [], [allRounds, year]);
  const top3 = useMemo(() => {
    if (!year) return [];
    return computeRankingsFromRounds(players, yr, year, hcp2026)
      .filter(r => r.tarjetas > 0).slice(0, PICADO_TOP_EXCLUIDOS).map(r => r.id);
  }, [players, yr, year, hcp2026]);
  const hcpFor = useCallback((pid) => picadoHcp(pid, year, ed?.date, yr, players, hcp2026), [year, ed?.date, yr, players, hcp2026]);

  const rows = useMemo(() => Object.entries(ed?.scores || {})
    .filter(([, e]) => e && Array.isArray(e.holes))
    .map(([pid, e]) => ({
      pid, name: players.find(p => p.id === pid)?.name || pid,
      hcp: e.hcp, holes: e.holes, card: e.card, savedAt: e.savedAt,
      excluido: top3.includes(pid), ...picadoResult(e.holes, e.hcp),
    })), [ed, players, top3]);
  const tablaNet = useMemo(() => picadoTabla(rows, "net"), [rows]);
  const tablaGross = useMemo(() => picadoTabla(rows, "gross"), [rows]);
  const lider = tablaNet.find(r => r.pos === 1);
  const liderGross = tablaGross.find(r => r.pos === 1);
  const finalizada = ed?.status === "finalizada";

  const palmares = useMemo(() => ediciones.map(y => {
    const e = picado[y];
    const yrR = picadoYearRounds(allRounds, y);
    const ex = computeRankingsFromRounds(players, yrR, y, hcp2026).filter(r => r.tarjetas > 0).slice(0, PICADO_TOP_EXCLUIDOS).map(r => r.id);
    const rs = Object.entries(e?.scores || {}).filter(([, s]) => s && Array.isArray(s.holes))
      .map(([pid, s]) => ({ pid, name: players.find(p => p.id === pid)?.name || pid, excluido: ex.includes(pid), ...picadoResult(s.holes, s.hcp) }));
    const campeon = picadoTabla(rs, "net").find(r => r.pos === 1);
    return { y, date: e?.date, status: e?.status, n: rs.length, campeon };
  }), [ediciones, picado, allRounds, players, hcp2026]);

  const guardar = async (updates, okText) => {
    setMsg(null);
    try { await savePicado(updates); if (okText) setMsg({ type: "ok", text: okText }); }
    catch (e) { setMsg({ type: "err", text: e.message === "TIMEOUT" ? "Sin confirmación del servidor (¿sin señal?). Quedó en este teléfono; no cierres la app hasta que vuelva la conexión." : "No se pudo guardar: " + e.message }); throw e; }
  };

  const borrarEdicion = (y) => {
    const n = Object.keys(picado?.[y]?.scores || {}).length;
    if (!confirm(`¿Borrar la Copa del Picado ${y} completa${n ? ` con sus ${n} tarjetas` : ""}? No se puede deshacer.`)) return;
    if (n && !confirm(`Confirma de nuevo: se eliminan las ${n} tarjetas del Picado ${y}.`)) return;
    if (selYear === y) setSelYear(null);
    setAbierto(null);
    guardar({ [`${y}`]: null }, `Copa del Picado ${y} eliminada`).catch(() => {});
  };
  const vaciarTarjetas = () => {
    if (!confirm(`¿Borrar las ${rows.length} tarjetas del Picado ${year}? La edición queda creada y vacía. No se puede deshacer.`)) return;
    setAbierto(null);
    guardar({ [`${year}/scores`]: null }, `Tarjetas del Picado ${year} borradas`).catch(() => {});
  };
  const borrarTarjeta = (r) => {
    if (!confirm(`¿Eliminar la tarjeta de ${r.name} del Picado ${year}?`)) return;
    if (abierto === r.pid) setAbierto(null);
    guardar({ [`${year}/scores/${r.pid}`]: null }, `Tarjeta de ${r.name} eliminada`).catch(() => {});
  };

  if (modo === "nueva" && isAdmin) {
    return <PicadoNuevaEdicion ediciones={ediciones} onCancel={() => setModo("board")}
      onCreate={async (y, d) => {
        await guardar({ [`${y}/year`]: y, [`${y}/date`]: d, [`${y}/status`]: "abierta" }).catch(() => {});
        setSelYear(y); setModo("board");
      }} />;
  }

  if (modo === "carga" && isAdmin && ed) {
    return <PicadoCarga year={year} ed={ed} players={players} hcpFor={hcpFor} top3={top3}
      initialPids={cargaPids} savePicado={savePicado}
      onExit={() => { setModo("board"); setCargaPids(null); }} />;
  }

  const chipOn = { backgroundColor: "#1a472a", color: "#fff", borderColor: "#1a472a" };
  const lista = tabla === "net" ? tablaNet : tablaGross;

  return (
    <div style={S.view}>
      <div style={S.hdr}>
        <h1 style={S.title}>Copa del Picado</h1>
        <div style={S.sub}>Un día, una tarjeta. Stableford con el último HCP Grosspi. Gana el mejor neto; los {PICADO_TOP_EXCLUIDOS} primeros del campeonato no pueden ganarla.</div>
      </div>

      <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginBottom: 14, alignItems: "center" }}>
        {ediciones.map(y => (
          <span key={y} style={{ display: "inline-flex", alignItems: "center" }}>
            <button style={{ ...S.chip, ...(year === y ? chipOn : {}), ...(isAdmin ? { borderTopRightRadius: 0, borderBottomRightRadius: 0 } : {}) }}
              onClick={() => { setSelYear(y); setAbierto(null); setMsg(null); }}>{y}</button>
            {isAdmin && (
              <button title={`Borrar la edición ${y}`} aria-label={`Borrar la edición ${y}`}
                style={{ ...S.chip, borderLeft: "none", borderTopLeftRadius: 0, borderBottomLeftRadius: 0, padding: "6px 9px", color: "#9b2c2c", fontWeight: 700, ...(year === y ? { backgroundColor: "#1a472a", borderColor: "#1a472a", color: "#e0b4ae" } : {}) }}
                onClick={() => borrarEdicion(y)}>✕</button>
            )}
          </span>
        ))}
        {isAdmin && <button style={{ ...S.chip, borderStyle: "dashed", color: "#1a472a", fontWeight: 600 }} onClick={() => setModo("nueva")}>＋ Nueva edición</button>}
      </div>

      {msg && <div style={{ padding: "10px 14px", borderRadius: 8, marginBottom: 12, fontSize: 13, fontWeight: 600,
        backgroundColor: msg.type === "ok" ? "#f1f7f2" : "#fef2f2", color: msg.type === "ok" ? "#166534" : "#991b1b",
        border: `1px solid ${msg.type === "ok" ? "#a9cdb5" : "#e0b4ae"}` }}>{msg.text}</div>}

      {!ed && (
        <div style={S.card}>
          <div style={{ ...S.empty, padding: "36px 12px" }}>
            {isAdmin ? <>Aún no hay ediciones. <button style={{ ...S.link, fontSize: 14 }} onClick={() => setModo("nueva")}>Crear la primera →</button></>
              : "La Copa del Picado aún no tiene ediciones."}
          </div>
        </div>
      )}

      {ed && <>
        {/* La fecha va como línea bajo el título: así los tres indicadores quedan en una fila en el celular */}
        <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap", marginBottom: 12, fontSize: 16, color: "#1f2937" }}>
          <span>📅 <b>{fmtFecha(ed.date)}</b></span>
          <span style={{ fontSize: 13, fontWeight: 700, borderRadius: 12, padding: "3px 10px",
            backgroundColor: finalizada ? "#d5dae0" : "#e7ebee", color: finalizada ? "#374151" : "#166534" }}>
            {finalizada ? "Finalizada" : "En juego"}
          </span>
        </div>
        <div style={S.grid4} className="kpis">
          <div style={S.kpi}><div style={S.kpiVal}>{rows.length}</div><div style={S.kpiLbl}>Tarjetas</div></div>
          <div style={S.kpi}><div style={{ ...S.kpiVal, fontSize: 16, lineHeight: 1.3 }}>{lider ? lider.name : "—"}</div><div style={S.kpiLbl}>{finalizada ? "🏆 Campeón" : "Líder neto"}{lider ? ` · ${lider.net} pts` : ""}</div></div>
          <div style={S.kpi}><div style={{ ...S.kpiVal, fontSize: 16, lineHeight: 1.3 }}>{liderGross ? liderGross.name : "—"}</div><div style={S.kpiLbl}>Mejor gross{liderGross ? ` · ${liderGross.gross} pts` : ""}</div></div>
        </div>

        {isAdmin && (
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 14 }}>
            <button disabled={finalizada} style={{ ...S.btn, ...S.btnP, flex: "1 1 220px", padding: "14px 18px", fontSize: 15, opacity: finalizada ? 0.4 : 1 }}
              onClick={() => { setCargaPids(null); setModo("carga"); }}>📝 Cargar tarjetas</button>
            <button style={{ ...S.btn, ...S.btnS }} onClick={() => {
              if (finalizada) guardar({ [`${year}/status`]: "abierta" }, "Edición reabierta").catch(() => {});
              else if (confirm(`¿Finalizar la Copa del Picado ${year}? ${lider ? `Campeón: ${lider.name} (${lider.net} pts).` : ""}`)) guardar({ [`${year}/status`]: "finalizada" }, "Edición finalizada").catch(() => {});
            }}>{finalizada ? "↩️ Reabrir" : "🏁 Finalizar"}</button>
            {rows.length > 0 && <button style={{ ...S.btn, ...S.btnS, color: "#9b2c2c" }} onClick={vaciarTarjetas}>🗑 Borrar tarjetas</button>}
            <label style={{ ...S.btn, ...S.btnS, display: "flex", alignItems: "center", gap: 6 }}>📅
              <input type="date" value={ed.date || ""} style={{ border: "none", fontSize: 13, background: "transparent" }}
                onChange={e => e.target.value && guardar({ [`${year}/date`]: e.target.value }).catch(() => {})} />
            </label>
          </div>
        )}
        {finalizada && isAdmin && <div style={{ fontSize: 12, color: "#374151", marginTop: -6, marginBottom: 12 }}>Edición finalizada: reábrela para cargar o corregir tarjetas.</div>}

        <div style={S.card}>
          <Banda accion={<div style={{ display: "flex", gap: 4 }}>
              {[["net", "Neto"], ["gross", "Gross"]].map(([k, l]) => (
                <button key={k} style={{ ...S.chip, ...(tabla === k ? chipOn : {}) }} onClick={() => setTabla(k)}>{l}</button>
              ))}
            </div>}>Clasificación {year}</Banda>
          {rows.length === 0 ? <div style={{ ...S.empty, padding: "28px 12px" }}>Todavía no hay tarjetas cargadas.</div> : (
            <div style={S.tblWrap}><table style={S.tbl} className="tabla-ronda">
              <thead><tr>
                <th style={{ ...S.th, width: 36 }}>Pos</th>
                <th style={{ ...S.th, textAlign: "left" }}>Jugador</th>
                <th style={S.th} className={isAdmin && !finalizada ? "col-sec" : undefined}>HCP</th>
                <th style={S.th} className="col-sec">Golpes</th>
                <th style={{ ...S.th, color: "#1a472a" }}>{tabla === "net" ? "Neto" : "Gross"}</th>
                {isAdmin && !finalizada && <th style={{ ...S.th, width: 30 }}></th>}
              </tr></thead>
              <tbody>
                {lista.map(r => (
                  <React.Fragment key={r.pid}>
                    <tr style={{ ...S.tr, cursor: "pointer", backgroundColor: abierto === r.pid ? "#f1f3f5" : undefined, opacity: tabla === "net" && r.excluido ? 0.6 : 1 }}
                      onClick={() => setAbierto(abierto === r.pid ? null : r.pid)}>
                      <td style={S.td}>
                        {r.pos == null ? <span style={{ color: "#374151" }}>—</span>
                          : r.pos <= 3 && !r.empate ? <Medalla i={r.pos - 1} />
                          : <span style={S.rank}>{r.empate ? "T" : ""}{r.pos}</span>}
                      </td>
                      <td style={{ ...S.td, textAlign: "left", fontWeight: 600, whiteSpace: "normal" }}>
                        {r.name}
                        {r.excluido && <span title="Top 3 del campeonato: no puede ganar el Picado" style={{ marginLeft: 6, fontSize: 10, fontWeight: 700, color: "#92400e", backgroundColor: "#f6ecd2", borderRadius: 4, padding: "1px 5px", whiteSpace: "nowrap" }}>TOP {PICADO_TOP_EXCLUIDOS} COPA</span>}
                      </td>
                      <td style={S.td} className={isAdmin && !finalizada ? "col-sec" : undefined}>{r.hcp}</td>
                      <td style={S.td} className="col-sec">{r.strokes}{r.levanto > 0 ? "*" : ""}</td>
                      <td style={{ ...S.td, fontWeight: 800, color: "#1f2933", fontSize: 19 }}>{tabla === "net" ? r.net : r.gross}</td>
                      {isAdmin && !finalizada && (
                        <td style={{ ...S.td, padding: "4px 2px" }}>
                          <button title={`Eliminar tarjeta de ${r.name}`} aria-label={`Eliminar tarjeta de ${r.name}`}
                            onClick={(e) => { e.stopPropagation(); borrarTarjeta(r); }}
                            style={{ width: 36, height: 36, borderRadius: "50%", border: "1px solid #d4a09a", backgroundColor: "#fff", color: "#9b2c2c", fontSize: 15, fontWeight: 700, cursor: "pointer", lineHeight: 1 }}>✕</button>
                        </td>
                      )}
                    </tr>
                    {abierto === r.pid && (
                      <tr><td colSpan={isAdmin && !finalizada ? 6 : 5} style={{ padding: "4px 0 12px" }}>
                        <PicadoDetalle r={r} year={year} isAdmin={isAdmin} finalizada={finalizada} guardar={guardar}
                          onCorregir={() => {
                            const mismos = r.card ? rows.filter(x => x.card === r.card).map(x => x.pid) : [r.pid];
                            setCargaPids(mismos); setModo("carga");
                          }} />
                      </td></tr>
                    )}
                  </React.Fragment>
                ))}
              </tbody>
            </table></div>
          )}
          {rows.length > 0 && (
            <div style={{ fontSize: 11, color: "#374151", marginTop: 10, lineHeight: 1.5 }}>
              Toca un jugador para ver su tarjeta. Empates: se desempata por los últimos 9, 6, 3 y último hoyo{tabla === "net" ? "; si persiste, T = empate" : ""}.
              {year >= PICADO_HCP_DESDE ? " Esta tarjeta cuenta para el HCP como una ronda más: con ese HCP se termina el año." : ""}
              {rows.some(r => r.levanto > 0) && " * levantó en algún hoyo (0 pts)."}
              {tabla === "net" && top3.length > 0 && ` Top ${PICADO_TOP_EXCLUIDOS} del campeonato ${year}: juegan pero no tienen posición.`}
            </div>
          )}
        </div>
      </>}

      {palmares.length > 0 && (
        <div style={S.card}>
          <Banda>Palmarés</Banda>
          {palmares.map(p => (
            <div key={p.y} style={S.roundRow} onClick={() => { setSelYear(p.y); setAbierto(null); window.scrollTo(0, 0); }}>
              <div>
                <div style={{ fontWeight: 700 }}>{p.y}</div>
                <div style={{ fontSize: 11, color: "#374151" }}>{fmtFecha(p.date)} · {p.n} jugadores</div>
              </div>
              <div style={{ textAlign: "right" }}>
                <div style={{ fontWeight: 600 }}>{p.campeon ? p.campeon.name : "—"}</div>
                <div style={{ fontSize: 11, color: "#374151" }}>{p.campeon ? `${p.campeon.net} pts · ${picadoTerminada(p) ? "campeón" : "líder"}` : "sin tarjetas"}</div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function PicadoDetalle({ r, year, isAdmin, finalizada, guardar, onCorregir }) {
  const [hcpEdit, setHcpEdit] = useState(String(r.hcp ?? ""));
  return (
    <div style={{ backgroundColor: "#f1f3f5", border: "1px solid #d5dae0", borderRadius: 8, padding: 10 }}>
      <TarjetaHoyos golpes={r.holes} puntos={r.netByHole} />
      <LeyendaGolpes />
      <div style={{ fontSize: 12, color: "#374151", marginTop: 8 }}>
        <b>{r.strokes}</b> golpes · HCP <b>{r.hcp}</b> · <b>{r.net}</b> pts neto · <b>{r.gross}</b> pts gross
      </div>
      {isAdmin && !finalizada && (
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 10, alignItems: "center" }}>
          <button style={{ ...S.btn, ...S.btnS, padding: "8px 12px" }} onClick={onCorregir}>✏️ Corregir tarjeta</button>
          <span style={{ display: "flex", gap: 4, alignItems: "center", fontSize: 12 }}>HCP
            <input inputMode="numeric" value={hcpEdit} onChange={e => setHcpEdit(e.target.value.replace(/[^0-9]/g, ""))}
              style={{ ...S.input, width: 56, padding: "6px 8px" }} />
            <button style={{ ...S.btn, ...S.btnS, padding: "8px 10px" }} disabled={hcpEdit === "" || Number(hcpEdit) === r.hcp}
              onClick={() => guardar({ [`${year}/scores/${r.pid}/hcp`]: Number(hcpEdit) }, `HCP de ${r.name} actualizado a ${hcpEdit}`).catch(() => {})}>Guardar</button>
          </span>
          <button style={{ ...S.btn, ...S.btnS, padding: "8px 12px", color: "#9b2c2c", marginLeft: "auto" }}
            onClick={() => confirm(`¿Eliminar la tarjeta de ${r.name} del Picado ${year}?`) && guardar({ [`${year}/scores/${r.pid}`]: null }, `Tarjeta de ${r.name} eliminada`).catch(() => {})}>🗑 Eliminar</button>
        </div>
      )}
    </div>
  );
}

function PicadoNuevaEdicion({ ediciones, onCreate, onCancel }) {
  const hoy = new Date();
  const iso = `${hoy.getFullYear()}-${String(hoy.getMonth() + 1).padStart(2, "0")}-${String(hoy.getDate()).padStart(2, "0")}`;
  const defYear = ediciones.includes(hoy.getFullYear()) ? Math.max(...ediciones) + 1 : hoy.getFullYear();
  const [y, setY] = useState(String(defYear));
  const [d, setD] = useState(ediciones.includes(hoy.getFullYear()) ? `${defYear}-12-01` : iso);
  const yn = Number(y);
  const existe = ediciones.includes(yn);
  const valido = yn >= 2025 && yn <= 2100 && !existe && /^\d{4}-\d{2}-\d{2}$/.test(d);
  return (
    <div style={S.view}>
      <button style={S.back} onClick={onCancel}>← Volver</button>
      <div style={S.hdr}><h1 style={S.title}>Nueva edición · Copa del Picado</h1></div>
      <div style={{ ...S.card, maxWidth: 420 }}>
        <label style={S.label}>Año</label>
        <input style={{ ...S.input, marginBottom: 12 }} inputMode="numeric" value={y} onChange={e => setY(e.target.value.replace(/[^0-9]/g, "").slice(0, 4))} />
        <label style={S.label}>Fecha en que se juega</label>
        <input style={{ ...S.input, marginBottom: 6 }} type="date" value={d} onChange={e => setD(e.target.value)} />
        <div style={{ fontSize: 12, color: "#374151", marginBottom: 14, lineHeight: 1.5 }}>
          El HCP de cada jugador será el último HCP Grosspi del año, considerando las rondas jugadas antes de esta fecha.
        </div>
        {existe && <div style={{ fontSize: 12, color: "#991b1b", marginBottom: 10 }}>Ya existe la edición {yn}.</div>}
        {valido && d.slice(0, 4) !== y && <div style={{ fontSize: 12, color: "#92400e", marginBottom: 10 }}>Ojo: la fecha no es del año {y}.</div>}
        <button style={{ ...S.btn, ...S.btnP, width: "100%", padding: "13px 18px", fontSize: 15, opacity: valido ? 1 : 0.4 }}
          disabled={!valido} onClick={() => onCreate(yn, d)}>Crear Copa del Picado {valido ? yn : ""}</button>
      </div>
    </div>
  );
}

// ---- Carga rápida de tarjetas (admin, pensado para celular) ----
// 1) quiénes van en la tarjeta (en el orden de la tarjeta)  2) teclado hoyo a hoyo  3) revisión y guardar
// El borrador queda en el teléfono por si se bloquea la pantalla o se recarga la página.
function PicadoCarga({ year, ed, players, hcpFor, top3, initialPids, savePicado, onExit }) {
  useModoCarga();
  const draftKey = `grosspi:picadoDraft:${year}`;
  const vacio = () => Array(18).fill(null);
  const scoresEd = ed?.scores || {};

  const desdePids = (pids) => ({
    step: 2, sel: pids,
    grid: Object.fromEntries(pids.map(pid => [pid, scoresEd[pid]?.holes ? [...scoresEd[pid].holes] : vacio()])),
    hcps: Object.fromEntries(pids.map(pid => [pid, String(scoresEd[pid]?.hcp ?? hcpFor(pid))])),
    card: (initialPids && scoresEd[initialPids[0]]?.card) || null,
  });
  const [st, setSt] = useState(() => {
    if (initialPids && initialPids.length) return desdePids(initialPids);
    const d = lsGet(draftKey, null);
    if (d && d.sel?.length) return d;
    return { step: 1, sel: [], grid: {}, hcps: {}, card: null };
  });
  const [cur, setCur] = useState({ p: 0, h: 0 });
  const [orden, setOrden] = useState("jugador");   // jugador: fila por fila como la tarjeta | hoyo: hoyo a hoyo
  const [q, setQ] = useState("");
  const [saving, setSaving] = useState(false);
  const [aviso, setAviso] = useState(null);
  const [ultimo, setUltimo] = useState(null);       // nombres de la última tarjeta guardada

  const { step, sel, grid, hcps } = st;
  useEffect(() => { if (st.step < 4 && st.sel.length) lsSet(draftKey, st); }, [st, draftKey]);
  const nameOf = (pid) => players.find(p => p.id === pid)?.name || pid;
  const cargados = Object.keys(scoresEd).length;

  const reset = () => { lsSet(draftKey, null); setSt({ step: 1, sel: [], grid: {}, hcps: {}, card: null }); setCur({ p: 0, h: 0 }); setQ(""); setAviso(null); };
  const salir = () => {
    const sucio = step >= 2 && sel.some(pid => (grid[pid] || []).some((v, i) => v !== (scoresEd[pid]?.holes?.[i] ?? null)));
    if (sucio && !confirm("Hay scores sin guardar en esta tarjeta. ¿Salir igual? (se pierden)")) return;
    lsSet(draftKey, null); onExit();
  };

  const toggle = (pid) => setSt(s => {
    if (s.sel.includes(pid)) {
      const { [pid]: _g, ...grid } = s.grid; const { [pid]: _h, ...hcps } = s.hcps;
      return { ...s, sel: s.sel.filter(x => x !== pid), grid, hcps };
    }
    if (s.sel.length >= PICADO_MAX_TARJETA) return s;
    return { ...s, sel: [...s.sel, pid],
      grid: { ...s.grid, [pid]: scoresEd[pid]?.holes ? [...scoresEd[pid].holes] : vacio() },
      hcps: { ...s.hcps, [pid]: String(scoresEd[pid]?.hcp ?? hcpFor(pid)) } };
  });

  // ---- teclado ----
  const n = sel.length;
  const avanzar = (c) => {
    if (orden === "jugador") return c.h < 17 ? { p: c.p, h: c.h + 1 } : c.p < n - 1 ? { p: c.p + 1, h: 0 } : c;
    return c.p < n - 1 ? { p: c.p + 1, h: c.h } : c.h < 17 ? { p: 0, h: c.h + 1 } : c;
  };
  const retroceder = (c) => {
    if (orden === "jugador") return c.h > 0 ? { p: c.p, h: c.h - 1 } : c.p > 0 ? { p: c.p - 1, h: 17 } : c;
    return c.p > 0 ? { p: c.p - 1, h: c.h } : c.h > 0 ? { p: n - 1, h: c.h - 1 } : c;
  };
  const setCell = (c, v) => setSt(s => {
    const pid = s.sel[c.p]; if (!pid) return s;
    const row = [...(s.grid[pid] || vacio())]; row[c.h] = v;
    return { ...s, grid: { ...s.grid, [pid]: row } };
  });
  const tecla = (k) => {
    if (k === "<") return setCur(retroceder);
    if (k === ">") return setCur(avanzar);
    if (k === "del") {
      const pid = sel[cur.p];
      const v = grid[pid]?.[cur.h];
      if (v === null || v === undefined) { const b = retroceder(cur); setCell(b, null); setCur(b); }
      else setCell(cur, null);
      return;
    }
    setCell(cur, k); setCur(avanzar(cur));
  };
  useEffect(() => {
    if (step !== 2) return;
    const onKey = (e) => {
      if (e.target && /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return;
      if (/^[1-9]$/.test(e.key)) { e.preventDefault(); tecla(Number(e.key)); }
      else if (e.key === "0" || e.key === "-") { e.preventDefault(); tecla(0); }
      else if (e.key === "Backspace") { e.preventDefault(); tecla("del"); }
      else if (e.key === "ArrowRight") { e.preventDefault(); tecla(">"); }
      else if (e.key === "ArrowLeft") { e.preventDefault(); tecla("<"); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const resultados = sel.map(pid => ({ pid, name: nameOf(pid), hcp: hcps[pid], ...picadoResult(grid[pid], hcps[pid]) }));
  const completos = resultados.every(r => r.vacios === 0);

  const guardarTarjeta = async () => {
    if (!completos) return;
    if (sel.some(pid => hcps[pid] === "" || isNaN(Number(hcps[pid])))) { setAviso("Falta el HCP de algún jugador."); return; }
    setSaving(true); setAviso(null);
    const card = st.card || "c" + Date.now();
    const now = new Date().toISOString();
    const updates = {};
    sel.forEach(pid => { updates[`${year}/scores/${pid}`] = { holes: grid[pid].map(v => Number(v) || 0), hcp: Number(hcps[pid]), card, savedAt: now }; });
    const nombres = sel.map(nameOf);
    try {
      await savePicado(updates);
      setUltimo({ nombres, ok: true });
    } catch (e) {
      if (e.message !== "TIMEOUT") {
        // Error real (reglas/permiso): no se pierde nada, el borrador sigue en el teléfono
        setAviso("No se pudo guardar: " + e.message + ". Intenta de nuevo.");
        setSaving(false);
        return;
      }
      setUltimo({ nombres, ok: false, err: "Sin confirmación del servidor (¿sin señal?). Quedó en este teléfono y se sincroniza sola al volver la conexión: no cierres la app." });
    }
    lsSet(draftKey, null);
    setSaving(false);
    setSt(s => ({ ...s, step: 4 }));
    window.scrollTo(0, 0);
  };

  const encabezado = (
    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12, gap: 8 }}>
      <div>
        <div style={{ fontSize: 11, fontWeight: 700, color: "#374151", letterSpacing: "0.04em" }}>COPA DEL PICADO {year} · {cargados} CARGADOS</div>
        <div style={{ fontSize: 19, fontWeight: 800, color: "#111827" }}>
          {step === 1 ? "¿Quiénes van en la tarjeta?" : step === 2 ? "Scores" : step === 3 ? "Revisar y guardar" : "Tarjeta guardada"}
        </div>
      </div>
      <button style={{ ...S.btn, ...S.btnS, padding: "8px 12px" }} onClick={step === 4 ? () => { reset(); onExit(); } : salir}>✕ Salir</button>
    </div>
  );

  // ===== PASO 1: jugadores =====
  if (step === 1) {
    const filtro = q.trim().toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
    const lista = [...players].sort((a, b) => a.name.localeCompare(b.name, "es"))
      .filter(p => !filtro || p.name.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").includes(filtro));
    return (
      <div style={{ ...S.view, maxWidth: 560 }}>
        {encabezado}
        <div style={{ fontSize: 12, color: "#374151", marginBottom: 10 }}>Márcalos en el orden en que aparecen en la tarjeta (máx. {PICADO_MAX_TARJETA}).</div>
        <input style={{ ...S.input, marginBottom: 10, padding: "11px 12px" }} placeholder="🔍 Buscar jugador" value={q} onChange={e => setQ(e.target.value)} />
        <div style={{ display: "flex", flexDirection: "column", gap: 6, paddingBottom: 90 }}>
          {lista.map(p => {
            const i = sel.indexOf(p.id);
            const ya = !!scoresEd[p.id];
            const lleno = i < 0 && sel.length >= PICADO_MAX_TARJETA;
            return (
              <button key={p.id} onClick={() => toggle(p.id)} disabled={lleno}
                style={{ display: "flex", alignItems: "center", gap: 10, minHeight: 50, padding: "8px 12px", borderRadius: 10, textAlign: "left", cursor: "pointer",
                  border: i >= 0 ? "2px solid #1a472a" : "1px solid #d5dae0", backgroundColor: i >= 0 ? "#f1f3f5" : "#fff", opacity: lleno ? 0.7 : 1 }}>
                <span style={{ width: 28, height: 28, borderRadius: "50%", flexShrink: 0, display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 800, fontSize: 13,
                  backgroundColor: i >= 0 ? "#1a472a" : "#e9ecef", color: i >= 0 ? "#fff" : "#6b7280" }}>{i >= 0 ? i + 1 : ""}</span>
                <span style={{ flex: 1, fontSize: 15, fontWeight: 600, color: "#16202b" }}>
                  {p.name}
                  {top3.includes(p.id) && <span style={{ marginLeft: 6, fontSize: 10, color: "#92400e" }}>TOP {PICADO_TOP_EXCLUIDOS}</span>}
                </span>
                <span style={{ fontSize: 12, color: "#374151" }}>HCP {scoresEd[p.id]?.hcp ?? hcpFor(p.id)}</span>
                {ya && <span style={{ fontSize: 10, fontWeight: 700, color: "#166534", backgroundColor: "#e7ebee", borderRadius: 4, padding: "2px 6px" }}>✓ CARGADO</span>}
              </button>
            );
          })}
        </div>
        <div className="pie-fijo" style={{ position: "sticky", bottom: 0, padding: "10px 0 12px", background: "linear-gradient(transparent, #eef0f2 30%)" }}>
          {sel.some(pid => scoresEd[pid]) && <div style={{ fontSize: 12, color: "#92400e", backgroundColor: "#fffbeb", border: "1px solid #ead9a8", borderRadius: 8, padding: "7px 10px", marginBottom: 8 }}>
            {sel.filter(pid => scoresEd[pid]).map(nameOf).join(", ")} ya {sel.filter(pid => scoresEd[pid]).length > 1 ? "tienen" : "tiene"} tarjeta: se corrige la existente.</div>}
          <button style={{ ...S.btn, ...S.btnP, width: "100%", padding: "15px 18px", fontSize: 16, opacity: sel.length ? 1 : 0.4 }} disabled={!sel.length}
            onClick={() => { setSt(s => ({ ...s, step: 2 })); setCur({ p: 0, h: 0 }); window.scrollTo(0, 0); }}>
            Ingresar scores ({sel.length}) →
          </button>
        </div>
      </div>
    );
  }

  // ===== PASO 2: teclado =====
  if (step === 2) {
    const bloque = (desde) => (
      <table style={{ width: "100%", borderCollapse: "collapse", tableLayout: "fixed", marginBottom: 8, backgroundColor: "#fff", borderRadius: 8, overflow: "hidden" }}>
        <colgroup><col style={{ width: "19%" }} />{Array.from({ length: 9 }, (_, i) => <col key={i} />)}<col style={{ width: "11%" }} /></colgroup>
        <tbody>
          <tr style={{ backgroundColor: "#3b4552", color: "#fff" }}>
            <td style={{ fontSize: 10, padding: "4px 4px", fontWeight: 700 }}>{desde ? "VUELTA" : "IDA"}</td>
            {Array.from({ length: 9 }, (_, i) => <td key={i} style={{ fontSize: 12, fontWeight: 700, textAlign: "center", padding: "4px 0" }}>{desde + i + 1}</td>)}
            <td style={{ fontSize: 10, fontWeight: 700, textAlign: "center" }}>{desde ? "IN" : "OUT"}</td>
          </tr>
          <tr style={{ backgroundColor: "#e9ecef" }}>
            <td style={{ fontSize: 10, padding: "2px 4px", color: "#374151" }}>Par</td>
            {COURSE.pars.slice(desde, desde + 9).map((p, i) => <td key={i} style={{ fontSize: 11, textAlign: "center", color: "#374151" }}>{p}</td>)}
            <td style={{ fontSize: 11, textAlign: "center", color: "#374151" }}>{COURSE.pars.slice(desde, desde + 9).reduce((a, b) => a + b, 0)}</td>
          </tr>
          {sel.map((pid, pi) => {
            const row = grid[pid] || vacio();
            const parte = row.slice(desde, desde + 9);
            const completo = parte.every(v => v !== null && v !== undefined);
            const suma = parte.reduce((a, v) => a + (Number(v) || 0), 0);
            const { nombre, apellido } = nombreCorto(nameOf(pid));
            return (
              <tr key={pid} style={{ borderTop: "1px solid #d5dae0", backgroundColor: cur.p === pi ? "#f1f3f5" : "#fff" }}>
                <td style={{ padding: "3px 4px", overflow: "hidden" }} onClick={() => setCur({ p: pi, h: desde })}>
                  <div style={{ fontSize: 11, fontWeight: 700, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{nombre}</div>
                  <div style={{ fontSize: 9, color: "#374151", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{apellido}</div>
                </td>
                {parte.map((v, i) => {
                  const h = desde + i;
                  const activo = cur.p === pi && cur.h === h;
                  return (
                    <td key={i} onClick={() => setCur({ p: pi, h })}
                      style={{ textAlign: "center", height: 40, cursor: "pointer", padding: 0,
                        fontSize: 16, fontWeight: 800, color: v === 0 ? "#6b7280" : v ? scoreColor(v, COURSE.pars[h]) : "#d1d5db",
                        outline: activo ? "3px solid #1a472a" : "none", outlineOffset: -3,
                        backgroundColor: activo ? "#e7ebee" : undefined, borderLeft: "1px solid #e9ecef" }}>
                      {v === 0 ? "–" : v ?? "·"}
                    </td>
                  );
                })}
                <td style={{ textAlign: "center", fontSize: 13, fontWeight: 800, color: completo ? "#111827" : "#6b7280", borderLeft: "1px solid #d5dae0" }}>{suma || ""}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    );
    const kb = { height: 50, borderRadius: 10, border: "1px solid #d1d5db", backgroundColor: "#fff", fontSize: 20, fontWeight: 700, color: "#16202b", cursor: "pointer", touchAction: "manipulation" };
    const pidAct = sel[cur.p];
    return (
      <div style={{ ...S.view, maxWidth: 560 }}>
        {encabezado}
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8, gap: 8 }}>
          <div style={{ fontSize: 12, color: "#374151" }}>
            <b>{nameOf(pidAct)}</b> · hoyo <b>{cur.h + 1}</b> (par {COURSE.pars[cur.h]})
          </div>
          <div style={{ display: "flex", gap: 4 }}>
            {[["jugador", "Por jugador"], ["hoyo", "Por hoyo"]].map(([k, l]) => (
              <button key={k} onClick={() => setOrden(k)} style={{ ...S.chip, padding: "4px 9px", fontSize: 11, ...(orden === k ? { backgroundColor: "#1a472a", color: "#fff", borderColor: "#1a472a" } : {}) }}>{l}</button>
            ))}
          </div>
        </div>
        <div className="denso">{bloque(0)}{bloque(9)}</div>
        <div style={{ display: "flex", flexDirection: "column", gap: 3, margin: "4px 0 10px" }}>
          {resultados.map((r, i) => (
            <div key={r.pid} onClick={() => setCur({ p: i, h: cur.h })} style={{ display: "flex", justifyContent: "space-between", fontSize: 12, padding: "4px 8px", borderRadius: 6, backgroundColor: cur.p === i ? "#f1f3f5" : "transparent" }}>
              <span><b>{i + 1}. {r.name}</b> · HCP {r.hcp}</span>
              <span>{r.strokes || 0} golpes · <b style={{ color: "#1f2933" }}>{r.net} pts</b>{r.vacios ? <span style={{ color: "#374151" }}> · faltan {r.vacios}</span> : " ✓"}</span>
            </div>
          ))}
        </div>
        <div className="pie-fijo" style={{ position: "sticky", bottom: 0, backgroundColor: "#eef0f2", padding: "8px 0 10px", borderTop: "1px solid #d5dae0", zIndex: 5 }}>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(5, 1fr)", gap: 6 }}>
            {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(k => <button key={k} style={kb} onClick={() => tecla(k)}>{k}</button>)}
            <button style={kb} onClick={() => tecla(11)}>11</button>
            <button style={kb} onClick={() => tecla(12)}>12</button>
            <button style={{ ...kb, fontSize: 12, color: "#374151" }} onClick={() => tecla(0)}>Levantó</button>
            <button style={{ ...kb, fontSize: 18 }} onClick={() => tecla("<")}>◀</button>
            <button style={{ ...kb, fontSize: 18 }} onClick={() => tecla(">")}>▶</button>
          </div>
          <div style={{ display: "flex", gap: 6, marginTop: 6 }}>
            <button style={{ ...kb, flex: "0 0 30%", fontSize: 15 }} onClick={() => tecla("del")}>⌫ Borrar</button>
            <button style={{ ...kb, flex: 1, fontSize: 15, backgroundColor: completos ? "#1a472a" : "#fff", color: completos ? "#fff" : "#374151" }}
              onClick={() => { setSt(s => ({ ...s, step: 3 })); window.scrollTo(0, 0); }}>Revisar →</button>
          </div>
        </div>
      </div>
    );
  }

  // ===== PASO 3: revisión =====
  if (step === 3) {
    return (
      <div style={{ ...S.view, maxWidth: 560 }}>
        {encabezado}
        <div style={{ fontSize: 12, color: "#374151", marginBottom: 10 }}>Compara IDA / VUELTA / TOTAL con lo que dice la tarjeta física.</div>
        {resultados.map(r => {
          const ya = !!scoresEd[r.pid];
          return (
            <div key={r.pid} style={{ ...S.card, padding: 12, borderColor: r.vacios ? "#e0b4ae" : "#d5dae0" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
                <div style={{ fontWeight: 700, fontSize: 15 }}>{r.name}</div>
                <div style={{ display: "flex", alignItems: "center", gap: 4, fontSize: 12 }}>HCP
                  <input inputMode="numeric" value={hcps[r.pid] ?? ""} style={{ ...S.input, width: 54, padding: "6px 8px", textAlign: "center" }}
                    onChange={e => { const v = e.target.value.replace(/[^0-9]/g, ""); setSt(s => ({ ...s, hcps: { ...s.hcps, [r.pid]: v } })); }} />
                </div>
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(5, 1fr)", gap: 4, marginTop: 10, textAlign: "center" }}>
                {[["Ida", r.ida], ["Vuelta", r.vuelta], ["Total", r.strokes], ["Neto", r.net], ["Gross", r.gross]].map(([l, v], i) => (
                  <div key={l} style={{ backgroundColor: i === 3 ? "#f1f3f5" : "#f9fafb", borderRadius: 6, padding: "6px 2px" }}>
                    <div style={{ fontSize: 17, fontWeight: 800, color: i === 3 ? "#1a472a" : "#111827" }}>{v}</div>
                    <div style={{ fontSize: 9, color: "#374151", textTransform: "uppercase", letterSpacing: "0.04em" }}>{l}</div>
                  </div>
                ))}
              </div>
              {r.vacios > 0 && <div style={{ fontSize: 12, color: "#991b1b", marginTop: 8 }}>Faltan {r.vacios} hoyo{r.vacios > 1 ? "s" : ""}. Usa "Levantó" si no terminó un hoyo.</div>}
              {r.levanto > 0 && <div style={{ fontSize: 12, color: "#374151", marginTop: 6 }}>Levantó en {r.levanto} hoyo{r.levanto > 1 ? "s" : ""} (0 pts).</div>}
              {String(hcps[r.pid]) !== String(scoresEd[r.pid]?.hcp ?? hcpFor(r.pid)) && <div style={{ fontSize: 12, color: "#92400e", marginTop: 6 }}>HCP modificado a mano (último HCP Grosspi: {hcpFor(r.pid)}).</div>}
              {ya && <div style={{ fontSize: 12, color: "#92400e", marginTop: 6 }}>Reemplaza la tarjeta ya cargada ({scoresEd[r.pid].hcp != null ? `${picadoResult(scoresEd[r.pid].holes, scoresEd[r.pid].hcp).net} pts` : ""}).</div>}
            </div>
          );
        })}
        {aviso && <div style={{ fontSize: 13, color: "#991b1b", fontWeight: 600, marginBottom: 8 }}>{aviso}</div>}
        <div className="pie-fijo" style={{ display: "flex", gap: 10, position: "sticky", bottom: 0, padding: "10px 0 12px", backgroundColor: "#eef0f2" }}>
          <button style={{ ...S.btn, ...S.btnS, padding: "14px 18px", fontSize: 14 }} onClick={() => setSt(s => ({ ...s, step: 2 }))}>← Corregir</button>
          <button style={{ ...S.btn, ...S.btnP, flex: 1, padding: "14px 18px", fontSize: 16, opacity: completos && !saving ? 1 : 0.4 }}
            disabled={!completos || saving} onClick={guardarTarjeta}>{saving ? "Guardando…" : "💾 Guardar tarjeta"}</button>
        </div>
      </div>
    );
  }

  // ===== PASO 4: guardada =====
  return (
    <div style={{ ...S.view, maxWidth: 560 }}>
      {encabezado}
      <div style={{ ...S.card, textAlign: "center", padding: 24, borderColor: ultimo?.ok ? "#a9cdb5" : "#ead9a8", backgroundColor: ultimo?.ok ? "#f1f7f2" : "#fffbeb" }}>
        <div style={{ fontSize: 34 }}>{ultimo?.ok ? "✅" : "⚠️"}</div>
        <div style={{ fontWeight: 700, fontSize: 15, marginTop: 6 }}>{ultimo?.nombres?.join(" · ")}</div>
        <div style={{ fontSize: 13, color: ultimo?.ok ? "#166534" : "#92400e", marginTop: 6 }}>{ultimo?.ok ? `Guardada. Van ${cargados} tarjetas en el Picado ${year}.` : ultimo?.err}</div>
      </div>
      <button style={{ ...S.btn, ...S.btnP, width: "100%", padding: "16px 18px", fontSize: 16, marginBottom: 8 }} onClick={reset}>➕ Cargar siguiente tarjeta</button>
      <button style={{ ...S.btn, ...S.btnS, width: "100%", padding: "13px 18px", fontSize: 14 }} onClick={() => { reset(); onExit(); }}>Ver clasificación</button>
    </div>
  );
}

// ======== STYLES ========
const S = {
  app:{display:"flex",minHeight:"100vh",fontFamily:"'DM Sans','Segoe UI',system-ui,sans-serif",backgroundColor:"#e6e8ea",color:"#16202b"},
  hamburger:{position:"fixed",top:10,left:10,zIndex:1001,width:38,height:38,borderRadius:8,border:"1px solid #d1d5db",backgroundColor:"#fff",fontSize:18,cursor:"pointer",display:"none",alignItems:"center",justifyContent:"center"},
  sidebar:{width:230,backgroundColor:"#1a472a",color:"#dfe9e2",display:"flex",flexDirection:"column",position:"fixed",top:0,left:0,bottom:0,zIndex:1000,transition:"transform 0.3s"},
  sidebarOpen:{transform:"translateX(0)"},
  logoWrap:{padding:"16px 20px",borderBottom:"1px solid #2f6142",display:"flex",justifyContent:"center"},
  logoImg:{width:100,borderRadius:8},
  navList:{overflowY:"auto",minHeight:0,flex:1,padding:"12px 10px",display:"flex",flexDirection:"column",gap:1},
  navBtn:{display:"flex",alignItems:"center",gap:12,padding:"11px 12px",borderRadius:8,border:"none",backgroundColor:"transparent",color:"#dfe9e2",fontSize:16,fontWeight:600,cursor:"pointer",textAlign:"left",width:"100%",transition:"all 0.15s"},
  navActive:{backgroundColor:"#2f6142",color:"#fff"},
  sideFooter:{padding:"12px 16px",borderTop:"1px solid #2f6142"},
  yearSelector:{display:"flex",gap:4,padding:"8px 10px",borderBottom:"1px solid #2f6142"},
  yearBtn:{flex:1,padding:"6px 8px",borderRadius:6,border:"1px solid #8fb39c",backgroundColor:"transparent",color:"#dfe9e2",fontSize:15,fontWeight:700,cursor:"pointer",textAlign:"center",transition:"all 0.15s"},
  yearBtnActive:{backgroundColor:"#fff",color:"#1a472a",border:"1px solid #fff"},
  footLabel:{fontSize:13,color:"#dfe9e2"},
  main:{flex:1,minWidth:0,marginLeft:230,padding:"20px 28px",maxWidth:1100},
  view:{maxWidth:960},
  hdr:{marginBottom:20},
  title:{fontSize:24,fontWeight:800,letterSpacing:"-0.03em",lineHeight:1.15,color:"#111827",margin:0},
  sub:{fontSize:15,color:"#374151",marginTop:4},
  grid4:{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(130px,1fr))",gap:10,marginBottom:20},
  kpi:{backgroundColor:"#fff",borderRadius:10,padding:"16px 12px",textAlign:"center",border:"1px solid #d5dae0",boxShadow:"0 1px 2px rgba(0,0,0,0.04)"},
  kpiVal:{fontSize:26,fontWeight:800,color:"#1f2933",letterSpacing:"-0.02em"},
  kpiLbl:{fontSize:12,color:"#374151",marginTop:2,fontWeight:600,textTransform:"uppercase",letterSpacing:"0.04em"},
  card:{backgroundColor:"#fff",borderRadius:14,padding:16,marginBottom:14,border:"1px solid #c9cfd5",boxShadow:"0 1px 2px rgba(17,24,39,0.10), 0 6px 14px -8px rgba(17,24,39,0.28)"},
  cardHdr:{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:12},
  cardTitle:{fontSize:19,fontWeight:700,color:"#111827",margin:"0 0 12px"},
  tblWrap:{overflowX:"auto",margin:"0 -4px",padding:"0 4px"},
  tbl:{width:"100%",borderCollapse:"collapse",fontSize:15},
  th:{padding:"9px 6px",textAlign:"center",fontWeight:700,color:"#374151",borderBottom:"2px solid #d5dae0",fontSize:12,textTransform:"uppercase",letterSpacing:"0.03em",whiteSpace:"nowrap"},
  thS:{padding:"5px 3px",textAlign:"center",fontWeight:700,color:"#374151",borderBottom:"2px solid #d5dae0",fontSize:12,whiteSpace:"nowrap"},
  tr:{borderBottom:"1px solid #e9ecef",transition:"background-color 0.1s"},
  td:{padding:"10px 6px",textAlign:"center",whiteSpace:"nowrap"},
  tdS:{padding:"5px 3px",textAlign:"center",fontSize:13,whiteSpace:"nowrap"},
  rank:{display:"inline-flex",alignItems:"center",justifyContent:"center",width:30,height:30,borderRadius:"50%",fontSize:14,fontWeight:700,backgroundColor:"#d9dee3",color:"#1f2937"},
  rank0:{backgroundColor:"transparent",fontSize:16},
  rank1:{backgroundColor:"transparent",fontSize:16},
  rank2:{backgroundColor:"transparent",fontSize:16},
  link:{border:"none",backgroundColor:"transparent",color:"#1a472a",fontWeight:700,fontSize:15,cursor:"pointer",padding:"10px 6px",minHeight:46},
  back:{border:"none",backgroundColor:"transparent",color:"#1a472a",fontWeight:700,fontSize:16,cursor:"pointer",padding:"6px 0 14px",minHeight:46},
  roundRow:{display:"flex",justifyContent:"space-between",alignItems:"center",padding:"10px 12px",borderBottom:"1px solid #e9ecef",cursor:"pointer",transition:"background-color 0.1s"},
  roundCard:{display:"flex",alignItems:"center",padding:"14px 16px",backgroundColor:"#fff",borderRadius:12,border:"1px solid #c9cfd5",boxShadow:"0 1px 2px rgba(17,24,39,0.10)",marginBottom:9,cursor:"pointer",transition:"all 0.15s"},
  playerGrid:{display:"grid",gridTemplateColumns:"repeat(auto-fill,minmax(160px,1fr))",gap:10},
  playerCard:{backgroundColor:"#fff",borderRadius:10,padding:14,border:"1px solid #d5dae0",cursor:"pointer",transition:"all 0.15s"},
  avatar:{width:38,height:38,borderRadius:"50%",backgroundColor:"#e7ebee",color:"#1a472a",display:"flex",alignItems:"center",justifyContent:"center",fontWeight:700,fontSize:16},
  chip:{padding:"10px 16px",minHeight:46,borderRadius:23,border:"1px solid #6b7280",backgroundColor:"#fff",color:"#1f2937",fontSize:14,fontWeight:600,cursor:"pointer",transition:"all 0.15s"},
  dropZone:{border:"2px dashed #d1d5db",borderRadius:14,padding:28,textAlign:"center",cursor:"pointer",transition:"all 0.2s",backgroundColor:"#fff",minHeight:180,display:"flex",alignItems:"center",justifyContent:"center"},
  btn:{cursor:"pointer",transition:"all 0.15s",whiteSpace:"nowrap"},
  btnP:{padding:"12px 18px",minHeight:48,borderRadius:10,border:"none",backgroundColor:"#1a472a",color:"#fff",fontWeight:700,fontSize:15},
  btnS:{padding:"12px 18px",minHeight:48,borderRadius:10,border:"1px solid #6b7280",backgroundColor:"#fff",color:"#1f2937",fontWeight:600,fontSize:15},
  label:{display:"block",fontSize:13,fontWeight:700,color:"#374151",marginBottom:4,textTransform:"uppercase",letterSpacing:"0.03em"},
  input:{width:"100%",backgroundColor:"#fff",padding:"10px 12px",minHeight:48,borderRadius:8,border:"1px solid #6b7280",fontSize:16,outline:"none",boxSizing:"border-box"},
  empty:{textAlign:"center",padding:"60px 20px",color:"#374151",fontSize:15},
  regText:{fontSize:16,lineHeight:1.7,color:"#1f2937"},
  loadScreen:{display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",height:"100vh"},
};

// CSS injected via layout - no DOM manipulation needed in Next.js
if (typeof document !== "undefined") {
  const styleId = "grosspi-styles";
  if (!document.getElementById(styleId)) {
    const css = document.createElement("style");
    css.id = styleId;
    css.textContent = `
  @import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700;800&display=swap');
  * { box-sizing: border-box; }
  body { margin: 0; }
  /* Botones, selectores y campos usan la misma tipografía que el resto (por defecto salen en Arial) */
  button, input, select, textarea { font-family: inherit; }
  button:focus-visible, select:focus-visible, [role="button"]:focus-visible { outline: 3px solid #b7791f; outline-offset: 2px; }


  /* ── Desktop ── */
  .grosspi-hamburger { display: none !important; }
  .grosspi-topbar, .grosspi-bottomnav, .solo-movil, .solo-movil-flex { display: none !important; }
  .solo-escritorio-flex { display: flex; }

  /* ── Mobile: barra superior, barra inferior y botón de tarjeta ── */
  @media (max-width: 768px) {
    .grosspi-nav { transform: translateX(-100%); }
    .grosspi-nav.open { transform: translateX(0); }
    .mob-overlay { display: block !important; }
    main { margin-left: 0 !important; padding: 72px 12px 100px !important; }
    .sobre-menu { bottom: 88px !important; } /* botón fijo que no queda tapado por el menú de abajo */
    .grosspi-topbar, .grosspi-bottomnav { display: flex !important; }
    .solo-movil { display: block !important; }
    /* Ficha del jugador: en el celular se ve una sección a la vez (pestañas) */
    .ficha-sec:not(.activa) { display: none !important; }
    .nom-2l { white-space: normal !important; line-height: 1.2; }
    .nom-2l .nom-pila, .nom-2l .nom-ape { display: block; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .nom-2l .nom-pila { font-weight: 500; font-size: 14.5px; color: #374151; }
    .emp-linea, .t-larga { display: none; }
    .t-corta { display: inline !important; }
    .emp-pts { display: block !important; }
    .mt-datos { display: grid !important; grid-template-columns: repeat(3, minmax(0, 1fr)); }
    .mt-datos > span { flex-direction: column; align-items: flex-start !important; gap: 0 !important; white-space: normal !important; padding: 5px 9px !important; }
    .solo-escritorio, .solo-escritorio-flex, .solo-escritorio-inline, .nav-principal, .col-sec { display: none !important; }
    .kpis { grid-template-columns: repeat(3, 1fr) !important; gap: 8px !important; }
    .kpis .kpi-jugadores { display: none !important; }
    .kpis > div { padding: 12px 4px !important; }
    .solo-movil-flex { display: flex !important; }
    .grosspi-nav { width: 82vw !important; max-width: 300px; }
    .grosspi-nav button { padding-top: 12px !important; padding-bottom: 12px !important; font-size: 15px !important; }
    .form-jugador { grid-template-columns: 1fr 1fr !important; gap: 10px !important; }
    .form-jugador > div:first-child, .form-jugador > button { grid-column: 1 / -1; }
    .grilla-jugadores { grid-template-columns: 1fr 1fr !important; gap: 8px !important; }
    .tabla-ronda th, .tabla-ronda td { padding-left: 3px !important; padding-right: 3px !important; }
    .sc-wrap { max-width: calc(100vw - 58px); }
    .tarjeta-jugador { padding: 10px !important; }
    .tarjeta-jugador > div:last-child { gap: 10px !important; }
    .banner-prueba { top: 62px !important; }
    .adjunta-sticky { top: 64px !important; }
    body.cargando .grosspi-bottomnav { display: none !important; }
    body.cargando main { padding-bottom: 16px !important; }
  }

  /* iPhone sin botón de inicio, abierta como app: la barra negra del sistema va sobre los últimos 13 px de la
     pantalla. El iPhone no informa ese margen aquí, así que se deja fijo (los de botón, más anchos, no entran) */
  @supports (-webkit-touch-callout: none) {
    @media (display-mode: standalone) and (max-width: 768px) and (max-aspect-ratio: 1/2) {
      .grosspi-bottomnav button { padding-bottom: 17px !important; min-height: 74px !important; }
      main { padding-bottom: 112px !important; }
      body.cargando main { padding-bottom: 20px !important; }
      body.cargando .pie-fijo { padding-bottom: 18px !important; }
    }
  }

  button:hover { opacity: 0.88; }

  /* Piso de tamaño de letra, pensado para vista cansada: el texto corriente queda en 16px y el
     secundario en 14-15px. Las zonas densas (.denso: tarjetas hoyo a hoyo, teclado) fijan su tamaño aparte */
  main [style*="font-size: 9px"]:not(.denso):not(.denso *), main [style*="font-size: 10px"]:not(.denso):not(.denso *) { font-size: 13px !important; }
  main [style*="font-size: 10.5px"]:not(.denso):not(.denso *), main [style*="font-size: 11px"]:not(.denso):not(.denso *), main [style*="font-size: 11.5px"]:not(.denso):not(.denso *) { font-size: 14px !important; }
  main [style*="font-size: 12px"]:not(.denso):not(.denso *), main [style*="font-size: 12.5px"]:not(.denso):not(.denso *) { font-size: 14.5px !important; }
  main [style*="font-size: 13px"]:not(.denso):not(.denso *), main [style*="font-size: 13.5px"]:not(.denso):not(.denso *) { font-size: 15px !important; }
  main [style*="font-size: 14px"]:not(.denso):not(.denso *), main [style*="font-size: 15px"]:not(.denso):not(.denso *) { font-size: 16px !important; }
  /* Encabezados de tabla: en mayúsculas ocupan más, quedan en 13px */
  main th[style]:not(.denso):not(.denso *) { font-size: 13px !important; }
  /* Letra grande (opción del menú): agranda toda el área de contenido */
  body.letra-grande .contenido { zoom: 1.15; }
  body.letra-grande .grosspi-bottomnav { zoom: 1.1; }
  body.letra-grande .teclado-tarjeta { zoom: 0.87; }
  /* Con letra grande el ancho disponible se mide en unidades agrandadas */
  body.letra-grande .sc-wrap { max-width: calc((100vw - 58px) / 1.15); }
  @media (max-width: 380px) {
    body.letra-grande .contenido { zoom: 1.08; }
    body.letra-grande .sc-wrap { max-width: calc((100vw - 58px) / 1.08); }
  }
  tr:hover { background-color: #f9fafb; }
  .nom-2l { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .emp-pts, .t-corta { display: none; }
  input:focus, select:focus { border-color: #1a472a; box-shadow: 0 0 0 2px rgba(17,24,39,0.12); }
  /* Campos de golpes al corregir una tarjeta: sin flechitas, para que el número quepa */
  .tarjeta-hoyos input::-webkit-outer-spin-button, .tarjeta-hoyos input::-webkit-inner-spin-button { -webkit-appearance: none; margin: 0; }
  .tarjeta-hoyos input[type="number"] { -moz-appearance: textfield; appearance: textfield; }
  ::-webkit-scrollbar { width: 5px; height: 5px; }
  ::-webkit-scrollbar-thumb { background: #d1d5db; border-radius: 3px; }

  /* Prevent zoom on input focus iOS */
  @media (max-width: 768px) {
    input[type="number"], input[type="text"], input[type="date"], input:not([type]), textarea, select {
      font-size: 16px !important;
    }
  }
`;
    document.head.appendChild(css);
  }
}

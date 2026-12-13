// Standings and player stats are computed from what the admin registers:
// each league stores a starting table (the federation's standings when the
// club started registering matches, at `baseJornada`) and every match played
// after that jornada is added on top.

export function esSporttime(nombre = '') {
  return nombre.toLowerCase().includes('sporttime')
}

// One key per club, whatever the league: "Andiamo Vila-Real C.F. 'A'" and
// "Andiamo Vila-real C.F." are the same club, so they share one crest.
export function claveClub(nombre = '') {
  return nombre
    .replace(/\s*['’‘`´]\s*[A-Za-z]\s*['’‘`´]\s*$/, '')
    .normalize('NFD').replace(/[̀-ͯ]/g, '')
    .toLowerCase().replace(/[^a-z0-9]/g, '')
}

// The federation tags Sporttime with an 'A'/'B' group suffix in some
// categories, though the club fields one team per category.
export function nombreVisible(nombre = '') {
  return esSporttime(nombre) ? nombre.replace(/\s*'[A-Za-z]'\s*$/, '').trim() : nombre
}

export function jugado(p) {
  return Number.isInteger(p.golesLocal) && Number.isInteger(p.golesVisitante)
}

export function ladoSporttime(p) {
  if (esSporttime(p.local)) return 'local'
  if (esSporttime(p.visitante)) return 'visitante'
  return null
}

export function golesRecibidos(p) {
  const lado = ladoSporttime(p)
  if (!lado || !jugado(p)) return null
  return lado === 'local' ? p.golesVisitante : p.golesLocal
}

export function calcularClasificacion(liga, partidos) {
  const filas = new Map(
    (liga.equipos ?? []).map(e => [e.nombre, { nombre: e.nombre, pts: 0, pj: 0, g: 0, e: 0, p: 0, gf: 0, gc: 0, ...e.base }])
  )

  for (const p of partidos) {
    if (p.ligaId !== liga.id || !jugado(p) || p.jornada <= (liga.baseJornada ?? 0)) continue
    const local = filas.get(p.local)
    const visit = filas.get(p.visitante)
    if (!local || !visit) continue
    sumar(local, p.golesLocal, p.golesVisitante)
    sumar(visit, p.golesVisitante, p.golesLocal)
  }

  return [...filas.values()]
    .map(f => ({ ...f, dif: f.gf - f.gc }))
    .sort((a, b) => b.pts - a.pts || b.dif - a.dif || b.gf - a.gf || a.nombre.localeCompare(b.nombre))
    .map((f, i) => ({ ...f, pos: i + 1 }))
}

function sumar(fila, aFavor, enContra) {
  fila.pj += 1
  fila.gf += aFavor
  fila.gc += enContra
  if (aFavor > enContra)      { fila.g += 1; fila.pts += 3 }
  else if (aFavor === enContra) { fila.e += 1; fila.pts += 1 }
  else                          { fila.p += 1 }
}

// jugadoraId -> { partidos, goles, porteriasACero } from registered matches
export function statsPorJugadora(partidos) {
  const stats = new Map()
  const get = id => {
    if (!stats.has(id)) stats.set(id, { partidos: 0, goles: 0, porteriasACero: 0 })
    return stats.get(id)
  }

  for (const p of partidos) {
    if (!jugado(p) || !ladoSporttime(p)) continue
    for (const id of p.convocadas ?? []) get(id).partidos += 1
    for (const g of p.goleadoras ?? []) if (g.jugadoraId) get(g.jugadoraId).goles += 1
    if (p.porteraId && golesRecibidos(p) === 0) get(p.porteraId).porteriasACero += 1
  }
  return stats
}

const MESES = ['ENE', 'FEB', 'MAR', 'ABR', 'MAY', 'JUN', 'JUL', 'AGO', 'SEP', 'OCT', 'NOV', 'DIC']

// 'YYYY-MM-DD' -> { dia: '6', mes: 'DIC', larga: '6 dic 2026' }
export function partesFecha(fecha = '') {
  const [a, m, d] = fecha.split('-').map(Number)
  if (!a || !m || !d) return { dia: '—', mes: '', larga: 'Fecha por confirmar' }
  return { dia: String(d), mes: MESES[m - 1], larga: `${d} ${MESES[m - 1].toLowerCase()} ${a}` }
}

export function ordenarPartidos(a, b) {
  return (a.jornada ?? 0) - (b.jornada ?? 0) || (a.fecha ?? '').localeCompare(b.fecha ?? '') || (a.hora ?? '').localeCompare(b.hora ?? '')
}

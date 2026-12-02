function decode(str = '') {
  return str
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)))
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&nbsp;/g, ' ')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
}

// The FFCV tags Sporttime's name with a trailing "'A'"/"'B'" group suffix in
// some categories — an artifact of how the federation groups fixtures — even
// though the club only fields one team per category. Strip it for display.
function limpiarNombreEquipo(str = '') {
  if (!str.toLowerCase().includes('sporttime')) return str
  return str.replace(/\s*'[A-Za-z]'\s*$/, '').trim()
}

function normalizeName(str = '') {
  return str
    .toUpperCase()
    .normalize('NFD').replace(/[̀-ͯ]/g, '')
    .replace(/[^A-Z ]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

function parseClasificacion(html) {
  const tbodyMatch = html.match(/<tbody[^>]*>([\s\S]*?)<\/tbody>/i)
  if (!tbodyMatch) return []
  const rows = tbodyMatch[1].match(/<tr[^>]*>([\s\S]*?)<\/tr>/gi) || []
  return rows.map(row => {
    const cells = (row.match(/<td[^>]*>([\s\S]*?)<\/td>/gi) || [])
      .map(cell => cell.replace(/<[^>]+>/g, '').trim())
    return { pos: cells[0], equipo: limpiarNombreEquipo(decode(cells[1])), pts: cells[2], pj: cells[3], pg: cells[4], pe: cells[5], pp: cells[6], gf: cells[7], gc: cells[8] }
  }).filter(r => r.equipo && r.equipo.length > 0)
}

function parseTemporadas(data) {
  return (data.competiciones ?? [])
    .filter(c => !c.competicion.toLowerCase().includes('copa'))
    .map(c => ({
      temporada:      c.temporada,
      competicion:    c.competicion,
      codGrupo:       c.cogido_grupo,
      codCompeticion: c.codigo_competicion,
      codTemporada:   c.codigo_temporada,
      grupoNombre:    (c.grupo ?? '').trim(),
    }))
    .filter((c, i, arr) => arr.findIndex(x => x.temporada === c.temporada) === i)
    .sort((a, b) => b.temporada.localeCompare(a.temporada))
}

function parseFicha(data) {
  const toArr = v => !v ? [] : Array.isArray(v) ? v : [v]
  const mapJugador = j => ({
    nombre:   decode(j.nombre_jugador ?? ''),
    dorsal:   j.dorsal ?? '',
    titular:  j.titular === '1',
    capitan:  j.capitan === '1',
    portero:  j.portero === '1',
    posicion: j.posicion ?? '',
    foto:     j.foto ?? null,
  })
  const jugLocal = toArr(data.jugadores_equipo_local).map(mapJugador)
  const jugVisit = toArr(data.jugadores_equipo_visitante).map(mapJugador)
  const mapGol = (g, equipo) => ({
    jugador: decode(g.nombre_jugador ?? ''),
    minuto:  g.minuto ?? '',
    equipo,
    propia:  g.tipo_gol !== '100',
  })
  const goles = [
    ...toArr(data.goles_equipo_local).map(g => mapGol(g, 'local')),
    ...toArr(data.goles_equipo_visitante).map(g => mapGol(g, 'visitante')),
  ]
  const acta  = data.acta_cerrada === '1' || data.acta_cerrada === true
  const score = (data.goles_local != null && data.goles_local !== '' && data.goles_visitante != null)
    ? `${data.goles_local} - ${data.goles_visitante}`
    : null
  const codL = data.codigo_equipo_local ?? ''
  const codV = data.codigo_equipo_visitante ?? ''
  const escudo = (cod) => cod ? `https://ffcv.es/competiciones/images/escudos/${cod}.png` : null
  const info = {
    local:       limpiarNombreEquipo(decode(data.equipo_local ?? '')),
    visitante:   limpiarNombreEquipo(decode(data.equipo_visitante ?? '')),
    resultado:   acta ? score : null,
    fecha:       decode(data.fecha ?? ''),
    hora:        data.hora ?? '',
    campo:       decode(data.campo ?? ''),
    codLocal:    codL,
    codVisit:    codV,
    escudoLocal: escudo(codL),
    escudoVisit: escudo(codV),
  }
  return { info, jugLocal, jugVisit, goles }
}

const FFCV = 'https://ffcv.es/competiciones/api'
const HEADERS = { Referer: 'https://ffcv.es/', 'User-Agent': 'Mozilla/5.0' }

async function fetchJson(url) {
  const r = await fetch(url, { headers: HEADERS })
  if (!r.ok) throw new Error(`FFCV ${r.status}`)
  return JSON.parse(await r.text())
}

// Category hierarchy, youngest → senior. Used to also credit a player's
// occasional call-ups to an older category on her own team's card.
const HIERARCHY = ['901124018', '28409029', '29887551', '901135309', '900768378']
// Alevín        Infantil    Cadete      Juvenil      Primer Equipo

async function computeSeasonMatchStats(codequipo, temporada) {
  const matchesData = await fetchJson(
    `${FFCV}/equipos/partidos_equipo_temporada.php?cod_equipo=${codequipo}&cod_temporada=${temporada.codTemporada}&cod_grupo=${temporada.codGrupo}`
  )
  const jugados = (matchesData.partidos ?? []).filter(m => m.hay_actas === '1' && m.acta_cerrada === '1' && m.codacta)

  const fichas = await Promise.all(
    jugados.map(m =>
      fetchJson(`${FFCV}/partidos/ficha_partido_ajax.php?cod_partido=${m.codacta}`)
        .then(parseFicha)
        .catch(() => null)
    )
  )

  const statsMap = new Map()
  const getEntry = (nombre) => {
    const key = normalizeName(nombre)
    if (!key) return null
    if (!statsMap.has(key)) statsMap.set(key, { nombre, partidos: 0, goles: 0, porteriasACero: 0 })
    return statsMap.get(key)
  }

  for (const f of fichas) {
    if (!f || !f.info.resultado) continue
    const esLocal = f.info.codLocal === codequipo
    const misJugadoras = esLocal ? f.jugLocal : f.jugVisit
    const misGoles = f.goles.filter(g => g.equipo === (esLocal ? 'local' : 'visitante') && !g.propia)
    const [gLocal, gVisit] = f.info.resultado.split(' - ').map(Number)
    const golesRecibidos = esLocal ? gVisit : gLocal

    for (const j of misJugadoras) {
      const entry = getEntry(j.nombre)
      if (!entry) continue
      entry.partidos += 1
      if (j.portero && j.titular && golesRecibidos === 0) entry.porteriasACero += 1
    }
    for (const g of misGoles) {
      const entry = getEntry(g.jugador)
      if (entry) entry.goles += 1
    }
  }

  return { statsMap, jugadosCount: jugados.length }
}

async function computeTeamMatchStats(codequipo) {
  const temporadasData = await fetchJson(`${FFCV}/equipos/vis_competiciones_equipo.php?codequipo=${codequipo}`)
  const temporadas = parseTemporadas(temporadasData)
  const actual = temporadas[0]
  if (!actual) return { temporada: null, statsMap: new Map(), jugadosCount: 0 }

  const { statsMap, jugadosCount } = await computeSeasonMatchStats(codequipo, actual)
  return { temporada: actual.temporada, statsMap, jugadosCount }
}

// Sums a team's own matches across every season on record — used for
// all-time (career) totals rather than just the current season.
async function computeTeamAllSeasonsStats(codequipo) {
  const temporadasData = await fetchJson(`${FFCV}/equipos/vis_competiciones_equipo.php?codequipo=${codequipo}`)
  const temporadas = parseTemporadas(temporadasData)
  if (temporadas.length === 0) return { statsMap: new Map(), temporadas: [] }

  const seasonResults = await Promise.all(
    temporadas.map(t => computeSeasonMatchStats(codequipo, t).catch(() => ({ statsMap: new Map() })))
  )

  const statsMap = new Map()
  for (const sr of seasonResults) {
    for (const [key, entry] of sr.statsMap) {
      if (!statsMap.has(key)) statsMap.set(key, { nombre: entry.nombre, partidos: 0, goles: 0, porteriasACero: 0 })
      const acc = statsMap.get(key)
      acc.partidos       += entry.partidos
      acc.goles          += entry.goles
      acc.porteriasACero += entry.porteriasACero
    }
  }

  return { statsMap, temporadas: temporadas.map(t => t.temporada) }
}

async function buildStatsEquipo(codequipo) {
  const own = await computeTeamMatchStats(codequipo)
  const merged = new Map(own.statsMap)

  const idx = HIERARCHY.indexOf(codequipo)
  const superiores = idx === -1 ? [] : HIERARCHY.slice(idx + 1)

  if (superiores.length > 0) {
    const supResults = await Promise.all(
      superiores.map(cod => computeTeamMatchStats(cod).catch(() => null))
    )
    for (const sup of supResults) {
      if (!sup) continue
      for (const [key, entry] of sup.statsMap) {
        if (merged.has(key)) continue // already her own team, don't overwrite
        merged.set(key, entry)
      }
    }
  }

  return { temporada: own.temporada, jugadoras: Array.from(merged.values()) }
}

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*')
  res.setHeader('Access-Control-Allow-Methods', 'GET')

  const { tipo, cod_grupo, cod_jornada, codequipo, cod_temporada, cod_competicion, grupo_nombre, competicion_nombre, cod_partido, img_url } = req.query

  // Image proxy — proxies FFCV escudo/logo images to avoid hotlink blocking
  if (tipo === 'img') {
    if (!img_url) return res.status(400).end('missing img_url')
    let parsed
    try { parsed = new URL(img_url) } catch { return res.status(400).end('invalid url') }
    if (!parsed.hostname.endsWith('ffcv.es')) return res.status(403).end('forbidden')
    try {
      const upstream = await fetch(img_url, { headers: HEADERS })
      if (!upstream.ok) return res.status(upstream.status).end()
      const ct  = upstream.headers.get('content-type') ?? 'image/png'
      const buf = Buffer.from(await upstream.arrayBuffer())
      res.setHeader('Content-Type', ct)
      res.setHeader('Cache-Control', 'public, max-age=86400, stale-while-revalidate=604800')
      return res.send(buf)
    } catch (err) {
      return res.status(500).end(err.message)
    }
  }

  // Aggregated season stats per player — crawls all played matches of the team
  if (tipo === 'stats_equipo') {
    if (!codequipo) return res.status(400).json({ error: 'missing codequipo' })
    try {
      const stats = await buildStatsEquipo(codequipo)
      res.setHeader('Cache-Control', 's-maxage=3600, stale-while-revalidate=7200')
      return res.json(stats)
    } catch (err) {
      return res.status(500).json({ error: err.message })
    }
  }

  // All-time (career) stats per player — sums every season on record for the team
  if (tipo === 'stats_equipo_historico') {
    if (!codequipo) return res.status(400).json({ error: 'missing codequipo' })
    try {
      const { statsMap, temporadas } = await computeTeamAllSeasonsStats(codequipo)
      res.setHeader('Cache-Control', 's-maxage=3600, stale-while-revalidate=7200')
      return res.json({ temporadas, jugadoras: Array.from(statsMap.values()) })
    } catch (err) {
      return res.status(500).json({ error: err.message })
    }
  }

  let url

  if (tipo === 'clasificacion') {
    url = `${FFCV}/clasificaciones/clasificaciones_html.php?cod_grupo=${cod_grupo}&cod_jornada=${cod_jornada}`
  } else if (tipo === 'jornadas') {
    url = `${FFCV}/filtros/jornadas_fetch.php?cod_grupo=${cod_grupo}`
  } else if (tipo === 'temporadas') {
    url = `${FFCV}/equipos/vis_competiciones_equipo.php?codequipo=${codequipo}`
  } else if (tipo === 'partidos') {
    const gn = encodeURIComponent(grupo_nombre ?? '')
    const cn = encodeURIComponent(competicion_nombre ?? '')
    url = `${FFCV}/partidos/resultados_por_grupo_jornada_data.php?cod_temporada=${cod_temporada}&cod_competicion=${cod_competicion}&cod_grupo=${cod_grupo}&cod_jornada=${cod_jornada}&grupo_nombre=${gn}&competicion_nombre=${cn}`
  } else if (tipo === 'ficha') {
    url = `${FFCV}/partidos/ficha_partido_ajax.php?cod_partido=${cod_partido}`
  } else {
    return res.status(400).json({ error: 'tipo inválido' })
  }

  try {
    const response = await fetch(url, { headers: HEADERS })
    if (!response.ok) return res.status(response.status).json({ error: 'Error FFCV' })

    const text = await response.text()
    res.setHeader('Cache-Control', 's-maxage=1800, stale-while-revalidate=3600')

    if (tipo === 'clasificacion') {
      return res.json({ equipos: parseClasificacion(text) })
    } else if (tipo === 'temporadas') {
      return res.json({ temporadas: parseTemporadas(JSON.parse(text)) })
    } else if (tipo === 'partidos') {
      const data = JSON.parse(text)
      const partidos = (data.partidos ?? [])
        .filter(p => p.local !== 'Descansa' && p.visitante !== 'Descansa')
        .map(p => ({
          fecha:      decode(p.fecha ?? ''),
          hora:       p.hora ?? '',
          local:      limpiarNombreEquipo(decode(p.local ?? '')),
          visitante:  limpiarNombreEquipo(decode(p.visitante ?? '')),
          resultado:  p.resultado !== '0' ? p.resultado : null,
          campo:      decode(p.campo ?? ''),
          codActa:    p.codacta,
          codLocal:   p.cod_equipo_local,
          codVisit:   p.cod_equipo_visitante,
        }))
      return res.json({ partidos })
    } else if (tipo === 'ficha') {
      return res.json(parseFicha(JSON.parse(text)))
    } else {
      return res.json(JSON.parse(text))
    }
  } catch (err) {
    return res.status(500).json({ error: err.message })
  }
}

import { useState, useEffect } from 'react'
import { useEquipos } from '../context/EquiposContext'

const API = (params) => '/api/ffcv?' + new URLSearchParams(params).toString()

function normalizeName(str = '') {
  return str
    .toUpperCase()
    .normalize('NFD').replace(/[̀-ͯ]/g, '')
    .replace(/[^A-Z ]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

function wordsOf(str) {
  return new Set(normalizeName(str).replace(',', ' ').split(' ').filter(w => w.length > 1))
}

// Matches a Firestore player name (e.g. "Julia García") against the FFCV
// roster format ("GARCÍA ALFARO, JULIA") by word overlap — the two systems
// don't share an id, so this is a best-effort heuristic.
export function matchLiveStats(firestoreName, liveJugadoras) {
  if (!firestoreName || !liveJugadoras?.length) return null
  const target = wordsOf(firestoreName)
  if (target.size === 0) return null

  let best = null
  let bestScore = 0
  for (const entry of liveJugadoras) {
    const cand = wordsOf(entry.nombre)
    const overlap = [...target].filter(w => cand.has(w)).length
    const score = overlap / Math.min(target.size, cand.size)
    if (score > bestScore) { bestScore = score; best = entry }
  }
  return bestScore >= 0.5 ? best : null
}

export function useLiveStats(codEquipo) {
  const [jugadorasStats, setJugadorasStats] = useState([])
  const [temporada, setTemporada]           = useState(null)
  const [loading, setLoading]               = useState(false)

  useEffect(() => {
    if (!codEquipo) { setJugadorasStats([]); setTemporada(null); return }
    setLoading(true)
    fetch(API({ tipo: 'stats_equipo', codequipo: codEquipo }))
      .then(r => r.json())
      .then(data => {
        setJugadorasStats(data.jugadoras ?? [])
        setTemporada(data.temporada ?? null)
        setLoading(false)
      })
      .catch(() => { setJugadorasStats([]); setLoading(false) })
  }, [codEquipo])

  return { jugadoras: jugadorasStats, temporada, loading }
}

// Club-wide all-time top scorers — crawls every season of every team linked
// to an FFCV code and sums each player's career goals. A given match only
// ever belongs to one team's fixture list across its history, so summing
// across teams (rather than taking a max, like the current-season view
// does) is safe here and won't double-count.
export function useTopGoleadoras(limit = 10) {
  const { equipos, jugadoras } = useEquipos()
  const [top, setTop]             = useState([])
  const [temporadas, setTemporadas] = useState([])
  const [loading, setLoading]     = useState(true)

  const linked = equipos.filter(e => e.codEquipo)
  const codesKey = linked.map(e => e.codEquipo).sort().join(',')

  useEffect(() => {
    if (linked.length === 0) { setTop([]); setLoading(false); return }
    setLoading(true)

    Promise.all(
      linked.map(e =>
        fetch(API({ tipo: 'stats_equipo_historico', codequipo: e.codEquipo }))
          .then(r => r.json())
          .catch(() => ({ jugadoras: [], temporadas: [] }))
      )
    ).then(results => {
      const byName = new Map()
      const temporadasSet = new Set()
      for (const r of results) {
        for (const t of r.temporadas ?? []) temporadasSet.add(t)
        for (const j of r.jugadoras ?? []) {
          const key = normalizeName(j.nombre)
          if (!key || j.goles <= 0) continue
          if (!byName.has(key)) byName.set(key, { nombre: j.nombre, goles: 0 })
          byName.get(key).goles += j.goles
        }
      }

      // Flatten all real rosters to find each scorer's actual team + photo
      const allPlayers = Object.entries(jugadoras).flatMap(([equipoId, list]) =>
        list.map(p => ({ ...p, equipoId }))
      )
      const equipoNombre = Object.fromEntries(equipos.map(e => [e.id, e.name]))

      const enriched = Array.from(byName.values()).map(entry => {
        const match = matchLiveStats(entry.nombre, allPlayers.map(p => ({ nombre: p.name, _ref: p })))
        const ref = match?._ref
        return {
          nombre:  ref?.name ?? entry.nombre,
          equipo:  ref ? equipoNombre[ref.equipoId] : null,
          foto:    ref?.photo ?? null,
          goles:   entry.goles,
        }
      })

      enriched.sort((a, b) => b.goles - a.goles)
      setTop(enriched.slice(0, limit))
      setTemporadas([...temporadasSet].sort().reverse())
      setLoading(false)
    })
  }, [codesKey, limit])

  return { top, temporadas, loading }
}

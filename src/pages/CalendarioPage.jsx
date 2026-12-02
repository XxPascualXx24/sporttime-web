import { useState, useEffect, useCallback } from 'react'
import styles from './CalendarioPage.module.css'
import PartidoModal from '../components/PartidoModal'

const SPORTTIME_CODE = '900768378'
const SPORTTIME_CODES = new Set([
  '900768378', // Primer Equipo
  '901124018', // Alevín
  '28409029',  // Infantil
  '29887551',  // Cadete
  '901135309', // Juvenil
])

const EQUIPOS = [
  { nombre: 'Primer Equipo', codEquipo: '900768378' },
  { nombre: 'Juvenil',       codEquipo: '901135309' },
  { nombre: 'Cadete',        codEquipo: '29887551'  },
  { nombre: 'Infantil',      codEquipo: '28409029'  },
  { nombre: 'Alevín',        codEquipo: '901124018' },
]

const API = (params) => '/api/ffcv?' + new URLSearchParams(params).toString()

function isSporttimeMatch(p) {
  return SPORTTIME_CODES.has(p.codLocal) || SPORTTIME_CODES.has(p.codVisit)
}

function formatFecha(fecha) {
  if (!fecha) return ''
  const [d, m, a] = fecha.split('/')
  const meses = ['', 'ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic']
  return `${parseInt(d)} ${meses[parseInt(m)]} ${a}`
}

export default function CalendarioPage() {
  const [equipoIdx, setEquipoIdx]         = useState(0)
  const [temporadas, setTemporadas]       = useState([])
  const [tempIdx, setTempIdx]             = useState(0)
  const [jornadas, setJornadas]           = useState([])
  const [jornadaActual, setJornadaActual] = useState(null)
  const [partidos, setPartidos]           = useState([])
  const [loadingTemp, setLoadingTemp]     = useState(true)
  const [loadingJorn, setLoadingJorn]     = useState(false)
  const [loadingPart, setLoadingPart]     = useState(false)
  const [error, setError]                 = useState(null)

  const equipo    = EQUIPOS[equipoIdx]
  const temporada = temporadas[tempIdx]

  // 1. Cargar temporadas al cambiar de equipo
  useEffect(() => {
    setLoadingTemp(true)
    setTemporadas([])
    setTempIdx(0)
    setJornadas([])
    setPartidos([])
    setError(null)
    fetch(API({ tipo: 'temporadas', codequipo: equipo.codEquipo }))
      .then(r => r.json())
      .then(data => {
        const list = data.temporadas ?? []
        setTemporadas(list)
        setTempIdx(0)
        setLoadingTemp(false)
      })
      .catch(() => { setError('No se pudo conectar con la FFCV'); setLoadingTemp(false) })
  }, [equipo.codEquipo])

  // 2. Cargar jornadas al cambiar de temporada
  useEffect(() => {
    if (!temporada?.codGrupo) return
    setLoadingJorn(true)
    setJornadas([])
    setPartidos([])
    setError(null)
    fetch(API({ tipo: 'jornadas', cod_grupo: temporada.codGrupo }))
      .then(r => r.json())
      .then(data => {
        const list = data.jornadas ?? []
        setJornadas(list)
        const hoy = new Date()
        // Buscar primera jornada futura (próximo partido) o la última pasada
        const futura = list.find(j => {
          const [d, m, a] = (j.fecha_jornada ?? '').split('-')
          return new Date(`${a}-${m}-${d}`) >= hoy
        })
        const pasadas = list.filter(j => {
          const [d, m, a] = (j.fecha_jornada ?? '').split('-')
          return new Date(`${a}-${m}-${d}`) < hoy
        })
        setJornadaActual(futura ?? pasadas[pasadas.length - 1] ?? list[list.length - 1] ?? null)
        setLoadingJorn(false)
      })
      .catch(() => { setError('No se pudieron cargar las jornadas'); setLoadingJorn(false) })
  }, [temporada?.codGrupo])

  // 3. Cargar partidos al cambiar de jornada
  const fetchPartidos = useCallback((temp, jornada) => {
    if (!temp || !jornada) return
    setLoadingPart(true)
    setError(null)
    fetch(API({
      tipo:               'partidos',
      cod_temporada:      temp.codTemporada,
      cod_competicion:    temp.codCompeticion,
      cod_grupo:          temp.codGrupo,
      cod_jornada:        jornada.codjornada,
      grupo_nombre:       temp.grupoNombre,
      competicion_nombre: temp.competicion,
    }))
      .then(r => r.json())
      .then(data => { setPartidos(data.partidos ?? []); setLoadingPart(false) })
      .catch(() => { setError('No se pudieron cargar los partidos'); setLoadingPart(false) })
  }, [])

  useEffect(() => {
    if (jornadaActual && temporada) fetchPartidos(temporada, jornadaActual)
  }, [jornadaActual, temporada, fetchPartidos])

  const jornadaIdx = jornadas.indexOf(jornadaActual)
  const loading    = loadingTemp || loadingJorn || loadingPart

  const miPartido     = partidos.find(isSporttimeMatch)
  const otrosPartidos = partidos.filter(p => !isSporttimeMatch(p))

  const [modalPartido, setModalPartido] = useState(null)

  return (
    <main className={styles.page}>
      {modalPartido && <PartidoModal partido={modalPartido} onClose={() => setModalPartido(null)} />}

      {/* ── Hero ── */}
      <div className={styles.hero}>
        <div className={`container ${styles.heroInner}`}>
          <span className={styles.heroSup}>Temporada {temporada?.temporada ?? '—'}</span>
          <h1 className={styles.heroTitle}>Calendario</h1>
          <p className={styles.heroComp}>{temporada?.competicion ?? '—'}</p>
          <div className={styles.tabs}>
            {EQUIPOS.map((eq, i) => (
              <button
                key={eq.codEquipo}
                className={`${styles.tab} ${i === equipoIdx ? styles.tabActive : ''}`}
                onClick={() => setEquipoIdx(i)}
              >
                {eq.nombre}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* ── Body ── */}
      <div className={`container ${styles.body}`}>

        {/* Selector temporada */}
        {temporadas.length > 1 && (
          <div className={styles.tempRow}>
            <span className={styles.tempLabel}>Temporada</span>
            <div className={styles.tempBtns}>
              {temporadas.map((t, i) => (
                <button
                  key={t.codGrupo}
                  className={`${styles.tempBtn} ${i === tempIdx ? styles.tempBtnActive : ''}`}
                  onClick={() => setTempIdx(i)}
                >
                  {t.temporada}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Selector jornada */}
        {!loadingJorn && jornadas.length > 0 && (
          <div className={styles.jornadaCard}>
            <button
              className={styles.jornadaBtn}
              disabled={jornadaIdx <= 0}
              onClick={() => setJornadaActual(jornadas[jornadaIdx - 1])}
            >‹</button>
            <div className={styles.jornadaInfo}>
              <span className={styles.jornadaNum}>Jornada {jornadaActual?.codjornada}</span>
              <span className={styles.jornadaFecha}>{jornadaActual?.fecha_jornada}</span>
            </div>
            <button
              className={styles.jornadaBtn}
              disabled={jornadaIdx >= jornadas.length - 1}
              onClick={() => setJornadaActual(jornadas[jornadaIdx + 1])}
            >›</button>
          </div>
        )}

        {/* Estados */}
        {error && <p className={styles.errorMsg}>{error}</p>}
        {loading && !error && (
          <div className={styles.loading}>
            <div className={styles.spinner} />
            <span>Cargando datos de la FFCV…</span>
          </div>
        )}

        {/* Partidos */}
        {!loading && !error && (
          <div className={styles.matchList}>

            {/* Nuestro partido — destacado */}
            {miPartido && (
              <div className={styles.matchFeatured}>
                <span className={styles.featuredLabel}>Nuestro partido</span>
                <MatchCard partido={miPartido} featured onOpen={() => setModalPartido(miPartido)} />
              </div>
            )}

            {/* Resto de partidos de la jornada */}
            {otrosPartidos.length > 0 && (
              <div className={styles.otrosWrap}>
                <p className={styles.otrosTitle}>Resto de la jornada</p>
                <div className={styles.otrosGrid}>
                  {otrosPartidos.map((p, i) => (
                    <MatchCard key={i} partido={p} onOpen={() => setModalPartido(p)} />
                  ))}
                </div>
              </div>
            )}

            {partidos.length === 0 && jornadas.length > 0 && (
              <p className={styles.emptyMsg}>No hay partidos para esta jornada.</p>
            )}
          </div>
        )}

        <p className={styles.fuente}>
          Datos en directo de la <a href="https://ffcv.es" target="_blank" rel="noreferrer">FFCV</a>
        </p>
      </div>
    </main>
  )
}

function MatchCard({ partido: p, featured = false, onOpen }) {
  const jugado = !!p.resultado
  return (
    <div
      className={`${styles.matchCard} ${featured ? styles.matchCardFeatured : ''} ${styles.matchCardClickable}`}
      onClick={onOpen}
      role="button"
      tabIndex={0}
      onKeyDown={e => e.key === 'Enter' && onOpen?.()}
    >
      <div className={styles.matchTeams}>
        <div className={`${styles.team} ${styles.teamHome}`}>
          <span className={`${styles.teamAvatar} ${featured ? styles.teamAvatarFeatured : ''}`}>
            {p.local.charAt(0)}
          </span>
          <span className={styles.teamName}>{p.local}</span>
        </div>

        <div className={styles.matchCenter}>
          {jugado ? (
            <span className={`${styles.score} ${featured ? styles.scoreFeatured : ''}`}>
              {p.resultado}
            </span>
          ) : (
            <div className={styles.vsWrap}>
              <span className={styles.vs}>vs</span>
              {p.hora && <span className={styles.hora}>{p.hora}</span>}
            </div>
          )}
        </div>

        <div className={`${styles.team} ${styles.teamAway}`}>
          <span className={`${styles.teamAvatar} ${featured ? styles.teamAvatarFeatured : ''}`}>
            {p.visitante.charAt(0)}
          </span>
          <span className={styles.teamName}>{p.visitante}</span>
        </div>
      </div>

      <div className={styles.matchMeta}>
        {p.fecha && <span className={styles.metaItem}>📅 {formatFecha(p.fecha)}{p.hora && !jugado ? ` · ${p.hora}` : ''}</span>}
        {p.campo && <span className={styles.metaItem}>📍 {p.campo}</span>}
        {jugado && <span className={`${styles.badge} ${styles.badgeJugado}`}>Jugado</span>}
        {!jugado && p.fecha && <span className={`${styles.badge} ${styles.badgePendiente}`}>Pendiente</span>}
      </div>
    </div>
  )
}

import { useState, useEffect, useCallback } from 'react'
import styles from './Clasificacion.module.css'

const SPORTTIME = 'sporttime'

const EQUIPOS = [
  { nombre: 'Primer Equipo', codEquipo: '900768378', codGrupo: '29509233', competicion: '2ª Regional Valenta' },
  { nombre: 'Juvenil',       codEquipo: '901135309', codGrupo: '29509238', competicion: 'Lliga Juvenil Caixa Popular Valenta' },
  { nombre: 'Cadete',        codEquipo: '29887551',  codGrupo: '904299203', competicion: 'Segona Cadet Caixa Popular Valenta' },
  { nombre: 'Infantil',      codEquipo: '28409029',  codGrupo: '904300743', competicion: 'Segona Infantil Caixa Popular Valenta' },
  { nombre: 'Alevín',        codEquipo: '901124018', codGrupo: '29509677',  competicion: 'Lliga Alevín Caixa Popular Valenta' },
]

const API = (params) => '/api/ffcv?' + new URLSearchParams(params).toString()

export default function Clasificacion() {
  const [equipoIdx, setEquipoIdx]         = useState(0)
  const [temporadas, setTemporadas]       = useState([])
  const [tempIdx, setTempIdx]             = useState(0)
  const [jornadas, setJornadas]           = useState([])
  const [jornadaActual, setJornadaActual] = useState(null)
  const [tabla, setTabla]                 = useState([])
  const [loadingTemp, setLoadingTemp]     = useState(true)
  const [loadingJorn, setLoadingJorn]     = useState(false)
  const [loadingTabla, setLoadingTabla]   = useState(false)
  const [error, setError]                 = useState(null)

  const equipo    = EQUIPOS[equipoIdx]
  const temporada = temporadas[tempIdx]
  const codGrupo  = temporada?.codGrupo ?? equipo.codGrupo

  // 1. Cargar temporadas al cambiar de equipo
  useEffect(() => {
    setLoadingTemp(true)
    setTemporadas([])
    setTempIdx(0)
    setJornadas([])
    setTabla([])
    setError(null)
    fetch(API({ tipo: 'temporadas', codequipo: equipo.codEquipo }))
      .then(r => r.json())
      .then(data => {
        const list = data.temporadas ?? []
        // Fallback si la API no devuelve nada
        if (!list.length) {
          setTemporadas([{ temporada: '2025-2026', competicion: equipo.competicion, codGrupo: equipo.codGrupo }])
        } else {
          setTemporadas(list)
        }
        setTempIdx(0)
        setLoadingTemp(false)
      })
      .catch(() => {
        setTemporadas([{ temporada: '2025-2026', competicion: equipo.competicion, codGrupo: equipo.codGrupo }])
        setTempIdx(0)
        setLoadingTemp(false)
      })
  }, [equipo.codEquipo, equipo.competicion, equipo.codGrupo])

  // 2. Cargar jornadas al cambiar de temporada/grupo
  useEffect(() => {
    if (!codGrupo) return
    setLoadingJorn(true)
    setJornadas([])
    setTabla([])
    setError(null)
    fetch(API({ tipo: 'jornadas', cod_grupo: codGrupo }))
      .then(r => r.json())
      .then(data => {
        const list = data.jornadas ?? []
        setJornadas(list)
        const hoy = new Date()
        const pasadas = list.filter(j => {
          const [d, m, a] = (j.fecha_jornada ?? '').split('-')
          return new Date(`${a}-${m}-${d}`) <= hoy
        })
        setJornadaActual(pasadas.length ? pasadas[pasadas.length - 1] : list[list.length - 1] ?? null)
        setLoadingJorn(false)
      })
      .catch(() => { setError('No se pudieron cargar las jornadas'); setLoadingJorn(false) })
  }, [codGrupo])

  // 3. Cargar tabla al cambiar de jornada
  const fetchTabla = useCallback((grupo, jornada) => {
    setLoadingTabla(true)
    setError(null)
    fetch(API({ tipo: 'clasificacion', cod_grupo: grupo, cod_jornada: jornada }))
      .then(r => r.json())
      .then(data => { setTabla(data.equipos ?? []); setLoadingTabla(false) })
      .catch(() => { setError('No se pudo cargar la clasificación'); setLoadingTabla(false) })
  }, [])

  useEffect(() => {
    if (jornadaActual && codGrupo) fetchTabla(codGrupo, jornadaActual.codjornada)
  }, [jornadaActual, codGrupo, fetchTabla])

  const isSporttime = (nombre = '') => nombre.toLowerCase().includes(SPORTTIME)
  const jornadaIdx  = jornadas.indexOf(jornadaActual)
  const loading     = loadingTemp || loadingJorn || loadingTabla

  return (
    <main className={styles.page}>

      {/* ── Hero ── */}
      <div className={styles.hero}>
        <div className={`container ${styles.heroInner}`}>
          <span className={styles.heroSup}>Temporada {temporada?.temporada ?? '—'}</span>
          <h1 className={styles.heroTitle}>Clasificación</h1>
          <p className={styles.heroComp}>{temporada?.competicion ?? equipo.competicion}</p>

          {/* Tabs equipo */}
          <div className={styles.tabs}>
            {EQUIPOS.map((eq, i) => (
              <button
                key={eq.codGrupo}
                className={`${styles.tab} ${i === equipoIdx ? styles.tabActive : ''}`}
                onClick={() => { setEquipoIdx(i) }}
              >
                {eq.nombre}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* ── Body ── */}
      <div className={`container ${styles.body}`}>

        {/* Selector de temporada */}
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

        {/* Selector de jornada */}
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

        {/* Tabla */}
        <div className={styles.tableCard}>
          {error && <p className={styles.errorMsg}>{error}</p>}

          {loading && !error && (
            <div className={styles.loading}>
              <div className={styles.spinner} />
              <span>Cargando datos de la FFCV…</span>
            </div>
          )}

          {!loading && !error && tabla.length > 0 && (
            <table className={styles.table}>
              <thead>
                <tr className={styles.thead}>
                  <th className={styles.thPos}>#</th>
                  <th className={styles.thEquipo}>Equipo</th>
                  <th className={styles.th} title="Partidos jugados">PJ</th>
                  <th className={styles.th} title="Victorias">PG</th>
                  <th className={styles.th} title="Empates">PE</th>
                  <th className={styles.th} title="Derrotas">PP</th>
                  <th className={styles.th} title="Goles a favor">GF</th>
                  <th className={styles.th} title="Goles en contra">GC</th>
                  <th className={`${styles.th} ${styles.thPts}`} title="Puntos">Pts</th>
                </tr>
              </thead>
              <tbody>
                {tabla.map((row, i) => {
                  const es = isSporttime(row.equipo)
                  return (
                    <tr key={i} className={`${styles.row} ${es ? styles.rowSporttime : ''}`}>
                      <td className={styles.tdPos}>
                        <span className={styles.posNum}>{row.pos}</span>
                      </td>
                      <td className={styles.tdEquipo}>
                        <span className={`${styles.avatar} ${es ? styles.avatarSporttime : ''}`}>
                          {row.equipo?.charAt(0)}
                        </span>
                        <span className={styles.equipoNombre}>{row.equipo}</span>
                      </td>
                      <td className={styles.td}>{row.pj}</td>
                      <td className={styles.td}>{row.pg}</td>
                      <td className={styles.td}>{row.pe}</td>
                      <td className={styles.td}>{row.pp}</td>
                      <td className={styles.td}>{row.gf}</td>
                      <td className={styles.td}>{row.gc}</td>
                      <td className={`${styles.td} ${styles.tdPts}`}>{row.pts}</td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          )}

          {!loading && !error && tabla.length === 0 && jornadas.length > 0 && (
            <p className={styles.errorMsg}>No hay datos para esta jornada.</p>
          )}
        </div>

        <p className={styles.fuente}>
          Datos en directo de la <a href="https://ffcv.es" target="_blank" rel="noreferrer">FFCV</a>
        </p>
      </div>
    </main>
  )
}

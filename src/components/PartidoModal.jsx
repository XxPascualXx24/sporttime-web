import { useState, useEffect } from 'react'
import styles from './PartidoModal.module.css'

const API = (params) => '/api/ffcv?' + new URLSearchParams(params).toString()

const SPORTTIME_CODES = new Set(['900768378','901124018','28409029','29887551','901135309'])

function TeamLogo({ cod, nombre, size = 64 }) {
  const isSporttime = SPORTTIME_CODES.has(cod)
  const initials = (nombre || '?')
    .split(' ')
    .filter(w => w.length > 2 && !/^(C\.?F\.?|FC|CF|SD|UD|CD|CE|RCD|AFC|SC)$/i.test(w))
    .slice(0, 2)
    .map(w => w[0].toUpperCase())
    .join('') || (nombre || '?')[0].toUpperCase()

  return (
    <span
      className={`${styles.teamLogoFallback} ${isSporttime ? styles.teamLogoSporttime : ''}`}
      style={{ width: size, height: size, fontSize: size * 0.32 }}
    >
      {initials}
    </span>
  )
}

function PlayerPhoto({ foto, nombre }) {
  const [err, setErr] = useState(false)
  if (foto && !err) {
    return (
      <img
        src={foto}
        alt={nombre}
        className={styles.playerPhoto}
        onError={() => setErr(true)}
      />
    )
  }
  return (
    <span className={styles.playerPhotoFallback}>
      {(nombre || '?').charAt(0).toUpperCase()}
    </span>
  )
}

export default function PartidoModal({ partido, onClose }) {
  const [data, setData]       = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError]     = useState(null)

  useEffect(() => {
    if (!partido?.codActa) return
    setLoading(true)
    setError(null)
    fetch(API({ tipo: 'ficha', cod_partido: partido.codActa }))
      .then(r => r.json())
      .then(d => { setData(d); setLoading(false) })
      .catch(() => { setError('No se pudo cargar la ficha'); setLoading(false) })
  }, [partido?.codActa])

  useEffect(() => {
    document.body.style.overflow = 'hidden'
    return () => { document.body.style.overflow = '' }
  }, [])

  const info     = data?.info
  const jugLocal = data?.jugLocal  ?? []
  const jugVisit = data?.jugVisit  ?? []
  const goles    = data?.goles     ?? []

  const nombreLocal = info?.local     || partido?.local     || ''
  const nombreVisit = info?.visitante || partido?.visitante || ''
  const resultado   = info?.resultado || partido?.resultado || null
  const codLocalFinal = info?.codLocal || partido?.codLocal || ''
  const codVisitFinal = info?.codVisit || partido?.codVisit || ''

  const golesLocal = goles.filter(g => g.equipo === 'local')
  const golesVisit = goles.filter(g => g.equipo === 'visitante')

  // Match a goleadora to her goals count for badge display
  const golesMap = {}
  goles.forEach(g => { golesMap[g.jugador] = (golesMap[g.jugador] || 0) + 1 })

  return (
    <div className={styles.overlay} onClick={onClose}>
      <div className={styles.modal} onClick={e => e.stopPropagation()}>

        {/* ── Header ── */}
        <div className={styles.header}>
          <button className={styles.closeBtn} onClick={onClose} aria-label="Cerrar">✕</button>

          <div className={styles.matchup}>
            <div className={styles.teamSide}>
              <TeamLogo cod={codLocalFinal} nombre={nombreLocal} size={60} />
              <span className={styles.teamNameH}>{nombreLocal}</span>
            </div>

            <div className={styles.scoreBlock}>
              {resultado
                ? <span className={styles.scoreText}>{resultado}</span>
                : <span className={styles.vsTxt}>vs</span>
              }
              {(info?.fecha || partido?.fecha) && (
                <span className={styles.matchDate}>{info?.fecha || partido?.fecha}</span>
              )}
            </div>

            <div className={styles.teamSide}>
              <TeamLogo cod={codVisitFinal} nombre={nombreVisit} size={60} />
              <span className={styles.teamNameH}>{nombreVisit}</span>
            </div>
          </div>

          {(info?.campo || partido?.campo) && (
            <p className={styles.campo}>📍 {info?.campo || partido?.campo}</p>
          )}
        </div>

        {/* ── Body ── */}
        <div className={styles.body}>
          {loading && (
            <div className={styles.loading}>
              <div className={styles.spinner} />
              <span>Cargando ficha…</span>
            </div>
          )}

          {error && <p className={styles.errorMsg}>{error}</p>}

          {!loading && !error && (
            <>
              {/* Goles */}
              {goles.length > 0 && (
                <section className={styles.section}>
                  <h3 className={styles.sectionTitle}>⚽ Goles</h3>
                  <div className={styles.golesRow}>
                    <div className={styles.golesCol}>
                      {golesLocal.map((g, i) => (
                        <div key={i} className={styles.golItem}>
                          <span className={styles.golMin}>{g.minuto}'</span>
                          <span className={styles.golName}>{g.jugador}{g.propia ? ' (pp)' : ''}</span>
                        </div>
                      ))}
                    </div>
                    <div className={`${styles.golesCol} ${styles.golesColRight}`}>
                      {golesVisit.map((g, i) => (
                        <div key={i} className={`${styles.golItem} ${styles.golItemRight}`}>
                          <span className={styles.golName}>{g.jugador}{g.propia ? ' (pp)' : ''}</span>
                          <span className={styles.golMin}>{g.minuto}'</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </section>
              )}

              {/* Convocadas */}
              {(jugLocal.length > 0 || jugVisit.length > 0) && (
                <section className={styles.section}>
                  <h3 className={styles.sectionTitle}>Convocadas</h3>
                  <div className={styles.squadsGrid}>
                    <PlayerList nombre={nombreLocal} jugadores={jugLocal} golesMap={golesMap} />
                    <PlayerList nombre={nombreVisit} jugadores={jugVisit} golesMap={golesMap} />
                  </div>
                </section>
              )}

              {jugLocal.length === 0 && jugVisit.length === 0 && goles.length === 0 && (
                <p className={styles.emptyMsg}>
                  {partido?.resultado
                    ? 'La federación no ha publicado la ficha detallada de este partido.'
                    : 'Este partido aún no se ha jugado.'}
                </p>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  )
}

function PlayerList({ nombre, jugadores, golesMap }) {
  const titulares = jugadores.filter(j => j.titular)
  const suplentes = jugadores.filter(j => !j.titular)

  return (
    <div className={styles.squad}>
      <h4 className={styles.squadName}>{nombre}</h4>
      {titulares.length > 0 && (
        <>
          <p className={styles.squadSub}>Titulares</p>
          {titulares.map((j, i) => <PlayerRow key={i} j={j} goles={golesMap[j.nombre] ?? 0} />)}
        </>
      )}
      {suplentes.length > 0 && (
        <>
          <p className={styles.squadSub}>Suplentes</p>
          {suplentes.map((j, i) => <PlayerRow key={i} j={j} goles={golesMap[j.nombre] ?? 0} />)}
        </>
      )}
      {jugadores.length === 0 && <p className={styles.noPlayers}>Sin datos</p>}
    </div>
  )
}

function PlayerRow({ j, goles }) {
  return (
    <div className={styles.playerRow}>
      <PlayerPhoto foto={j.foto} nombre={j.nombre} />
      <span className={styles.dorsal}>{j.dorsal || '—'}</span>
      <div className={styles.playerInfo}>
        <span className={styles.playerName}>{j.nombre}</span>
        {(j.capitan || j.portero) && (
          <span className={styles.playerPos}>
            {j.capitan ? '(C) ' : ''}{j.portero ? 'Portera' : j.posicion}
          </span>
        )}
      </div>
      <span className={styles.playerBadges}>
        {goles > 0 && <span title={`${goles} gol${goles > 1 ? 'es' : ''}`}>{'⚽'.repeat(Math.min(goles, 3))}</span>}
      </span>
    </div>
  )
}

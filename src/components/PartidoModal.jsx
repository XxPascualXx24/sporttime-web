import { useEffect } from 'react'
import { useEquipos } from '../context/EquiposContext'
import { esSporttime, nombreVisible, jugado, ladoSporttime, partesFecha } from '../utils/competicion'
import styles from './PartidoModal.module.css'
import Escudo from './Escudo'

function TeamLogo({ nombre, size = 60 }) {
  const initials = (nombre || '?')
    .split(' ')
    .filter(w => w.length > 2 && !/^(C\.?F\.?|FC|CF|SD|UD|CD|CE|RCD|AFC|SC)$/i.test(w))
    .slice(0, 2)
    .map(w => w[0].toUpperCase())
    .join('') || (nombre || '?')[0].toUpperCase()

  return (
    <Escudo
      nombre={nombre}
      className={`${styles.teamLogoFallback} ${esSporttime(nombre) ? styles.teamLogoSporttime : ''}`}
      style={{ width: size, height: size, fontSize: size * 0.32 }}
    >
      {initials}
    </Escudo>
  )
}

export default function PartidoModal({ partido: p, onClose }) {
  const { jugadoras } = useEquipos()

  useEffect(() => {
    document.body.style.overflow = 'hidden'
    return () => { document.body.style.overflow = '' }
  }, [])

  const porId = new Map(Object.values(jugadoras).flat().map(j => [j.id, j]))
  const lado  = ladoSporttime(p)
  const hecho = jugado(p)

  const goleadoras = [...(p.goleadoras ?? [])].sort((a, b) => (a.minuto ?? 999) - (b.minuto ?? 999))
  const golesPorJugadora = {}
  for (const g of goleadoras) golesPorJugadora[g.jugadoraId] = (golesPorJugadora[g.jugadoraId] ?? 0) + 1

  const convocadas = (p.convocadas ?? [])
    .map(id => porId.get(id))
    .filter(Boolean)
    .sort((a, b) => (a.number ?? 99) - (b.number ?? 99))

  const golesCol = goleadoras.map((g, i) => (
    <div key={i} className={`${styles.golItem} ${lado === 'visitante' ? styles.golItemRight : ''}`}>
      <span className={styles.golMin}>{g.minuto != null ? `${g.minuto}'` : '—'}</span>
      <span className={styles.golName}>{porId.get(g.jugadoraId)?.name ?? 'Jugadora'}</span>
    </div>
  ))

  return (
    <div className={styles.overlay} onClick={onClose}>
      <div className={styles.modal} onClick={e => e.stopPropagation()}>

        {/* ── Header ── */}
        <div className={styles.header}>
          <button className={styles.closeBtn} onClick={onClose} aria-label="Cerrar">✕</button>

          <div className={styles.matchup}>
            <div className={styles.teamSide}>
              <TeamLogo nombre={p.local} />
              <span className={styles.teamNameH}>{nombreVisible(p.local)}</span>
            </div>

            <div className={styles.scoreBlock}>
              {hecho
                ? <span className={styles.scoreText}>{p.golesLocal} - {p.golesVisitante}</span>
                : <span className={styles.vsTxt}>vs</span>
              }
              <span className={styles.matchDate}>
                {partesFecha(p.fecha).larga}{p.hora ? ` · ${p.hora}` : ''}
              </span>
            </div>

            <div className={styles.teamSide}>
              <TeamLogo nombre={p.visitante} />
              <span className={styles.teamNameH}>{nombreVisible(p.visitante)}</span>
            </div>
          </div>

          {p.campo && <p className={styles.campo}>📍 {p.campo}</p>}
        </div>

        {/* ── Body ── */}
        <div className={styles.body}>
          {goleadoras.length > 0 && (
            <section className={styles.section}>
              <h3 className={styles.sectionTitle}>⚽ Goles de Sporttime</h3>
              <div className={styles.golesRow}>
                <div className={styles.golesCol}>{lado === 'local' && golesCol}</div>
                <div className={`${styles.golesCol} ${styles.golesColRight}`}>{lado === 'visitante' && golesCol}</div>
              </div>
            </section>
          )}

          {convocadas.length > 0 && (
            <section className={styles.section}>
              <h3 className={styles.sectionTitle}>Convocadas</h3>
              <div className={styles.squad}>
                {convocadas.map(j => (
                  <PlayerRow key={j.id} j={j} goles={golesPorJugadora[j.id] ?? 0} portera={j.id === p.porteraId} />
                ))}
              </div>
            </section>
          )}

          {goleadoras.length === 0 && convocadas.length === 0 && (
            <p className={styles.emptyMsg}>
              {hecho ? 'Todavía no se han publicado los detalles de este partido.' : 'Este partido aún no se ha jugado.'}
            </p>
          )}
        </div>
      </div>
    </div>
  )
}

function PlayerRow({ j, goles, portera }) {
  return (
    <div className={styles.playerRow}>
      {j.photo
        ? <img src={j.photo} alt={j.name} className={styles.playerPhoto} />
        : <span className={styles.playerPhotoFallback}>{j.name.charAt(0).toUpperCase()}</span>
      }
      <span className={styles.dorsal}>{j.number || '—'}</span>
      <div className={styles.playerInfo}>
        <span className={styles.playerName}>{j.name}</span>
        <span className={styles.playerPos}>{portera ? 'Portera del partido' : j.position}</span>
      </div>
      <span className={styles.playerBadges}>
        {goles > 0 && <span title={`${goles} gol${goles > 1 ? 'es' : ''}`}>{'⚽'.repeat(Math.min(goles, 3))}</span>}
      </span>
    </div>
  )
}

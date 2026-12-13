import { useState } from 'react'
import styles from './CalendarioPage.module.css'
import PartidoModal from '../components/PartidoModal'
import { useCompeticiones } from '../context/CompeticionesContext'
import { nombreVisible, jugado, ladoSporttime, partesFecha } from '../utils/competicion'
import Escudo from '../components/Escudo'

export default function CalendarioPage() {
  const { ligas, partidos, loading } = useCompeticiones()
  const [ligaId, setLigaId]       = useState(null)
  const [jornadaSel, setJornadaSel] = useState(null)
  const [modalPartido, setModalPartido] = useState(null)

  const liga = ligas.find(l => l.id === ligaId) ?? ligas[0]
  const deLiga = partidos.filter(p => p.ligaId === liga?.id)
  const jornadas = [...new Set(deLiga.map(p => p.jornada))].sort((a, b) => a - b)

  // Default to the first jornada with a match still to be played, else the latest one
  const porDefecto = deLiga.find(p => !jugado(p))?.jornada ?? jornadas[jornadas.length - 1]
  const jornada = jornadas.includes(jornadaSel) ? jornadaSel : porDefecto
  const jornadaIdx = jornadas.indexOf(jornada)

  const deJornada     = deLiga.filter(p => p.jornada === jornada)
  const miPartido     = deJornada.find(p => ladoSporttime(p))
  const otrosPartidos = deJornada.filter(p => p !== miPartido)
  const fechaJornada  = deJornada.map(p => p.fecha).filter(Boolean).sort()[0]

  const cambiarLiga = (id) => { setLigaId(id); setJornadaSel(null) }

  return (
    <main className={styles.page}>
      {modalPartido && <PartidoModal partido={modalPartido} onClose={() => setModalPartido(null)} />}

      {/* ── Hero ── */}
      <div className={styles.hero}>
        <div className={`container ${styles.heroInner}`}>
          <span className={styles.heroSup}>Temporada {liga?.temporada ?? '—'}</span>
          <h1 className={styles.heroTitle}>Calendario</h1>
          <p className={styles.heroComp}>{liga?.competicion ?? ''}</p>
          <div className={styles.tabs}>
            {ligas.map(l => (
              <button
                key={l.id}
                className={`${styles.tab} ${l.id === liga?.id ? styles.tabActive : ''}`}
                onClick={() => cambiarLiga(l.id)}
              >
                {l.nombre}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* ── Body ── */}
      <div className={`container ${styles.body}`}>

        {jornadas.length > 0 && (
          <div className={styles.jornadaCard}>
            <button
              className={styles.jornadaBtn}
              disabled={jornadaIdx <= 0}
              onClick={() => setJornadaSel(jornadas[jornadaIdx - 1])}
              aria-label="Jornada anterior"
            >‹</button>
            <div className={styles.jornadaInfo}>
              <span className={styles.jornadaNum}>Jornada {jornada}</span>
              {fechaJornada && <span className={styles.jornadaFecha}>{partesFecha(fechaJornada).larga}</span>}
            </div>
            <button
              className={styles.jornadaBtn}
              disabled={jornadaIdx >= jornadas.length - 1}
              onClick={() => setJornadaSel(jornadas[jornadaIdx + 1])}
              aria-label="Jornada siguiente"
            >›</button>
          </div>
        )}

        {loading && (
          <div className={styles.loading}>
            <div className={styles.spinner} />
            <span>Cargando calendario…</span>
          </div>
        )}

        {!loading && jornadas.length === 0 && (
          <p className={styles.emptyMsg}>Aún no hay partidos publicados para este equipo.</p>
        )}

        {!loading && jornadas.length > 0 && (
          <div className={styles.matchList}>
            {miPartido && (
              <div className={styles.matchFeatured}>
                <span className={styles.featuredLabel}>Nuestro partido</span>
                <MatchCard partido={miPartido} featured onOpen={() => setModalPartido(miPartido)} />
              </div>
            )}

            {otrosPartidos.length > 0 && (
              <div className={styles.otrosWrap}>
                <p className={styles.otrosTitle}>Resto de la jornada</p>
                <div className={styles.otrosGrid}>
                  {otrosPartidos.map(p => <MatchCard key={p.id} partido={p} />)}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </main>
  )
}

function MatchCard({ partido: p, featured = false, onOpen }) {
  const hecho = jugado(p)
  const clickable = !!onOpen
  return (
    <div
      className={`${styles.matchCard} ${featured ? styles.matchCardFeatured : ''} ${clickable ? styles.matchCardClickable : ''}`}
      onClick={onOpen}
      role={clickable ? 'button' : undefined}
      tabIndex={clickable ? 0 : undefined}
      onKeyDown={clickable ? e => e.key === 'Enter' && onOpen() : undefined}
    >
      <div className={styles.matchTeams}>
        <div className={`${styles.team} ${styles.teamHome}`}>
          <Escudo nombre={p.local} className={`${styles.teamAvatar} ${featured ? styles.teamAvatarFeatured : ''}`}>
            {p.local.charAt(0)}
          </Escudo>
          <span className={styles.teamName}>{nombreVisible(p.local)}</span>
        </div>

        <div className={styles.matchCenter}>
          {hecho ? (
            <span className={`${styles.score} ${featured ? styles.scoreFeatured : ''}`}>
              {p.golesLocal} - {p.golesVisitante}
            </span>
          ) : (
            <div className={styles.vsWrap}>
              <span className={styles.vs}>vs</span>
              {p.hora && <span className={styles.hora}>{p.hora}</span>}
            </div>
          )}
        </div>

        <div className={`${styles.team} ${styles.teamAway}`}>
          <Escudo nombre={p.visitante} className={`${styles.teamAvatar} ${featured ? styles.teamAvatarFeatured : ''}`}>
            {p.visitante.charAt(0)}
          </Escudo>
          <span className={styles.teamName}>{nombreVisible(p.visitante)}</span>
        </div>
      </div>

      <div className={styles.matchMeta}>
        {p.fecha && <span className={styles.metaItem}>📅 {partesFecha(p.fecha).larga}{p.hora && !hecho ? ` · ${p.hora}` : ''}</span>}
        {p.campo && <span className={styles.metaItem}>📍 {p.campo}</span>}
        <span className={`${styles.badge} ${hecho ? styles.badgeJugado : styles.badgePendiente}`}>
          {hecho ? 'Jugado' : 'Pendiente'}
        </span>
      </div>
    </div>
  )
}

import { useParams, Link } from 'react-router-dom'
import { useEquipos } from '../context/EquiposContext'
import { useCompeticiones } from '../context/CompeticionesContext'
import { statsPorJugadora } from '../utils/competicion'
import styles from './EquipoDetalle.module.css'
const sublinks = [
  { label: 'calendario completo', to: '/calendario' },
  { label: 'clasificación',       to: '/clasificacion' },
]

const POSITION_ORDER = ['Portera', 'Defensa', 'Centrocampista', 'Delantera', 'Entrenadora']
const POSITION_LABEL = {
  'Entrenadora':     'Cuerpo técnico',
  'Portera':         'Porteras',
  'Defensa':         'Defensas',
  'Centrocampista':  'Centrocampistas',
  'Delantera':       'Delanteras',
}

export default function EquipoDetalle() {
  const { id } = useParams()
  const { equipos, jugadoras, loading } = useEquipos()

  const equipo  = equipos.find(e => e.id === id)
  const players = jugadoras[id] ?? []
  const { partidos } = useCompeticiones()
  const stats = statsPorJugadora(partidos)

  if (!equipo) {
    // still loading: don't flash "not found"
    if (loading || equipos.length === 0) return <main className={styles.page} />
    return (
      <main className={styles.page}>
        <div className="container">
          <p className={styles.notFound}>Equipo no encontrado. <Link to="/equipos">Volver</Link></p>
        </div>
      </main>
    )
  }

  // Group by position preserving order
  const groups = POSITION_ORDER.reduce((acc, pos) => {
    const group = players.filter(p => p.position === pos)
    if (group.length > 0) acc.push({ pos, players: group })
    return acc
  }, [])

  // Players with unknown position go last
  const knownPositions = new Set(POSITION_ORDER)
  const others = players.filter(p => !knownPositions.has(p.position))
  if (others.length > 0) groups.push({ pos: 'Cuerpo técnico', players: others })

  const renderCard = (p) => {
    const isPortera     = p.position?.toLowerCase().includes('portera')
    const isEntrenadora = p.position === 'Entrenadora'
    // Season stats: what was entered by hand before matches were registered + registered matches
    const s = stats.get(p.id)
    const partidosJugados = (p.partidosTemp ?? 0)       + (s?.partidos ?? 0)
    const goles           = (p.golesTemp ?? 0)          + (s?.goles ?? 0)
    const porteriasACero  = (p.porteriasACeroTemp ?? 0) + (s?.porteriasACero ?? 0)
    return p.photo ? (
      <div key={p.id} className={`${styles.card} ${styles.cardWithPhoto}`}>
        <div className={styles.photoArea}>
          <img src={p.photo} className={styles.playerPhoto} alt={p.name} />
          {p.photo2 && (
            <img src={p.photo2} className={`${styles.playerPhoto} ${styles.playerPhotoHover}`} alt="" aria-hidden="true" />
          )}
        </div>
        <div className={styles.photoGradient} />
        {p.number && !isEntrenadora && <span className={styles.dorsalOverlay}>{p.number}</span>}
        <div className={styles.nameArea}>
          <span className={styles.nameFull}>{p.name}</span>
          <span className={styles.posBadge}>{p.position}</span>
        </div>
        {!isEntrenadora && (
          <div className={styles.statsPanel}>
            <div className={styles.statCol}>
              <span className={styles.statLabel}>Partidos</span>
              <span className={styles.statBig}>{partidosJugados}</span>
            </div>
            <div className={styles.statCol}>
              <span className={styles.statLabel}>{isPortera ? 'Portería a cero' : 'Goles'}</span>
              <span className={styles.statBig}>{isPortera ? porteriasACero : goles}</span>
            </div>
          </div>
        )}
      </div>
    ) : (
      <div key={p.id} className={styles.card}>
        <span className={styles.playerName}>{p.name}</span>
        <span className={styles.number}>{p.number}</span>
        <span className={styles.position}>{p.position}</span>
      </div>
    )
  }

  return (
    <main className={styles.page}>
      <div className="container">
        <h1 className={styles.title}>{equipo.name}</h1>

        <nav className={styles.subnav}>
          {sublinks.map(l => (
            <Link key={l.label} to={l.to} className={styles.sublink}>{l.label}</Link>
          ))}
        </nav>

        {equipo.patrocinadores?.length > 0 && (
          <section className={styles.sponsors} aria-label="Patrocinadores del equipo">
            <p className={styles.sponsorsLabel}>Patrocinadores del equipo</p>
            <div className={styles.sponsorsRow}>
              {equipo.patrocinadores.map((p, i) => {
                const logo = <img src={p.logo} alt={p.nombre} className={styles.sponsorImg} loading="lazy" />
                return p.link
                  ? <a key={i} href={p.link} target="_blank" rel="noopener noreferrer" className={styles.sponsor} title={p.nombre}>{logo}</a>
                  : <div key={i} className={styles.sponsor} title={p.nombre}>{logo}</div>
              })}
            </div>
          </section>
        )}

        {players.length === 0 ? (
          <p className={styles.empty}>Plantilla en construcción.</p>
        ) : (
          groups.map(({ pos, players: group }) => (
            <section key={pos} className={styles.posSection}>
              <h2 className={styles.posTitle}>
                {POSITION_LABEL[pos] ?? pos}
              </h2>
              <div className={styles.grid}>
                {group.map(renderCard)}
              </div>
            </section>
          ))
        )}
      </div>
    </main>
  )
}

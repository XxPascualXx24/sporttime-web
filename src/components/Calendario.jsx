import { useLandingConfig } from '../context/LandingConfigContext'
import { useCompeticiones } from '../context/CompeticionesContext'
import { nombreVisible, jugado, ladoSporttime, partesFecha } from '../utils/competicion'
import Escudo from './Escudo'
import styles from './Calendario.module.css'

// Most relevant match per team: the next one still to be played, otherwise the latest played one.
function partidoDestacado(liga, partidos) {
  const nuestros = partidos.filter(p => p.ligaId === liga.id && ladoSporttime(p))
  return nuestros.find(p => !jugado(p)) ?? nuestros.filter(jugado).at(-1) ?? null
}

export default function Calendario() {
  const { config } = useLandingConfig()
  const { ligas, partidos, loading } = useCompeticiones()

  if (loading) return null

  const matches = ligas
    .map(liga => ({ liga, partido: partidoDestacado(liga, partidos) }))
    .filter(m => m.partido)

  return (
    <section id="calendario" className="section section-light" data-header-theme="light">
      <div className="container">
        <h2>Calendario</h2>
        <div className={styles.grid}>
          {matches.length === 0 && (
            <div className={styles.emptyCard}>
              <p>Aún no hay partidos programados para esta temporada.</p>
            </div>
          )}

          {matches.map(({ liga, partido: m }) => {
            const { dia, mes } = partesFecha(m.fecha)
            return (
              <div key={m.id} className={styles.card}>
                <div className={styles.date}>
                  <span className={styles.day}>{dia}</span>
                  <span className={styles.month}>{mes}</span>
                </div>
                <div className={styles.info}>
                  <span className={styles.equipoTag}>{liga.nombre}</span>
                  <p className={styles.teams}>
                    <Escudo nombre={m.local} className={styles.escudo} />
                    {nombreVisible(m.local)} <span className={styles.vs}>{jugado(m) ? `${m.golesLocal}-${m.golesVisitante}` : 'vs'}</span>{' '}
                    <Escudo nombre={m.visitante} className={styles.escudo} />
                    {nombreVisible(m.visitante)}
                  </p>
                  <p className={styles.meta}>
                    {m.campo || 'Campo por confirmar'}{m.hora && !jugado(m) ? ` · ${m.hora} h` : ''}
                  </p>
                </div>
              </div>
            )
          })}

          <div className={styles.featuredCard}>
            <div className={styles.featuredImg}>
              {config.fotoPartido
                ? <img src={config.fotoPartido} alt="Foto partido" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                : <span className={styles.imgLabel}>Foto partido</span>
              }
            </div>
            <span className={styles.featuredLabel}>Próximos partidos</span>
          </div>
        </div>

        <p className={styles.note}>
          Consulta el calendario completo de todos los equipos <a href="/calendario">aquí</a>.
        </p>
      </div>
    </section>
  )
}

import { useState } from 'react'
import { useCompeticiones } from '../context/CompeticionesContext'
import { calcularClasificacion, esSporttime, nombreVisible, jugado } from '../utils/competicion'
import Escudo from '../components/Escudo'
import styles from './Clasificacion.module.css'

export default function Clasificacion() {
  const { ligas, partidos, loading } = useCompeticiones()
  const [ligaId, setLigaId] = useState(null)

  const liga  = ligas.find(l => l.id === ligaId) ?? ligas[0]
  const tabla = liga ? calcularClasificacion(liga, partidos) : []
  const jornada = liga
    ? Math.max(liga.baseJornada ?? 0, ...partidos.filter(p => p.ligaId === liga.id && jugado(p)).map(p => p.jornada))
    : 0

  return (
    <main className={styles.page}>

      {/* ── Hero ── */}
      <div className={styles.hero}>
        <div className={`container ${styles.heroInner}`}>
          <span className={styles.heroSup}>Temporada {liga?.temporada ?? '—'}</span>
          <h1 className={styles.heroTitle}>Clasificación</h1>
          <p className={styles.heroComp}>{liga?.competicion ?? ''}</p>

          <div className={styles.tabs}>
            {ligas.map(l => (
              <button
                key={l.id}
                className={`${styles.tab} ${l.id === liga?.id ? styles.tabActive : ''}`}
                onClick={() => setLigaId(l.id)}
              >
                {l.nombre}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* ── Body ── */}
      <div className={`container ${styles.body}`}>
        {liga && (
          <div className={styles.jornadaCard}>
            <div className={styles.jornadaInfo}>
              <span className={styles.jornadaNum}>Jornada {jornada}</span>
              <span className={styles.jornadaFecha}>Clasificación actualizada</span>
            </div>
          </div>
        )}

        <div className={styles.tableCard}>
          {loading && (
            <div className={styles.loading}>
              <div className={styles.spinner} />
              <span>Cargando clasificación…</span>
            </div>
          )}

          {!loading && !liga && (
            <p className={styles.errorMsg}>La clasificación estará disponible próximamente.</p>
          )}

          {!loading && tabla.length > 0 && (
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
                {tabla.map(row => {
                  const es = esSporttime(row.nombre)
                  return (
                    <tr key={row.nombre} className={`${styles.row} ${es ? styles.rowSporttime : ''}`}>
                      <td className={styles.tdPos}>
                        <span className={styles.posNum}>{row.pos}</span>
                      </td>
                      <td className={styles.tdEquipo}>
                        <Escudo nombre={row.nombre} className={`${styles.avatar} ${es ? styles.avatarSporttime : ''}`}>
                          {row.nombre.charAt(0)}
                        </Escudo>
                        <span className={styles.equipoNombre}>{nombreVisible(row.nombre)}</span>
                      </td>
                      <td className={styles.td}>{row.pj}</td>
                      <td className={styles.td}>{row.g}</td>
                      <td className={styles.td}>{row.e}</td>
                      <td className={styles.td}>{row.p}</td>
                      <td className={styles.td}>{row.gf}</td>
                      <td className={styles.td}>{row.gc}</td>
                      <td className={`${styles.td} ${styles.tdPts}`}>{row.pts}</td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </main>
  )
}

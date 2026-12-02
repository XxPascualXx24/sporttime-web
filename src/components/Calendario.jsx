import { useState, useEffect } from 'react'
import { useLandingConfig } from '../context/LandingConfigContext'
import styles from './Calendario.module.css'

const EQUIPOS = [
  { nombre: 'Primer Equipo', codEquipo: '900768378' },
  { nombre: 'Juvenil',       codEquipo: '901135309' },
  { nombre: 'Cadete',        codEquipo: '29887551'  },
  { nombre: 'Infantil',      codEquipo: '28409029'  },
  { nombre: 'Alevín',        codEquipo: '901124018' },
]

const API = (params) => '/api/ffcv?' + new URLSearchParams(params).toString()
const MESES = ['', 'ENE', 'FEB', 'MAR', 'ABR', 'MAY', 'JUN', 'JUL', 'AGO', 'SEP', 'OCT', 'NOV', 'DIC']

// Finds the most relevant match for a team: the next upcoming one if the
// season is live, otherwise the most recently played one.
async function fetchTeamMatch(equipo) {
  try {
    const temporadas = await fetch(API({ tipo: 'temporadas', codequipo: equipo.codEquipo })).then(r => r.json())
    const actual = temporadas.temporadas?.[0]
    if (!actual) return null

    const jornadasData = await fetch(API({ tipo: 'jornadas', cod_grupo: actual.codGrupo })).then(r => r.json())
    const jornadas = jornadasData.jornadas ?? []

    const hoy = new Date()
    const conFecha = jornadas
      .map(j => {
        const [d, m, a] = (j.fecha_jornada ?? '').split('-')
        return { ...j, _fecha: new Date(`${a}-${m}-${d}`) }
      })
      .filter(j => !isNaN(j._fecha))

    const futuras = conFecha.filter(j => j._fecha >= hoy).sort((a, b) => a._fecha - b._fecha)
    const pasadas = conFecha.filter(j => j._fecha < hoy).sort((a, b) => b._fecha - a._fecha)
    const jornada = futuras[0] ?? pasadas[0]
    if (!jornada) return null

    const partidosData = await fetch(API({
      tipo:               'partidos',
      cod_temporada:      actual.codTemporada,
      cod_competicion:    actual.codCompeticion,
      cod_grupo:          actual.codGrupo,
      cod_jornada:        jornada.codjornada,
      grupo_nombre:       actual.grupoNombre,
      competicion_nombre: actual.competicion,
    })).then(r => r.json())

    const partido = (partidosData.partidos ?? [])
      .find(p => p.codLocal === equipo.codEquipo || p.codVisit === equipo.codEquipo)

    return partido ? { ...partido, equipoNombre: equipo.nombre } : null
  } catch {
    return null
  }
}

export default function Calendario() {
  const { config } = useLandingConfig()
  const [matches, setMatches] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let cancelled = false

    Promise.all(EQUIPOS.map(fetchTeamMatch)).then(results => {
      if (cancelled) return
      setMatches(results.filter(Boolean))
      setLoading(false)
    })

    return () => { cancelled = true }
  }, [])

  if (loading) return null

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

          {matches.map(m => {
            const [d, mo] = (m.fecha ?? '').split('/')
            return (
              <div key={m.codActa} className={styles.card}>
                <div className={styles.date}>
                  <span className={styles.day}>{d ?? '—'}</span>
                  <span className={styles.month}>{MESES[parseInt(mo)] ?? ''}</span>
                </div>
                <div className={styles.info}>
                  <span className={styles.equipoTag}>{m.equipoNombre}</span>
                  <p className={styles.teams}>
                    {m.local} <span className={styles.vs}>vs</span> {m.visitante}
                  </p>
                  <p className={styles.meta}>
                    {m.campo ?? 'Por confirmar'}{m.hora ? ` · ${m.hora} h` : ''}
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

import { useState, useRef } from 'react'
import { useCompeticiones } from '../context/CompeticionesContext'
import { useEquipos } from '../context/EquiposContext'
import { esSporttime, nombreVisible, jugado, ladoSporttime, partesFecha, claveClub } from '../utils/competicion'
import ImageUpload from './ImageUpload'
import { leerPdfFFCV } from '../utils/pdfFFCV'
import { ligaDelPdf, planPartidos, planClasificacion } from '../utils/importacionFFCV'
import seedLigas from '../data/ligas-2026-2027.json'
import styles from './AdminCompeticiones.module.css'

const STATS = ['pts', 'pj', 'g', 'e', 'p', 'gf', 'gc']

const partidoVacio = (jornada) => ({
  jornada, fecha: '', hora: '', campo: '', local: '', visitante: '',
  golesLocal: '', golesVisitante: '', convocadas: [], goleadoras: [], porteraId: '',
})

const aNumero = v => (v === '' || v === null || v === undefined ? null : Number.parseInt(v, 10))

export default function AdminCompeticiones() {
  const { ligas, partidos, loading, importarLigas, updateLiga, addPartido, updatePartido, deletePartido, importarPartidos } = useCompeticiones()
  const [ligaId, setLigaId]   = useState(null)
  const [jornadaSel, setJornadaSel] = useState(null)
  const [seccion, setSeccion] = useState('partidos')
  const [importing, setImporting] = useState(false)

  const liga = ligas.find(l => l.id === ligaId) ?? ligas[0]
  const cambiarLiga = (id) => { setLigaId(id); setJornadaSel(null) }

  if (loading) return <div className={styles.page}><p className={styles.muted}>Cargando…</p></div>

  if (ligas.length === 0) {
    const handleImport = async () => {
      setImporting(true)
      try { await importarLigas(seedLigas) } finally { setImporting(false) }
    }
    return (
      <div className={styles.page}>
        <h1 className={styles.title}>Ligas y partidos</h1>
        <div className={styles.emptyCard}>
          <p>Todavía no hay ninguna liga cargada.</p>
          <p className={styles.muted}>
            Se cargarán las {seedLigas.length} ligas de la temporada {seedLigas[0].temporada} con sus equipos y la
            clasificación de la jornada {seedLigas[0].baseJornada} como punto de partida.
          </p>
          <button className={styles.btnPink} onClick={handleImport} disabled={importing}>
            {importing ? 'Cargando…' : 'Cargar ligas y clasificaciones'}
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className={styles.page}>
      <div className={styles.topBar}>
        <div>
          <h1 className={styles.title}>Ligas y partidos</h1>
          <p className={styles.sub}>{liga.competicion} · Temporada {liga.temporada}</p>
        </div>
      </div>

      <ImportarPdf
        ligas={ligas}
        partidos={partidos}
        onLiga={(id, tipo, jornada) => {
          setLigaId(id)
          setSeccion(tipo === 'clasificacion' ? 'clasificacion' : 'partidos')
          setJornadaSel(tipo === 'partidos' ? jornada : null)
        }}
        importarPartidos={importarPartidos}
        updateLiga={updateLiga}
      />

      <div className={styles.tabs}>
        {ligas.map(l => (
          <button
            key={l.id}
            className={`${styles.tab} ${l.id === liga.id ? styles.tabActive : ''}`}
            onClick={() => cambiarLiga(l.id)}
          >
            {l.nombre}
          </button>
        ))}
      </div>

      <div className={styles.subTabs}>
        <button className={`${styles.subTab} ${seccion === 'partidos' ? styles.subTabActive : ''}`} onClick={() => setSeccion('partidos')}>
          Partidos
        </button>
        <button className={`${styles.subTab} ${seccion === 'clasificacion' ? styles.subTabActive : ''}`} onClick={() => setSeccion('clasificacion')}>
          Clasificación de partida
        </button>
        <button className={`${styles.subTab} ${seccion === 'escudos' ? styles.subTabActive : ''}`} onClick={() => setSeccion('escudos')}>
          Escudos
        </button>
      </div>

      {seccion === 'escudos' ? <Escudos liga={liga} partidos={partidos.filter(p => p.ligaId === liga.id)} />
        : seccion === 'partidos'
        ? <Partidos
            key={liga.id}
            liga={liga}
            partidos={partidos.filter(p => p.ligaId === liga.id)}
            jornadaSel={jornadaSel}
            setJornadaSel={setJornadaSel}
            addPartido={addPartido}
            updatePartido={updatePartido}
            deletePartido={deletePartido}
          />
        : <ClasificacionBase key={`${liga.id}:${liga.baseJornada}`} liga={liga} updateLiga={updateLiga} />
      }
    </div>
  )
}

/* ── Escudos de los equipos ─────────────────────────────── */

// One crest per club: uploading it here shows it in every league the club plays in
function Escudos({ liga, partidos }) {
  const { escudoDe, setEscudo } = useCompeticiones()
  // teams in the standings + any imported under another name (e.g. a team that withdrew)
  const nombres = [...new Set([
    ...(liga.equipos ?? []).map(e => e.nombre),
    ...partidos.flatMap(p => [p.local, p.visitante]),
  ])].filter(n => !esSporttime(n))
  const porClub = new Map()
  for (const n of nombres) if (!porClub.has(claveClub(n))) porClub.set(claveClub(n), n)
  const clubes = [...porClub.values()].sort((a, b) => a.localeCompare(b, 'es'))
  const conEscudo = clubes.filter(n => escudoDe(n)).length

  return (
    <div>
      <p className={styles.hint}>
        {conEscudo} de {clubes.length} equipos de esta liga tienen escudo. Cada escudo se sube una sola vez:
        si el club juega en otras categorías, sale también allí. El de Sporttime se pone solo.
        Mejor en PNG con fondo transparente.
      </p>
      <div className={styles.escudosGrid}>
        {clubes.map(n => (
          <div key={n} className={styles.escudoCard}>
            <ImageUpload
              label={null}
              value={escudoDe(n)}
              onChange={url => setEscudo(n, url)}
              storagePath={`escudos/${claveClub(n)}`}
              aspect="1/1"
            />
            <span className={styles.escudoNombre}>{nombreVisible(n)}</span>
          </div>
        ))}
      </div>
    </div>
  )
}

/* ── Importar PDF de la FFCV ────────────────────────────── */

const ESTADOS = {
  nuevo:       { texto: 'Nuevo',         resumen: 'nuevos',         clase: 'badgeOk' },
  actualizar:  { texto: 'Se actualiza',  resumen: 'se actualizan',  clase: 'badgePend' },
  igual:       { texto: 'Sin cambios',   resumen: 'sin cambios',    clase: 'badgeMuted' },
  desconocido: { texto: 'No se importa', resumen: 'no se importan', clase: 'badgeError' },
}

function ImportarPdf({ ligas, partidos, onLiga, importarPartidos, updateLiga }) {
  const inputRef = useRef()
  const [estado, setEstado] = useState(null) // { leyendo } | { error } | { pdf, liga } | { hecho }
  const [guardando, setGuardando] = useState(false)
  // answers for team names in the PDF that don't match the league: { 'name in PDF': 'league name' }
  const [respuestas, setRespuestas] = useState({})

  const ligaConAlias = estado?.liga && { ...estado.liga, alias: { ...estado.liga.alias, ...respuestas } }
  const plan = !estado?.pdf ? null
    : estado.pdf.tipo === 'partidos' ? planPartidos(ligaConAlias, partidos, estado.pdf)
    : planClasificacion(ligaConAlias, partidos, estado.pdf)
  const desconocidos = estado?.pdf?.tipo === 'partidos'
    ? [...new Set(plan.filter(f => f.estado === 'desconocido').flatMap(f => f.desconocidos))]
    : []

  const elegir = async (e) => {
    const file = e.target.files[0]
    e.target.value = ''
    if (!file) return
    setEstado({ leyendo: file.name })
    setRespuestas({})
    try {
      const pdf = await leerPdfFFCV(file)
      const liga = ligaDelPdf(ligas, pdf)
      if (!liga) {
        setEstado({ error: `Este PDF es de «${pdf.competicion}», que no coincide con ninguna de las ligas cargadas.` })
        return
      }
      onLiga(liga.id, pdf.tipo, pdf.jornada)
      setEstado({ pdf, liga })
    } catch (err) {
      setEstado({ error: err.message || 'No se ha podido leer el PDF.' })
    }
  }

  const confirmar = async () => {
    const { pdf, liga } = estado
    setGuardando(true)
    try {
      // remember the answers, so the next PDFs of this league match on their own
      if (Object.keys(respuestas).length) await updateLiga(liga.id, { alias: ligaConAlias.alias })
      if (pdf.tipo === 'partidos') {
        const crear = plan.filter(f => f.estado === 'nuevo').map(f => f.partido)
        const actualizar = plan.filter(f => f.estado === 'actualizar').map(({ id, cambios }) => ({ id, cambios }))
        await importarPartidos({ crear, actualizar })
        setEstado({ hecho: `Jornada ${pdf.jornada} de ${liga.nombre}: ${crear.length} partidos nuevos y ${actualizar.length} actualizados.` })
      } else {
        await updateLiga(liga.id, plan.cambios)
        setEstado({ hecho: `Clasificación de ${liga.nombre} actualizada a la jornada ${pdf.jornada}.` })
      }
    } catch {
      setEstado(s => ({ ...s, errorGuardar: 'No se ha podido guardar. Comprueba que has iniciado sesión y vuelve a intentarlo.' }))
    } finally {
      setGuardando(false)
    }
  }

  const { pdf, liga } = estado ?? {}
  const NUEVO = '__tal_cual__' // answer: keep the PDF's name (a team that isn't in the standings)

  return (
    <div className={styles.importBox}>
      <div className={styles.importHead}>
        <div>
          <p className={styles.blockTitle}>Importar PDF de la FFCV</p>
          <p className={styles.muted}>Sube el PDF de partidos de una jornada o el de la clasificación. La liga se detecta sola.</p>
        </div>
        <button className={styles.btnPink} onClick={() => inputRef.current.click()} disabled={!!estado?.leyendo || guardando}>
          {estado?.leyendo ? 'Leyendo…' : 'Elegir PDF'}
        </button>
        <input ref={inputRef} type="file" accept="application/pdf,.pdf" onChange={elegir} hidden />
      </div>

      {estado?.error && <p className={styles.error}>{estado.error}</p>}
      {estado?.hecho && <p className={styles.countOk}>✓ {estado.hecho}</p>}

      {plan && pdf.tipo === 'partidos' && (
        <div className={styles.importPreview}>
          <p className={styles.blockTitle}>
            {liga.nombre} · Jornada {pdf.jornada}
            <span className={styles.muted}>
              {' '}· {['nuevo', 'actualizar', 'igual', 'desconocido']
                .map(k => [k, plan.filter(f => f.estado === k).length])
                .filter(([, n]) => n)
                .map(([k, n]) => `${n} ${ESTADOS[k].resumen}`)
                .join(' · ')}
            </span>
          </p>

          {desconocidos.length > 0 && (
            <div className={styles.aviso}>
              <p className={styles.blockTitle}>Hay {desconocidos.length === 1 ? 'un equipo' : `${desconocidos.length} equipos`} con un nombre distinto al de la clasificación</p>
              <p className={styles.muted}>Di qué equipo es. Se recordará para los próximos PDF de esta liga.</p>
              {desconocidos.map(n => (
                <label key={n} className={styles.aliasRow}>
                  <span>«{n}» es…</span>
                  <select
                    className={styles.input}
                    value=""
                    onChange={e => setRespuestas(r => ({ ...r, [n]: e.target.value === NUEVO ? n : e.target.value }))}
                  >
                    <option value="">Elige un equipo…</option>
                    {(liga.equipos ?? []).map(e => <option key={e.nombre} value={e.nombre}>{nombreVisible(e.nombre)}</option>)}
                    <option value={NUEVO}>Un equipo que no sale en la clasificación (p. ej. se retiró): importar con este nombre</option>
                  </select>
                </label>
              ))}
            </div>
          )}

          {plan.map((f, i) => (
            <div key={i} className={styles.importRow}>
              <span className={styles[ESTADOS[f.estado].clase]}>{ESTADOS[f.estado].texto}</span>
              <span className={styles.rowFecha}>{partesFecha(f.fila.fecha).larga}{f.fila.hora ? ` · ${f.fila.hora}` : ''}</span>
              <span className={styles.rowTeams}>
                {nombreVisible(f.fila.local)}
                <strong className={styles.rowScore}>{f.fila.golesLocal !== null ? `${f.fila.golesLocal} - ${f.fila.golesVisitante}` : 'vs'}</strong>
                {nombreVisible(f.fila.visitante)}
              </span>
              {f.estado === 'desconocido' && (
                <span className={styles.error}>Elige arriba qué equipo es: {f.desconocidos.join(', ')}</span>
              )}
            </div>
          ))}
        </div>
      )}

      {plan && pdf.tipo === 'clasificacion' && (
        <div className={styles.importPreview}>
          <p className={styles.blockTitle}>
            {liga.nombre} · Clasificación de la jornada {pdf.jornada}
            <span className={styles.muted}> · {pdf.equipos.length} equipos. Sustituye a la clasificación de partida actual (jornada {liga.baseJornada}).</span>
          </p>
          {plan.desaparecen.length > 0 && (
            <p className={styles.error}>
              Estos equipos ya no salen en el PDF pero tienen partidos registrados, que dejarían de contar: {plan.desaparecen.join(', ')}
            </p>
          )}
          <ol className={styles.importList}>
            {pdf.equipos.map(e => <li key={e.nombre}>{nombreVisible(e.nombre)} — {e.base.pts} pts</li>)}
          </ol>
        </div>
      )}

      {plan && (
        <>
          {estado.errorGuardar && <p className={styles.error}>{estado.errorGuardar}</p>}
          <div className={styles.btns}>
            <button
              className={styles.btnPink}
              onClick={confirmar}
              disabled={guardando || (pdf.tipo === 'partidos' && !plan.some(f => f.estado === 'nuevo' || f.estado === 'actualizar'))}
            >
              {guardando ? 'Guardando…' : pdf.tipo === 'partidos' ? 'Importar partidos' : 'Actualizar clasificación'}
            </button>
            <button className={styles.btnGhost} onClick={() => setEstado(null)} disabled={guardando}>Cancelar</button>
          </div>
        </>
      )}
    </div>
  )
}

/* ── Partidos ───────────────────────────────────────────── */

function Partidos({ liga, partidos, jornadaSel, setJornadaSel, addPartido, updatePartido, deletePartido }) {
  const [editando, setEditando] = useState(null) // 'nuevo' | partido id | null

  const siguienteJornada = Math.max(liga.baseJornada ?? 0, ...partidos.map(p => p.jornada ?? 0)) + 1
  const jornadas = [...new Set(partidos.map(p => p.jornada))].sort((a, b) => a - b)
  const pendientes = new Set(partidos.filter(p => !jugado(p)).map(p => p.jornada))

  // Default: the first jornada with a match still to be played, else the latest one
  const jornada = jornadas.includes(jornadaSel) ? jornadaSel : (jornadas.find(j => pendientes.has(j)) ?? jornadas.at(-1))
  const idx = jornadas.indexOf(jornada)
  const deJornada = partidos.filter(p => p.jornada === jornada)
  const pendientesJornada = deJornada.filter(p => !jugado(p)).length
  const fechaJornada = deJornada.map(p => p.fecha).filter(Boolean).sort()[0]
  const ir = (j) => { setEditando(null); setJornadaSel(j) }

  const guardar = async (form) => {
    const data = {
      ligaId: liga.id,
      jornada: aNumero(form.jornada),
      fecha: form.fecha,
      hora: form.hora,
      campo: form.campo.trim(),
      local: form.local,
      visitante: form.visitante,
      golesLocal: aNumero(form.golesLocal),
      golesVisitante: aNumero(form.golesVisitante),
      convocadas: form.convocadas,
      goleadoras: form.goleadoras
        .filter(g => g.jugadoraId)
        .map(g => ({ jugadoraId: g.jugadoraId, minuto: aNumero(g.minuto) })),
      porteraId: form.porteraId || null,
    }
    if (editando === 'nuevo') await addPartido(data)
    else await updatePartido(editando, data)
    setEditando(null)
    setJornadaSel(data.jornada) // show the jornada the match was saved in
  }

  const borrar = async (p) => {
    if (window.confirm(`¿Eliminar el partido ${nombreVisible(p.local)} - ${nombreVisible(p.visitante)} (jornada ${p.jornada})?`)) {
      await deletePartido(p.id)
    }
  }

  return (
    <div>
      <p className={styles.hint}>
        Los resultados de la jornada {(liga.baseJornada ?? 0) + 1} en adelante se suman automáticamente a la
        clasificación. En los partidos de Sporttime, marca las convocadas, la portera y las goleadoras para que
        se actualicen las estadísticas de cada jugadora.
      </p>

      {editando === 'nuevo'
        ? <PartidoForm liga={liga} inicial={partidoVacio(jornada ?? siguienteJornada)} onSave={guardar} onCancel={() => setEditando(null)} />
        : <button className={styles.btnAdd} onClick={() => setEditando('nuevo')}>+ Añadir partido</button>
      }

      {jornadas.length === 0 && editando !== 'nuevo' && (
        <p className={styles.empty}>Aún no hay partidos registrados en esta liga.</p>
      )}

      {jornadas.length > 0 && (
        <>
          <div className={styles.jornadaNav}>
            <button className={styles.navBtn} onClick={() => ir(jornadas[idx - 1])} disabled={idx <= 0} aria-label="Jornada anterior">‹</button>
            <div className={styles.navInfo}>
              <strong>Jornada {jornada}</strong>
              <span>
                {fechaJornada ? `${partesFecha(fechaJornada).larga} · ` : ''}
                {deJornada.length} partido{deJornada.length !== 1 ? 's' : ''}
                {pendientesJornada > 0 ? ` · ${pendientesJornada} pendiente${pendientesJornada !== 1 ? 's' : ''}` : ''}
              </span>
            </div>
            <button className={styles.navBtn} onClick={() => ir(jornadas[idx + 1])} disabled={idx >= jornadas.length - 1} aria-label="Jornada siguiente">›</button>
          </div>

          <div className={styles.jornadaPills} role="tablist" aria-label="Jornadas">
            {jornadas.map(j => (
              <button
                key={j}
                role="tab"
                aria-selected={j === jornada}
                title={pendientes.has(j) ? `Jornada ${j}: con partidos pendientes` : `Jornada ${j}`}
                className={`${styles.pill} ${j === jornada ? styles.pillActive : ''} ${pendientes.has(j) ? styles.pillPend : ''}`}
                onClick={() => ir(j)}
              >
                {j}
              </button>
            ))}
          </div>

          {deJornada.map(p => editando === p.id
            ? <PartidoForm
                key={p.id}
                liga={liga}
                inicial={{
                  ...partidoVacio(p.jornada), ...p,
                  golesLocal: p.golesLocal ?? '', golesVisitante: p.golesVisitante ?? '',
                  porteraId: p.porteraId ?? '',
                  goleadoras: (p.goleadoras ?? []).map(g => ({ ...g, minuto: g.minuto ?? '' })),
                }}
                onSave={guardar}
                onCancel={() => setEditando(null)}
              />
            : <PartidoRow key={p.id} p={p} onEdit={() => setEditando(p.id)} onDelete={() => borrar(p)} />
          )}
        </>
      )}
    </div>
  )
}

function PartidoRow({ p, onEdit, onDelete }) {
  const nuestro = !!ladoSporttime(p)
  return (
    <div className={`${styles.row} ${nuestro ? styles.rowNuestro : ''}`}>
      <span className={styles.rowFecha}>
        {partesFecha(p.fecha).larga}{p.hora ? ` · ${p.hora}` : ''}
      </span>
      <span className={styles.rowTeams}>
        {nombreVisible(p.local)}
        <strong className={styles.rowScore}>
          {jugado(p) ? `${p.golesLocal} - ${p.golesVisitante}` : 'vs'}
        </strong>
        {nombreVisible(p.visitante)}
      </span>
      <span className={jugado(p) ? styles.badgeOk : styles.badgePend}>{jugado(p) ? 'Jugado' : 'Pendiente'}</span>
      <span className={styles.actions}>
        <button className={styles.btnEdit} onClick={onEdit}>Editar</button>
        <button className={styles.btnDel} onClick={onDelete}>Eliminar</button>
      </span>
    </div>
  )
}

function PartidoForm({ liga, inicial, onSave, onCancel }) {
  const { equipos: clubEquipos, jugadoras } = useEquipos()
  const [form, setForm]     = useState(inicial)
  const [saving, setSaving] = useState(false)
  const [error, setError]   = useState('')
  const [tabEquipo, setTabEquipo] = useState(liga.equipoId)

  const set = (k, v) => setForm(f => ({ ...f, [k]: v }))
  const equipos = [...new Set([...(liga.equipos ?? []).map(e => e.nombre), inicial.local, inicial.visitante].filter(Boolean))]
  const lado = ladoSporttime(form)

  // Players can be called up from any club team (e.g. a cadete playing with the juvenil)
  const plantillaDe = id => (jugadoras[id] ?? []).filter(j => j.position !== 'Entrenadora')
  const porId = new Map(clubEquipos.flatMap(e => plantillaDe(e.id).map(j => [j.id, { ...j, equipo: e }])))
  const nombreDe = id => {
    const j = porId.get(id)
    if (!j) return '—'
    return j.equipoId === liga.equipoId ? j.name : `${j.name} (${j.equipo.name})`
  }
  // own team first, then the rest in club order
  const tabs = [...clubEquipos].sort((a, b) => (b.id === liga.equipoId) - (a.id === liga.equipoId))
  const plantilla = plantillaDe(tabEquipo)
  const convocadasDe = id => form.convocadas.filter(c => porId.get(c)?.equipoId === id).length

  // scorers: own squad + anyone called up (+ any already saved), grouped by team
  const idsGoleadoras = new Set([
    ...plantillaDe(liga.equipoId).map(j => j.id),
    ...form.convocadas,
    ...form.goleadoras.map(g => g.jugadoraId).filter(Boolean),
  ])
  const gruposGoleadoras = tabs
    .map(e => ({ equipo: e, jugadoras: plantillaDe(e.id).filter(j => idsGoleadoras.has(j.id)) }))
    .filter(g => g.jugadoras.length)

  const golesSporttime = lado === 'local' ? aNumero(form.golesLocal) : lado === 'visitante' ? aNumero(form.golesVisitante) : null

  const toggleConvocada = (id) => {
    setForm(f => {
      const convocadas = f.convocadas.includes(id) ? f.convocadas.filter(x => x !== id) : [...f.convocadas, id]
      return { ...f, convocadas, porteraId: convocadas.includes(f.porteraId) ? f.porteraId : '' }
    })
  }

  const setGol = (i, k, v) => setForm(f => ({ ...f, goleadoras: f.goleadoras.map((g, j) => (j === i ? { ...g, [k]: v } : g)) }))
  const addGol = () => setForm(f => ({ ...f, goleadoras: [...f.goleadoras, { jugadoraId: '', minuto: '' }] }))
  const removeGol = (i) => setForm(f => ({ ...f, goleadoras: f.goleadoras.filter((_, j) => j !== i) }))

  const submit = async (e) => {
    e.preventDefault()
    if (form.local === form.visitante) return setError('El equipo local y el visitante no pueden ser el mismo.')
    if ((form.golesLocal === '') !== (form.golesVisitante === '')) {
      return setError('Pon el resultado de los dos equipos, o deja los dos vacíos si aún no se ha jugado.')
    }
    setError('')
    setSaving(true)
    try { await onSave(form) } finally { setSaving(false) }
  }

  return (
    <form onSubmit={submit} className={styles.form}>
      <div className={styles.formGrid}>
        <label className={styles.label}>Jornada
          <input className={styles.input} type="number" min="1" value={form.jornada} onChange={e => set('jornada', e.target.value)} required />
        </label>
        <label className={styles.label}>Fecha
          <input className={styles.input} type="date" value={form.fecha} onChange={e => set('fecha', e.target.value)} />
        </label>
        <label className={styles.label}>Hora
          <input className={styles.input} type="time" value={form.hora} onChange={e => set('hora', e.target.value)} />
        </label>
        <label className={styles.label}>Campo
          <input className={styles.input} type="text" placeholder="Ej. Camp Municipal de Vila-real" value={form.campo} onChange={e => set('campo', e.target.value)} />
        </label>
      </div>

      <div className={styles.marcador}>
        <label className={styles.label}>Local
          <select className={styles.input} value={form.local} onChange={e => set('local', e.target.value)} required>
            <option value="">Elige equipo…</option>
            {equipos.map(n => <option key={n} value={n}>{nombreVisible(n)}</option>)}
          </select>
        </label>
        <input className={`${styles.input} ${styles.gol}`} type="number" min="0" placeholder="–" aria-label="Goles local" value={form.golesLocal} onChange={e => set('golesLocal', e.target.value)} />
        <span className={styles.guion}>-</span>
        <input className={`${styles.input} ${styles.gol}`} type="number" min="0" placeholder="–" aria-label="Goles visitante" value={form.golesVisitante} onChange={e => set('golesVisitante', e.target.value)} />
        <label className={styles.label}>Visitante
          <select className={styles.input} value={form.visitante} onChange={e => set('visitante', e.target.value)} required>
            <option value="">Elige equipo…</option>
            {equipos.map(n => <option key={n} value={n}>{nombreVisible(n)}</option>)}
          </select>
        </label>
      </div>
      <p className={styles.hint}>Deja el resultado vacío mientras el partido no se haya jugado.</p>

      {lado && (
        <div className={styles.sporttimeBlock}>
          <p className={styles.blockTitle}>
            Convocadas <span className={styles.optional}>· {form.convocadas.length} elegidas. Puedes subir jugadoras de otros equipos desde sus pestañas.</span>
          </p>
          <div className={styles.equipoTabs}>
            {tabs.map(e => {
              const n = convocadasDe(e.id)
              return (
                <button
                  key={e.id}
                  type="button"
                  className={`${styles.equipoTab} ${tabEquipo === e.id ? styles.equipoTabActive : ''}`}
                  onClick={() => setTabEquipo(e.id)}
                >
                  {e.name}{n > 0 && <span className={styles.equipoTabCount}>{n}</span>}
                </button>
              )
            })}
          </div>
          {plantilla.length === 0
            ? <p className={styles.muted}>Este equipo no tiene jugadoras dadas de alta en Equipos.</p>
            : (
              <div className={styles.convocadas}>
                {plantilla.map(j => (
                  <label key={j.id} className={styles.check}>
                    <input type="checkbox" checked={form.convocadas.includes(j.id)} onChange={() => toggleConvocada(j.id)} />
                    <span>{j.number ? `${j.number}. ` : ''}{j.name}</span>
                  </label>
                ))}
              </div>
            )}

          {form.convocadas.length > 0 && (
            <div className={styles.chips}>
              {[...form.convocadas]
                .sort((a, b) => tabs.findIndex(e => e.id === porId.get(a)?.equipoId) - tabs.findIndex(e => e.id === porId.get(b)?.equipoId))
                .map(id => (
                  <span key={id} className={`${styles.chip} ${porId.get(id)?.equipoId !== liga.equipoId ? styles.chipOtro : ''}`}>
                    {nombreDe(id)}
                    <button type="button" aria-label={`Quitar ${nombreDe(id)}`} onClick={() => toggleConvocada(id)}>×</button>
                  </span>
                ))}
            </div>
          )}

          <label className={styles.label}>Portera del partido <span className={styles.optional}>(cuenta la portería a cero si el rival no marca)</span>
            <select className={styles.input} value={form.porteraId} onChange={e => set('porteraId', e.target.value)}>
              <option value="">Sin indicar</option>
              {form.convocadas.map(id => <option key={id} value={id}>{nombreDe(id)}</option>)}
            </select>
          </label>

          <p className={styles.blockTitle}>
            Goleadoras
            {golesSporttime !== null && (
              <span className={form.goleadoras.length === golesSporttime ? styles.countOk : styles.countWarn}>
                {' '}· {form.goleadoras.length} de {golesSporttime} goles registrados
              </span>
            )}
          </p>
          {form.goleadoras.map((g, i) => (
            <div key={i} className={styles.golRow}>
              <select className={styles.input} value={g.jugadoraId} onChange={e => setGol(i, 'jugadoraId', e.target.value)}>
                <option value="">Elige jugadora…</option>
                {gruposGoleadoras.map(({ equipo, jugadoras: js }) => (
                  <optgroup key={equipo.id} label={equipo.name}>
                    {js.map(j => <option key={j.id} value={j.id}>{j.name}</option>)}
                  </optgroup>
                ))}
              </select>
              <input className={`${styles.input} ${styles.minuto}`} type="number" min="0" max="130" placeholder="Min." value={g.minuto} onChange={e => setGol(i, 'minuto', e.target.value)} />
              <button type="button" className={styles.btnDel} onClick={() => removeGol(i)}>Quitar</button>
            </div>
          ))}
          <button type="button" className={styles.btnGhost} onClick={addGol}>+ Añadir gol</button>

          {golesSporttime === null && (form.convocadas.length > 0 || form.goleadoras.length > 0) && (
            <p className={styles.aviso}>
              Este partido aún no tiene resultado. Las convocadas, los goles y la portería a cero
              no se sumarán a las fichas de las jugadoras hasta que pongas el marcador.
            </p>
          )}
        </div>
      )}

      {error && <p className={styles.error}>{error}</p>}
      <div className={styles.btns}>
        <button type="submit" className={styles.btnPink} disabled={saving}>{saving ? 'Guardando…' : 'Guardar partido'}</button>
        <button type="button" className={styles.btnGhost} onClick={onCancel}>Cancelar</button>
      </div>
    </form>
  )
}

/* ── Clasificación de partida ───────────────────────────── */

function ClasificacionBase({ liga, updateLiga }) {
  const [baseJornada, setBaseJornada] = useState(liga.baseJornada ?? 0)
  const [filas, setFilas] = useState(() => (liga.equipos ?? []).map(e => ({ nombre: e.nombre, ...e.base })))
  const [saving, setSaving] = useState(false)
  const [saved, setSaved]   = useState(false)

  const setCelda = (i, k, v) => { setSaved(false); setFilas(fs => fs.map((f, j) => (j === i ? { ...f, [k]: v } : f))) }
  const addFila = () => { setSaved(false); setFilas(fs => [...fs, { nombre: '', pts: 0, pj: 0, g: 0, e: 0, p: 0, gf: 0, gc: 0 }]) }
  const removeFila = (i) => {
    if (window.confirm(`¿Quitar "${filas[i].nombre || 'este equipo'}" de la liga?`)) {
      setSaved(false)
      setFilas(fs => fs.filter((_, j) => j !== i))
    }
  }

  const guardar = async () => {
    setSaving(true)
    try {
      await updateLiga(liga.id, {
        baseJornada: Number.parseInt(baseJornada, 10) || 0,
        equipos: filas
          .filter(f => f.nombre.trim())
          .map(({ nombre, ...stats }) => ({
            nombre: nombre.trim(),
            base: Object.fromEntries(STATS.map(k => [k, Number.parseInt(stats[k], 10) || 0])),
          })),
      })
      setSaved(true)
    } finally {
      setSaving(false)
    }
  }

  return (
    <div>
      <p className={styles.hint}>
        Esta es la clasificación desde la que se empieza a contar. La de la web es esta tabla más los resultados de los
        partidos registrados a partir de la jornada indicada. Si cambias el nombre de un equipo aquí, cámbialo también
        en sus partidos.
      </p>

      <label className={`${styles.label} ${styles.baseJornada}`}>
        Clasificación actualizada a la jornada
        <input className={styles.input} type="number" min="0" value={baseJornada} onChange={e => { setSaved(false); setBaseJornada(e.target.value) }} />
      </label>

      <div className={styles.tableWrap}>
        <table className={styles.table}>
          <thead>
            <tr>
              <th className={styles.thEquipo}>Equipo</th>
              {STATS.map(k => <th key={k}>{k.toUpperCase()}</th>)}
              <th />
            </tr>
          </thead>
          <tbody>
            {filas.map((f, i) => (
              <tr key={i} className={esSporttime(f.nombre) ? styles.trNuestro : ''}>
                <td><input className={styles.cellName} value={f.nombre} onChange={e => setCelda(i, 'nombre', e.target.value)} /></td>
                {STATS.map(k => (
                  <td key={k}><input className={styles.cellNum} type="number" value={f[k]} onChange={e => setCelda(i, k, e.target.value)} /></td>
                ))}
                <td><button type="button" className={styles.btnDel} onClick={() => removeFila(i)}>✕</button></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className={styles.btns}>
        <button type="button" className={styles.btnGhost} onClick={addFila}>+ Añadir equipo</button>
        <button type="button" className={styles.btnPink} onClick={guardar} disabled={saving}>{saving ? 'Guardando…' : 'Guardar clasificación'}</button>
        {saved && <span className={styles.countOk}>Guardado</span>}
      </div>
    </div>
  )
}

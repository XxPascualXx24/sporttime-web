import { useState } from 'react'
import { usePatrocinadores } from '../context/PatrocinadoresContext'
import ImageUpload from './ImageUpload'
import styles from './PatrocinadoresEquipo.module.css'

const vacio = { nombre: '', logo: null, link: '' }

// Sponsor logos shown on one team's public page (stored on the team document)
export default function PatrocinadoresEquipo({ equipo, updateEquipo }) {
  const { patrocinadores: delClub } = usePatrocinadores()
  const lista = equipo.patrocinadores ?? []
  const [editando, setEditando] = useState(null) // null | 'nuevo' | index
  const [form, setForm] = useState(vacio)
  const [error, setError] = useState('')
  const [subida] = useState(() => Date.now().toString(36))

  const guardarLista = (nueva) => updateEquipo(equipo.id, { patrocinadores: nueva })
  const set = (k, v) => setForm(f => ({ ...f, [k]: v }))

  const abrir = (i) => {
    setError('')
    setEditando(i)
    setForm(i === 'nuevo' ? vacio : { ...vacio, ...lista[i] })
  }
  const cerrar = () => { setEditando(null); setForm(vacio); setError('') }

  const copiarDelClub = (id) => {
    const p = delClub.find(x => x.id === id)
    if (p) setForm({ nombre: p.name ?? '', logo: p.logo ?? null, link: p.link ?? '' })
  }

  const guardar = async (e) => {
    e.preventDefault()
    if (!form.logo) return setError('Sube el logo del patrocinador.')
    const item = { nombre: form.nombre.trim(), logo: form.logo, link: form.link.trim() }
    const nueva = editando === 'nuevo' ? [...lista, item] : lista.map((p, i) => (i === editando ? item : p))
    await guardarLista(nueva)
    cerrar()
  }

  const quitar = (i) => {
    if (window.confirm(`¿Quitar a "${lista[i].nombre}" de los patrocinadores del equipo?`)) {
      guardarLista(lista.filter((_, j) => j !== i))
      if (editando !== null) cerrar()
    }
  }

  const mover = (i, d) => {
    const nueva = [...lista]
    ;[nueva[i], nueva[i + d]] = [nueva[i + d], nueva[i]]
    guardarLista(nueva)
  }

  const formulario = (
    <form className={styles.form} onSubmit={guardar}>
      <div className={styles.formLogo}>
        <ImageUpload
          label="Logo *"
          value={form.logo}
          onChange={v => set('logo', v)}
          storagePath={`equipos/${equipo.id}/patrocinador_${subida}`}
          aspect="3/2"
        />
        <p className={styles.hint}>Mejor en PNG con fondo transparente o blanco. Se ajusta solo al recuadro, sin recortarse.</p>
      </div>
      <div className={styles.formFields}>
        {editando === 'nuevo' && delClub.length > 0 && (
          <label className={styles.label}>
            Copiar de los patrocinadores del club <span className={styles.optional}>(opcional)</span>
            <select className={styles.input} defaultValue="" onChange={e => copiarDelClub(e.target.value)}>
              <option value="">Elige uno para rellenar los datos…</option>
              {delClub.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
          </label>
        )}
        <label className={styles.label}>
          Nombre *
          <input className={styles.input} value={form.nombre} onChange={e => set('nombre', e.target.value)} required placeholder="Empresa S.L." />
        </label>
        <label className={styles.label}>
          Web <span className={styles.optional}>(opcional: al pulsar el logo se abre)</span>
          <input className={styles.input} type="url" value={form.link} onChange={e => set('link', e.target.value)} placeholder="https://..." />
        </label>
        {error && <p className={styles.error}>{error}</p>}
        <div className={styles.btns}>
          <button type="submit" className={styles.btnPink}>Guardar</button>
          <button type="button" className={styles.btnGhost} onClick={cerrar}>Cancelar</button>
        </div>
      </div>
    </form>
  )

  return (
    <section className={styles.section}>
      <div className={styles.head}>
        <div>
          <h2 className={styles.title}>Patrocinadores del equipo</h2>
          <p className={styles.sub}>Salen en la página del equipo, encima de la plantilla. Usa las flechas para cambiar el orden.</p>
        </div>
        {editando === null && (
          <button className={styles.btnPink} onClick={() => abrir('nuevo')}>+ Añadir patrocinador</button>
        )}
      </div>

      {editando === 'nuevo' && formulario}

      {lista.length === 0 && editando !== 'nuevo' && (
        <p className={styles.empty}>Este equipo aún no tiene patrocinadores.</p>
      )}

      <div className={styles.list}>
        {lista.map((p, i) => (
          editando === i ? <div key={i}>{formulario}</div> : (
            <div key={i} className={styles.row}>
              <div className={styles.logoBox}><img src={p.logo} alt={p.nombre} /></div>
              <div className={styles.info}>
                <span className={styles.name}>{p.nombre}</span>
                {p.link && <a href={p.link} target="_blank" rel="noopener noreferrer" className={styles.link}>{p.link}</a>}
              </div>
              <div className={styles.actions}>
                <button className={styles.arrow} onClick={() => mover(i, -1)} disabled={i === 0} aria-label="Subir">↑</button>
                <button className={styles.arrow} onClick={() => mover(i, 1)} disabled={i === lista.length - 1} aria-label="Bajar">↓</button>
                <button className={styles.btnEdit} onClick={() => abrir(i)}>Editar</button>
                <button className={styles.btnDel} onClick={() => quitar(i)}>Quitar</button>
              </div>
            </div>
          )
        ))}
      </div>
    </section>
  )
}

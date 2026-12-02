import { useState } from 'react'
import { doc, collection } from 'firebase/firestore'
import { db } from '../firebase'
import { usePatrocinadores } from '../context/PatrocinadoresContext'
import ImageUpload from './ImageUpload'
import styles from './AdminPatrocinadores.module.css'

const empty = { name: '', logo: null, link: '', order: 0, description: '', destacado: false, imagenes: [null, null, null, null] }

function PatrocinadorForm({ title, form, set, setImagen, storageBase, onSubmit, onCancel, submitLabel }) {
  return (
    <form onSubmit={onSubmit} className={styles.form}>
      <h3 className={styles.formTitle}>{title}</h3>
      <div className={styles.formGrid}>
        <div className={styles.logoCol}>
          <ImageUpload
            label="Logo"
            value={form.logo}
            onChange={v => set('logo', v)}
            storagePath={`${storageBase}/logo`}
            aspect="16/9"
          />
          <p className={styles.hint}>Recomendado: fondo blanco o transparente, formato PNG o SVG guardado como PNG.</p>
        </div>
        <div className={styles.fields}>
          <label className={styles.label}>
            Nombre del patrocinador *
            <input
              className={styles.input}
              type="text"
              value={form.name}
              onChange={e => set('name', e.target.value)}
              required
              placeholder="Empresa S.L."
            />
          </label>
          <label className={styles.label}>
            Web <span className={styles.optional}>(opcional)</span>
            <input
              className={styles.input}
              type="url"
              placeholder="https://..."
              value={form.link}
              onChange={e => set('link', e.target.value)}
            />
          </label>
          <label className={styles.label}>
            Descripción <span className={styles.optional}>(aparece en la página de patrocinadores)</span>
            <textarea
              className={`${styles.input} ${styles.textarea}`}
              rows={4}
              placeholder="Cuéntanos qué hace esta empresa y por qué colabora con el club..."
              value={form.description}
              onChange={e => set('description', e.target.value)}
            />
          </label>
          <label className={styles.label}>
            Orden <span className={styles.optional}>(número menor = antes)</span>
            <input
              className={styles.input}
              type="number"
              min="0"
              value={form.order}
              onChange={e => set('order', e.target.value)}
            />
          </label>
          <label className={styles.checkboxLabel}>
            <input
              type="checkbox"
              checked={form.destacado}
              onChange={e => set('destacado', e.target.checked)}
            />
            Patrocinador principal <span className={styles.optional}>(se muestra destacado y más grande)</span>
          </label>

          <div className={styles.galleryBlock}>
            <p className={styles.label}>Galería de imágenes <span className={styles.optional}>(opcional, hasta 4)</span></p>
            <div className={styles.galleryGrid}>
              {form.imagenes.map((img, i) => (
                <ImageUpload
                  key={i}
                  label=""
                  value={img}
                  onChange={v => setImagen(i, v)}
                  storagePath={`${storageBase}/galeria_${i}`}
                  aspect="4/3"
                />
              ))}
            </div>
          </div>

          <div className={styles.btns}>
            <button type="submit" className={styles.btnPink}>{submitLabel}</button>
            <button type="button" className={styles.btnGhost} onClick={onCancel}>Cancelar</button>
          </div>
        </div>
      </div>
    </form>
  )
}

export default function AdminPatrocinadores() {
  const { patrocinadores, addPatrocinador, updatePatrocinador, deletePatrocinador } = usePatrocinadores()
  const [showForm, setShowForm]   = useState(false)
  const [form, setForm]           = useState(empty)
  const [editingId, setEditingId] = useState(null)
  const [newId]                   = useState(() => doc(collection(db, 'patrocinadores')).id)

  const set = (k, v) => setForm(f => ({ ...f, [k]: v }))
  const setImagen = (i, v) => setForm(f => {
    const imagenes = [...f.imagenes]
    imagenes[i] = v
    return { ...f, imagenes }
  })

  const normalize = (f) => ({
    ...f,
    order: Number(f.order),
    imagenes: f.imagenes.filter(Boolean),
  })

  const handleAdd = async (e) => {
    e.preventDefault()
    await addPatrocinador(normalize(form))
    setForm(empty)
    setShowForm(false)
  }

  const startEdit = (p) => {
    setEditingId(p.id)
    setForm({
      name: p.name, logo: p.logo ?? null, link: p.link ?? '', order: p.order ?? 0,
      description: p.description ?? '', destacado: p.destacado ?? false,
      imagenes: [0, 1, 2, 3].map(i => p.imagenes?.[i] ?? null),
    })
  }

  const handleUpdate = async (e) => {
    e.preventDefault()
    await updatePatrocinador(editingId, normalize(form))
    setEditingId(null)
    setForm(empty)
  }

  const handleDelete = async (id, name) => {
    if (window.confirm(`¿Eliminar "${name}"?`)) await deletePatrocinador(id)
  }

  const cancelEdit = () => { setEditingId(null); setForm(empty) }

  return (
    <div className={styles.page}>
      <div className={styles.topBar}>
        <div>
          <h1 className={styles.title}>Patrocinadores</h1>
          <p className={styles.sub}>Los logos aparecen en el carrusel de inicio y en la página pública /patrocinadores.</p>
        </div>
        {!showForm && !editingId && (
          <button className={styles.btnAdd} onClick={() => setShowForm(true)}>+ Añadir patrocinador</button>
        )}
      </div>

      {showForm && (
        <PatrocinadorForm
          title="Nuevo patrocinador"
          form={form}
          set={set}
          setImagen={setImagen}
          storageBase={`patrocinadores/${newId}`}
          onSubmit={handleAdd}
          onCancel={() => { setShowForm(false); setForm(empty) }}
          submitLabel="Añadir patrocinador"
        />
      )}

      <div className={styles.list}>
        {patrocinadores.length === 0 && !showForm && (
          <p className={styles.empty}>No hay patrocinadores aún. Añade el primero.</p>
        )}
        {patrocinadores.map(p => (
          <div key={p.id}>
            {editingId === p.id ? (
              <PatrocinadorForm
                title="Editar patrocinador"
                form={form}
                set={set}
                setImagen={setImagen}
                storageBase={`patrocinadores/${editingId}`}
                onSubmit={handleUpdate}
                onCancel={cancelEdit}
                submitLabel="Guardar cambios"
              />
            ) : (
              <div className={styles.row}>
                <div className={styles.thumb}>
                  {p.logo
                    ? <img src={p.logo} className={styles.thumbImg} alt={p.name} />
                    : <div className={styles.thumbEmpty}>🏢</div>
                  }
                </div>
                <div className={styles.info}>
                  <p className={styles.rowName}>
                    {p.name}
                    {p.destacado && <span className={styles.badge}>Principal</span>}
                  </p>
                  {p.link && <a href={p.link} className={styles.rowLink} target="_blank" rel="noopener noreferrer">{p.link}</a>}
                  <p className={styles.rowOrder}>Orden: {p.order ?? 0}</p>
                </div>
                <div className={styles.actions}>
                  <button className={styles.btnEdit} onClick={() => startEdit(p)}>Editar</button>
                  <button className={styles.btnDel} onClick={() => handleDelete(p.id, p.name)}>Eliminar</button>
                </div>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  )
}

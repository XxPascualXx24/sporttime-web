import { Link } from 'react-router-dom'
import { useNoticias } from '../context/NoticiasContext'
import styles from './AdminNoticias.module.css'

export default function AdminNoticias() {
  const { noticias, deleteNoticia, toggleStatus } = useNoticias()

  const handleDelete = (id, title) => {
    if (window.confirm(`¿Eliminar la noticia "${title}"?`)) {
      deleteNoticia(id)
    }
  }

  return (
    <div className={styles.page}>
      <div className={styles.head}>
        <div>
          <h1 className={styles.title}>Noticias</h1>
          <p className={styles.sub}>{noticias.length} artículos en total</p>
        </div>
        <Link to="/admin/noticias/nueva" className={styles.btn}>+ Nueva noticia</Link>
      </div>

      <div className={styles.table}>
        <div className={styles.tableHead}>
          <span>Título</span>
          <span>Tag</span>
          <span>Fecha</span>
          <span>Estado</span>
          <span>Acciones</span>
        </div>

        {noticias.length === 0 && (
          <p className={styles.empty}>No hay noticias. Crea la primera.</p>
        )}

        {noticias.map(n => (
          <div key={n.id} className={styles.row}>
            <span className={styles.rowTitle}>{n.title}</span>
            <span className={styles.tag}>{n.tag}</span>
            <span className={styles.date}>{n.date}</span>
            <button
              className={`${styles.badge} ${n.status === 'published' ? styles.pub : styles.draft}`}
              onClick={() => toggleStatus(n.id)}
              title="Haz clic para cambiar estado"
            >
              {n.status === 'published' ? 'Publicada' : 'Borrador'}
            </button>
            <div className={styles.actions}>
              <Link to={`/admin/noticias/${n.id}`} className={styles.edit}>Editar</Link>
              <button className={styles.del} onClick={() => handleDelete(n.id, n.title)}>Eliminar</button>
            </div>
          </div>
        ))}
      </div>

      <Redes />
    </div>
  )
}

function Redes() {
  const { redes, ocultas, setPostOculto } = useNoticias()
  const oculta = new Set(ocultas)

  return (
    <section className={styles.redes}>
      <h2 className={styles.redesTitle}>Publicaciones de Instagram y Facebook</h2>
      <p className={styles.sub}>
        Salen solas en Noticias. Si alguna no la quieres en la web, pulsa «Visible» para ocultarla.
        Las publicaciones nuevas tardan hasta media hora en aparecer.
      </p>

      {redes.cargando ? (
        <p className={styles.empty}>Cargando publicaciones…</p>
      ) : !redes.conectado ? (
        <div className={styles.aviso}>
          <strong>Instagram y Facebook no están conectados.</strong>{' '}
          Falta guardar la clave de Instagram (<code>INSTAGRAM_TOKEN</code>) en Vercel, o ha dejado de valer
          (por ejemplo, si se cambió la contraseña de Instagram). Hay que sacar una clave nueva y guardarla en Vercel.
          {redes.errores.map(e => <span key={e} className={styles.errorLine}>{e}</span>)}
        </div>
      ) : (
        <>
          <p className={styles.sub}>
            Conectado a <strong>{redes.pagina}</strong>
            {redes.caduca && <> · la conexión se renueva sola mientras la web tenga visitas (ahora vale hasta el {new Date(redes.caduca).toLocaleDateString('es-ES')})</>}
          </p>
          {redes.errores.map(e => <p key={e} className={styles.aviso}>{e}</p>)}
          <div className={styles.table}>
            {redes.posts.length === 0 && <p className={styles.empty}>Todavía no hay publicaciones.</p>}
            {redes.posts.map(p => {
              const visible = !oculta.has(p.id)
              return (
                <div key={p.id} className={`${styles.redRow} ${visible ? '' : styles.redOculta}`}>
                  {p.image
                    ? <img src={p.image} alt="" className={styles.redImg} />
                    : <span className={styles.redImg} />}
                  <div className={styles.redInfo}>
                    <span className={styles.rowTitle}>{p.title}</span>
                    <span className={styles.date}>{p.tag} · {p.date}</span>
                  </div>
                  <button
                    className={`${styles.badge} ${visible ? styles.pub : styles.draft}`}
                    onClick={() => setPostOculto(p.id, visible)}
                    title="Haz clic para mostrarla u ocultarla en la web"
                  >
                    {visible ? 'Visible' : 'Oculta'}
                  </button>
                  <a href={p.link} target="_blank" rel="noopener noreferrer" className={styles.edit}>Ver original ↗</a>
                </div>
              )
            })}
          </div>
        </>
      )}
    </section>
  )
}

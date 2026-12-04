import { useParams, Link } from 'react-router-dom'
import { useNoticias } from '../context/NoticiasContext'
import styles from './NoticiaDetalle.module.css'

function formatDate(dateStr) {
  const d = new Date(dateStr)
  return d.toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })
}

const imgStyle = (photo) => photo
  ? { backgroundImage: `url(${photo})`, backgroundSize: 'cover', backgroundPosition: 'center' }
  : undefined

export default function NoticiaDetalle() {
  const { id } = useParams()
  const { noticias } = useNoticias()

  const noticia = noticias.find(n => n.id === id && n.status === 'published')

  if (!noticia) {
    return (
      <main className={styles.page}>
        <div className="container">
          <p className={styles.notFound}>
            Noticia no encontrada. <Link to="/noticias">Volver a noticias</Link>
          </p>
        </div>
      </main>
    )
  }

  const otras = noticias
    .filter(n => n.id !== noticia.id && n.status === 'published')
    .slice(0, 3)

  return (
    <main className={styles.page}>
      <div className="container">
        <Link to="/noticias" className={styles.back}>← Volver a noticias</Link>

        <div className={styles.header}>
          {noticia.tag && <span className={styles.tag}>{noticia.tag}</span>}
          <span className={styles.date}>{formatDate(noticia.date)}</span>
        </div>

        <h1 className={styles.title}>{noticia.title}</h1>

        <div className={styles.heroImgWrap}>
          <div className={styles.heroImg} style={imgStyle(noticia.image)} />
        </div>

        <div className={styles.body}>
          {noticia.content.split('\n').filter(p => p.trim()).map((p, i) => (
            <p key={i}>{p}</p>
          ))}
        </div>

        {otras.length > 0 && (
          <section className={styles.otras}>
            <h2 className={styles.otrasTitle}>Más noticias</h2>
            <div className={styles.otrasGrid}>
              {otras.map(n => (
                <Link key={n.id} to={`/noticias/${n.id}`} className={styles.otraCard}>
                  <div className={styles.otraImgWrap}>
                    <div className={styles.otraImg} style={imgStyle(n.image)} />
                  </div>
                  <p className={styles.otraTitle}>{n.title}</p>
                </Link>
              ))}
            </div>
          </section>
        )}
      </div>
    </main>
  )
}

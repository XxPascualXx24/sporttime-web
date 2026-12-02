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
  const { publicadas, loading, redes } = useNoticias()

  const noticia = publicadas.find(n => n.id === id)

  if (!noticia) {
    // social posts arrive a moment after the page loads: don't flash "not found"
    if (loading || redes.cargando) return <main className={styles.page} />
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

  const otras = publicadas.filter(n => n.id !== noticia.id).slice(0, 3)
  const red = noticia.fuente === 'instagram' ? 'Instagram' : noticia.fuente === 'facebook' ? 'Facebook' : null

  return (
    <main className={styles.page}>
      <div className="container">
        <Link to="/noticias" className={styles.back}>← Volver a noticias</Link>

        <div className={styles.header}>
          {noticia.tag && <span className={styles.tag}>{noticia.tag}</span>}
          <span className={styles.date}>{formatDate(noticia.date)}</span>
        </div>

        <h1 className={styles.title}>{noticia.title}</h1>

        {red ? (
          // Instagram photos are square or portrait: show them whole instead of cropping to a banner
          noticia.image && (
            <a href={noticia.link} target="_blank" rel="noopener noreferrer" className={styles.socialImgWrap}>
              <img src={noticia.image} alt="" className={styles.socialImg} />
              {noticia.esVideo && <span className={styles.play} aria-hidden="true">▶</span>}
            </a>
          )
        ) : (
          <div className={styles.heroImgWrap}>
            <div className={styles.heroImg} style={imgStyle(noticia.image)} />
          </div>
        )}

        <div className={styles.body}>
          {(noticia.content ?? '').split('\n').filter(p => p.trim()).map((p, i) => (
            <p key={i}>{p}</p>
          ))}
          {red && noticia.link && (
            <a href={noticia.link} target="_blank" rel="noopener noreferrer" className={styles.verOriginal}>
              Ver en {red} ↗
            </a>
          )}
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

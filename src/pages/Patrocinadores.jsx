import { useState } from 'react'
import { usePatrocinadores } from '../context/PatrocinadoresContext'
import styles from './Patrocinadores.module.css'

function PatrocinadorModal({ p, onClose }) {
  return (
    <div className={styles.overlay} onClick={onClose}>
      <div className={styles.modal} onClick={e => e.stopPropagation()}>
        <button className={styles.closeBtn} onClick={onClose} aria-label="Cerrar">✕</button>

        <div className={styles.modalHead}>
          <div className={styles.modalLogoWrap}>
            {p.logo
              ? <img src={p.logo} alt={p.name} className={styles.modalLogo} />
              : <span className={styles.modalLogoFallback}>{p.name.charAt(0)}</span>
            }
          </div>
          <div>
            <h2 className={styles.modalName}>{p.name}</h2>
            {p.link && (
              <a href={p.link} target="_blank" rel="noopener noreferrer" className={styles.modalLink}>
                Visitar web →
              </a>
            )}
          </div>
        </div>

        {p.description && <p className={styles.modalDescription}>{p.description}</p>}

        {p.imagenes?.length > 0 && (
          <div className={styles.modalGallery}>
            {p.imagenes.map((img, i) => (
              <div key={i} className={styles.modalGalleryImgWrap}>
                <img src={img} alt={`${p.name} ${i + 1}`} className={styles.modalGalleryImg} />
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

function SponsorCard({ p, featured, onClick }) {
  return (
    <button className={`${styles.card} ${featured ? styles.cardFeatured : ''}`} onClick={onClick}>
      <div className={styles.cardLogoWrap}>
        {p.logo
          ? <img src={p.logo} alt={p.name} className={styles.cardLogo} />
          : <span className={styles.cardLogoFallback}>{p.name.charAt(0)}</span>
        }
      </div>
      <span className={styles.cardName}>{p.name}</span>
      {p.description && <p className={styles.cardDescription}>{p.description}</p>}
    </button>
  )
}

export default function Patrocinadores() {
  const { patrocinadores, loading } = usePatrocinadores()
  const [selected, setSelected] = useState(null)

  const destacados = patrocinadores.filter(p => p.destacado)
  const resto       = patrocinadores.filter(p => !p.destacado)

  return (
    <main className={styles.page}>
      {selected && <PatrocinadorModal p={selected} onClose={() => setSelected(null)} />}

      <div className={styles.hero}>
        <div className={`container ${styles.heroInner}`}>
          <span className={styles.heroSup}>Gracias por hacerlo posible</span>
          <h1 className={styles.heroTitle}>Patrocinadores</h1>
          <p className={styles.heroText}>
            Empresas y personas que creen en el fútbol femenino y hacen posible que
            cada jugadora del club tenga lo que necesita para crecer, dentro y fuera del campo.
          </p>
        </div>
      </div>

      <div className={`container ${styles.body}`}>
        {loading && (
          <div className={styles.loading}>
            <div className={styles.spinner} />
            <span>Cargando patrocinadores…</span>
          </div>
        )}

        {!loading && patrocinadores.length === 0 && (
          <p className={styles.empty}>Aún no hay patrocinadores publicados.</p>
        )}

        {destacados.length > 0 && (
          <section className={styles.section}>
            <h2 className={styles.sectionTitle}>Patrocinadores principales</h2>
            <div className={styles.gridFeatured}>
              {destacados.map(p => (
                <SponsorCard key={p.id} p={p} featured onClick={() => setSelected(p)} />
              ))}
            </div>
          </section>
        )}

        {resto.length > 0 && (
          <section className={styles.section}>
            {destacados.length > 0 && <h2 className={styles.sectionTitle}>Colaboradores</h2>}
            <div className={styles.grid}>
              {resto.map(p => (
                <SponsorCard key={p.id} p={p} onClick={() => setSelected(p)} />
              ))}
            </div>
          </section>
        )}

        <div className={styles.cta}>
          <h3 className={styles.ctaTitle}>¿Quieres ser patrocinador del club?</h3>
          <p className={styles.ctaText}>Hablemos de cómo tu marca puede formar parte de este proyecto.</p>
          <a href="mailto:sporttimefemeni@gmail.com" className={styles.ctaBtn}>Escríbenos →</a>
        </div>
      </div>
    </main>
  )
}

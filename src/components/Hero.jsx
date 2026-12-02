import { useLandingConfig } from '../context/LandingConfigContext'
import styles from './Hero.module.css'

export default function Hero() {
  const { config } = useLandingConfig()
  const bgStyle = config.fondoHero
    ? { backgroundImage: `linear-gradient(to bottom, rgba(0,0,0,0.25) 0%, rgba(0,0,0,0.55) 100%), url(${config.fondoHero})`, backgroundSize: 'cover', backgroundPosition: 'center' }
    : {}
  return (
    <section id="inicio" className={styles.hero} data-header-theme="pink" style={bgStyle}>
      <div className={`container ${styles.inner}`}>
        <h1>Una identitat, un equip</h1>
        <p className={styles.lead}>
          Más que un club, somos un proyecto deportivo y humano comprometido con el
          desarrollo de nuestras jugadoras dentro y fuera del campo.
        </p>
        <div className={styles.actions}>
          <a className={styles.btnRenueva} href="/inscripciones?tab=renovacion">← Renueva</a>
          <a className={styles.btnInscribete} href="/inscripciones">Inscríbete →</a>
        </div>
        <a className={styles.saber} href="/#quienes-somos">¿Quieres saber más? ›</a>
      </div>
    </section>
  )
}

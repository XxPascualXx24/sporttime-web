import { Link } from 'react-router-dom'
import styles from './Footer.module.css'

const clubLinks = [
  { label: 'Equipos femeninos', to: '/equipos' },
  { label: 'Quiénes somos',     to: '/historia' },
  { label: 'Estadísticas',      to: '/clasificacion' },
  { label: 'Patrocinadores',    to: '/patrocinadores' },
]

const sociosLinks = [
  { label: 'Renovaciones', to: '/inscripciones?tab=renovacion' },
  { label: 'Tienda',       to: '/tienda' },
]

export default function Footer() {
  return (
    <footer className={styles.footer}>
      <div className="container">
        <div className={styles.grid}>

          <div className={styles.brand}>
            <img src="/logo.png" alt="Sporttime Femení" className={styles.logo} />
            <p className={styles.tagline}>
              Sporttime Femení Vila-real C.F.<br />
              El club de todas.
            </p>
            <div className={styles.socials}>
              <a href="https://www.instagram.com/sporttimefemeni" target="_blank" rel="noopener noreferrer" aria-label="Instagram">
                <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" strokeWidth="2">
                  <rect x="2" y="2" width="20" height="20" rx="5" />
                  <circle cx="12" cy="12" r="4.2" />
                  <circle cx="17.4" cy="6.6" r="1.1" fill="currentColor" stroke="none" />
                </svg>
              </a>
              <a href="https://www.tiktok.com/@sporttimefem" target="_blank" rel="noopener noreferrer" aria-label="TikTok">
                <svg viewBox="0 0 24 24" width="17" height="17" fill="currentColor">
                  <path d="M16.5 2h-3v13.6a2.9 2.9 0 1 1-2.4-2.86V9.66a6 6 0 1 0 5.4 5.96V8.9a7.1 7.1 0 0 0 4.1 1.3V7.15a4.1 4.1 0 0 1-4.1-4.1z" />
                </svg>
              </a>
              <a href="https://www.facebook.com/share/1LcL4QZjA8/" target="_blank" rel="noopener noreferrer" aria-label="Facebook">
                <svg viewBox="0 0 24 24" width="17" height="17" fill="currentColor">
                  <path d="M13.5 21v-7.8h2.6l.4-3h-3V8.2c0-.87.24-1.46 1.5-1.46h1.6V4.1C15.9 4.05 15 4 13.94 4 11.7 4 10.2 5.36 10.2 7.94v2.26H7.6v3h2.6V21h3.3z" />
                </svg>
              </a>
            </div>
          </div>

          <div className={styles.col}>
            <h5>Club</h5>
            <ul>
              {clubLinks.map(l => <li key={l.label}><Link to={l.to}>{l.label}</Link></li>)}
            </ul>
          </div>

          <div className={styles.col}>
            <h5>Área de socios</h5>
            <ul>
              {sociosLinks.map(l => <li key={l.label}><Link to={l.to}>{l.label}</Link></li>)}
            </ul>
          </div>

          <div className={styles.col}>
            <h5>Contacto</h5>
            <p>
              <a
                href="https://www.google.com/maps/search/?api=1&query=Ciutat+Esportiva+Municipal+Pau+Francisco+Torres+Vila-real"
                target="_blank"
                rel="noopener noreferrer"
              >
                Ciutat Esportiva Municipal (CEM) Pau Francisco Torres<br />
                Av. Alemanya, 48 · 12540 Vila-real (Castellón)
              </a>
            </p>
            <p style={{ marginTop: 10 }}>605 858 438</p>
            <p>sporttimefemeni@gmail.com</p>
          </div>

        </div>
      </div>

      {/* Big wordmark */}
      <div className={styles.wordmark}>
        <span>Sporttime</span>
      </div>

      <div className={styles.bar}>
        © 2026 Sporttime Femení Vila-real C.F. · Todos los derechos reservados.
        <span className={styles.barLinks}>
          <Link to="/aviso-legal">Aviso Legal</Link>
          <span>·</span>
          <Link to="/politica-privacidad">Política de Privacidad</Link>
        </span>
      </div>
    </footer>
  )
}

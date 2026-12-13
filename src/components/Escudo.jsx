import { useCompeticiones } from '../context/CompeticionesContext'
import styles from './Escudo.module.css'

// A team's crest inside the round avatar each page already draws (className keeps
// its size); without a crest uploaded yet, shows `children` (usually the initial).
export default function Escudo({ nombre, className = '', style, children }) {
  const url = useCompeticiones()?.escudoDe(nombre)
  return (
    <span className={`${className} ${url ? styles.con : ''}`} style={style}>
      {url ? <img src={url} alt="" className={styles.img} loading="lazy" /> : children}
    </span>
  )
}

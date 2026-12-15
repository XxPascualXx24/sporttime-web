import MetaPagina from './components/MetaPagina'
import { BrowserRouter, Routes, Route } from 'react-router-dom'
import './styles/variables.css'
import { AuthProvider } from './context/AuthContext'
import { NoticiasProvider } from './context/NoticiasContext'
import { EquiposProvider } from './context/EquiposContext'
import { HistoriasProvider } from './context/HistoriasContext'
import { PatrocinadoresProvider } from './context/PatrocinadoresContext'
import { HistoriaPageProvider } from './context/HistoriaPageContext'
import { LandingConfigProvider } from './context/LandingConfigContext'
import { CompeticionesProvider } from './context/CompeticionesContext'
import { TiendaProvider } from './context/TiendaContext'
import Header from './components/Header'
import Footer from './components/Footer'
import Home from './pages/Home'
import Tienda from './pages/Tienda'
import Equipos from './pages/Equipos'
import EquipoDetalle from './pages/EquipoDetalle'
import Noticias from './pages/Noticias'
import NoticiaDetalle from './pages/NoticiaDetalle'
import CalendarioPage from './pages/CalendarioPage'
import Clasificacion from './pages/Clasificacion'
import Inscripciones from './pages/Inscripciones'
import Patrocinadores from './pages/Patrocinadores'
import Historia from './pages/Historia'
import AdminLogin from './admin/AdminLogin'
import AdminLayout from './admin/AdminLayout'
import AdminDashboard from './admin/AdminDashboard'
import AdminNoticias from './admin/AdminNoticias'
import AdminNoticiaForm from './admin/AdminNoticiaForm'
import AdminEquipos from './admin/AdminEquipos'
import AdminEquipoDetalle from './admin/AdminEquipoDetalle'
import AdminHistorias from './admin/AdminHistorias'
import AvisoLegal from './pages/AvisoLegal'
import PoliticaPrivacidad from './pages/PoliticaPrivacidad'
import AdminPatrocinadores from './admin/AdminPatrocinadores'
import AdminHistoriaPage from './admin/AdminHistoriaPage'
import AdminLandingImages from './admin/AdminLandingImages'
import AdminCompeticiones from './admin/AdminCompeticiones'
import AdminTienda from './admin/AdminTienda'
import ScrollToTop from './components/ScrollToTop'

export default function App() {
  return (
    <AuthProvider>
      <NoticiasProvider>
        <EquiposProvider>
          <HistoriasProvider>
          <PatrocinadoresProvider>
          <HistoriaPageProvider>
          <LandingConfigProvider>
          <CompeticionesProvider>
          <TiendaProvider>
            <BrowserRouter>
              <ScrollToTop />
              <MetaPagina />
              <Routes>
                {/* Public site */}
                <Route path="/" element={<><Header /><Home /><Footer /></>} />
                <Route path="/tienda" element={<><Header /><Tienda /><Footer /></>} />
                <Route path="/equipos" element={<><Header /><Equipos /><Footer /></>} />
                <Route path="/equipos/:id" element={<><Header /><EquipoDetalle /><Footer /></>} />
                <Route path="/noticias" element={<><Header /><Noticias /><Footer /></>} />
                <Route path="/noticias/:id" element={<><Header /><NoticiaDetalle /><Footer /></>} />
                <Route path="/calendario" element={<><Header /><CalendarioPage /><Footer /></>} />
                <Route path="/clasificacion" element={<><Header /><Clasificacion /><Footer /></>} />
                <Route path="/inscripciones" element={<><Header /><Inscripciones /><Footer /></>} />
                <Route path="/patrocinadores" element={<><Header /><Patrocinadores /><Footer /></>} />
                <Route path="/historia" element={<><Header /><Historia /><Footer /></>} />
                <Route path="/aviso-legal" element={<><Header /><AvisoLegal /><Footer /></>} />
                <Route path="/politica-privacidad" element={<><Header /><PoliticaPrivacidad /><Footer /></>} />

                {/* Admin */}
                <Route path="/admin" element={<AdminLogin />} />
                <Route path="/admin" element={<AdminLayout />}>
                  <Route path="dashboard" element={<AdminDashboard />} />
                  <Route path="equipos" element={<AdminEquipos />} />
                  <Route path="equipos/:id" element={<AdminEquipoDetalle />} />
                  <Route path="noticias" element={<AdminNoticias />} />
                  <Route path="noticias/:id" element={<AdminNoticiaForm />} />
                  <Route path="historias" element={<AdminHistorias />} />
                  <Route path="patrocinadores" element={<AdminPatrocinadores />} />
                  <Route path="historia-page" element={<AdminHistoriaPage />} />
                  <Route path="landing-images" element={<AdminLandingImages />} />
                  <Route path="competiciones" element={<AdminCompeticiones />} />
                  <Route path="tienda" element={<AdminTienda />} />
                </Route>
              </Routes>
            </BrowserRouter>
          </TiendaProvider>
          </CompeticionesProvider>
          </LandingConfigProvider>
          </HistoriaPageProvider>
          </PatrocinadoresProvider>
          </HistoriasProvider>
        </EquiposProvider>
      </NoticiasProvider>
    </AuthProvider>
  )
}

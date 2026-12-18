import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import Admin from './Admin'
import AppProvider from './AppProvider'
import ConfirmProvider from './components/ConfirmProvider'
import Layout from './components/Layout'
import { BootSplash } from './components/motion/Loaders'
import MotionProvider from './components/motion/MotionProvider'
import Display from './pages/Display'
import HallOfFamePage from './pages/HallOfFame'
import Join from './pages/Join'
import Leaderboards from './pages/Leaderboards'
import Play from './pages/Play'
import Welcome from './pages/Welcome'

export default function App() {
  return (
    <MotionProvider>
      <AppProvider>
        <ConfirmProvider>
          <BootSplash />
          <BrowserRouter>
            <Routes>
              <Route element={<Layout />}>
                <Route index element={<Welcome />} />
                <Route path="home" element={<Navigate to="/" replace />} />
                <Route path="leaderboards" element={<Leaderboards />} />
                <Route path="join" element={<Join />} />
                <Route path="session" element={<Play />} />
                <Route path="live" element={<Play />} />
              </Route>
              <Route path="display" element={<Display />} />
              <Route path="hall-of-fame" element={<HallOfFamePage />} />
              <Route path="admin" element={<Admin />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </BrowserRouter>
        </ConfirmProvider>
      </AppProvider>
    </MotionProvider>
  )
}

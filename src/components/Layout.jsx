import { useEffect, useRef } from 'react'
import { Outlet, useNavigate } from 'react-router-dom'
import { useApp } from '../context'
import Backdrop from './Backdrop'
import Footer from './Footer'
import NavBar from './NavBar'

const LIVE = ['closed', 'round1', 'round2', 'round3', 'playoff', 'final', 'done']

export default function Layout() {
  const { session, myTeam } = useApp()
  const navigate = useNavigate()
  const prev = useRef()
  const status = session?.status

  useEffect(() => {
    if (prev.current !== undefined && prev.current !== status && myTeam) {
      navigate(LIVE.includes(status) ? '/session' : '/')
    }
    prev.current = status
  }, [status, myTeam, navigate])

  return (
    <div className="relative flex min-h-svh flex-col overflow-x-clip bg-uno-black text-white">
      <Backdrop />
      <NavBar />
      <main className="relative mx-auto w-full max-w-5xl flex-1 px-4 pb-20 pt-6 md:pb-8">
        <Outlet />
      </main>
      <Footer />
    </div>
  )
}

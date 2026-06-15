import { Link, Outlet } from 'react-router-dom'
import { Menu, Sparkles } from 'lucide-react'
import { motion } from 'framer-motion'
import Button from '../ui/Button.jsx'
import { NAV_ITEMS } from '../../constants/index.js'
import { useApp } from '../../context/useApp.js'

export default function AppShell() {
  const { appName, menuOpen, setMenuOpen } = useApp()

  return (
    <div className="relative min-h-screen overflow-hidden text-slate-900">
      <header className="sticky top-0 z-40 border-b border-white/70 bg-white/70 backdrop-blur-xl">
        <div className="mx-auto flex w-full max-w-6xl items-center justify-between px-4 py-4 sm:px-6 lg:px-8">
          <Link to="/" className="flex items-center gap-3">
            <span className="inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-slate-950 text-white shadow-lg shadow-slate-950/20">
              <Sparkles className="h-5 w-5" />
            </span>
            <span className="flex flex-col">
              <span className="text-sm font-semibold uppercase tracking-[0.3em] text-slate-500">
                SGIP
              </span>
              <span className="text-lg font-semibold text-slate-950">{appName}</span>
            </span>
          </Link>

          <nav className="hidden items-center gap-8 text-sm font-medium text-slate-600 md:flex">
            {NAV_ITEMS.map((item) => (
              <a key={item.label} href={item.href} className="transition hover:text-slate-950">
                {item.label}
              </a>
            ))}
          </nav>

          <Button
            type="button"
            variant="secondary"
            className="md:hidden"
            onClick={() => setMenuOpen(!menuOpen)}
          >
            <Menu className="h-4 w-4" />
            Menu
          </Button>
        </div>

        {menuOpen ? (
          <div className="border-t border-white/70 bg-white/90 px-4 py-4 backdrop-blur-xl md:hidden">
            <div className="mx-auto flex max-w-6xl flex-col gap-3">
              {NAV_ITEMS.map((item) => (
                <a
                  key={item.label}
                  href={item.href}
                  className="rounded-2xl px-3 py-2 text-sm font-medium text-slate-600 transition hover:bg-slate-100 hover:text-slate-950"
                  onClick={() => setMenuOpen(false)}
                >
                  {item.label}
                </a>
              ))}
            </div>
          </div>
        ) : null}
      </header>

      <motion.main
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45, ease: 'easeOut' }}
        className="mx-auto w-full max-w-6xl px-4 py-10 sm:px-6 lg:px-8"
      >
        <Outlet />
      </motion.main>

      <footer className="border-t border-white/70 bg-white/60 backdrop-blur-xl">
        <div className="mx-auto flex w-full max-w-6xl flex-col gap-2 px-4 py-6 text-sm text-slate-500 sm:px-6 lg:px-8 md:flex-row md:items-center md:justify-between">
          <p>Built with React 19, Vite, Tailwind CSS, and a lightweight design system.</p>
          <p>Environment variables read from Vite-prefixed `import.meta.env` keys.</p>
        </div>
      </footer>
    </div>
  )
}

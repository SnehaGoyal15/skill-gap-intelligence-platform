import { useState } from 'react'
import { Link, NavLink, useNavigate } from 'react-router-dom'
import {
  Bell,
  ChevronDown,
  GraduationCap,
  Menu,
  PanelTopClose,
  UserCircle2,
  LayoutDashboard,
  Route,
  LogOut,
  Users,
} from 'lucide-react'
import Button from '../ui/Button.jsx'
import { ROUTES } from '../../constants/routes.js'
import { useAuth } from '../../hooks/useAuth.js'
import logo from '../../assets/images/logo.png'
import NotificationsDropdown from '../common/NotificationsDropdown.jsx'

const roleLabels = {
  student: 'Student',
  mentor: 'Mentor',
  admin: 'Admin',
  placementofficer: 'PlacementOfficer',
  placement_officer: 'PlacementOfficer',
}

const navItems = [
  { label: 'Dashboard', to: ROUTES.DASHBOARD, icon: LayoutDashboard },
  { label: 'Skills', to: ROUTES.SKILLS, icon: GraduationCap },
  { label: 'Roles', to: ROUTES.ROLES, icon: Users },
  { label: 'Roadmap', to: ROUTES.ROADMAP, icon: Route },
]

const dropdownItems = [
  { label: 'Profile', to: ROUTES.PROFILE, icon: UserCircle2 },
  { label: 'Notifications', to: ROUTES.NOTIFICATIONS, icon: Bell },
]

const roleNavMap = {
  student: navItems,
  mentor: [
    { label: 'Dashboard', to: ROUTES.DASHBOARD, icon: LayoutDashboard },
    { label: 'Review Queue', to: ROUTES.MENTOR, icon: Users },
    { label: 'Notifications', to: ROUTES.NOTIFICATIONS, icon: Bell },
  ],
  admin: [
    { label: 'Dashboard', to: ROUTES.DASHBOARD, icon: LayoutDashboard },
    { label: 'Admin', to: ROUTES.ADMIN, icon: Users },
    { label: 'Notifications', to: ROUTES.NOTIFICATIONS, icon: Bell },
  ],
  placementofficer: [
    { label: 'Dashboard', to: ROUTES.DASHBOARD, icon: LayoutDashboard },
    { label: 'Roles', to: ROUTES.ROLES, icon: Users },
    { label: 'Roadmap', to: ROUTES.ROADMAP, icon: Route },
  ],
  placement_officer: [
    { label: 'Dashboard', to: ROUTES.DASHBOARD, icon: LayoutDashboard },
    { label: 'Roles', to: ROUTES.ROLES, icon: Users },
    { label: 'Roadmap', to: ROUTES.ROADMAP, icon: Route },
  ],
}

function getRoleLabel(user) {
  const rawRole = (user?.role ?? user?.userType ?? 'student').toString().toLowerCase()
  return roleLabels[rawRole] ?? 'Student'
}

export default function Navbar() {
  const { user, isAuthenticated, logout } = useAuth()
  const navigate = useNavigate()
  const [menuOpen, setMenuOpen] = useState(false)
  const [dropdownOpen, setDropdownOpen] = useState(false)

  const rawRole = (user?.role ?? user?.userType ?? 'student').toString().toLowerCase()
  const roleLabel = getRoleLabel(user)
  const visibleNavItems = roleNavMap[rawRole] ?? navItems
  const initial = (user?.name ?? user?.fullName ?? user?.email ?? 'U').charAt(0).toUpperCase()

  const handleRegister = () => {
    navigate(ROUTES.REGISTER)
  }

  const handleLogout = () => {
    setDropdownOpen(false)
    setMenuOpen(false)
    logout()
  }

  return (
    <header className="sticky top-0 z-50 border-b border-white/70 bg-white/75 backdrop-blur-xl">
      <div className="mx-auto flex w-full max-w-7xl items-center justify-between gap-4 px-4 py-4 sm:px-6 lg:px-8">
        <Link to={ROUTES.HOME} className="flex items-center gap-3">
          <img src={logo} alt="SGIP Logo" className="h-8 w-auto" />
        </Link>

        {isAuthenticated ? (
          <>
            <nav className="hidden items-center gap-6 lg:flex">
              {visibleNavItems.map(({ label, to }) => (
                <NavLink
                  key={label}
                  to={to}
                  className={({ isActive }) =>
                    [
                      'text-sm font-medium transition',
                      isActive ? 'text-slate-950' : 'text-slate-600 hover:text-slate-950',
                    ].join(' ')
                  }
                >
                  {label}
                </NavLink>
              ))}
            </nav>

            <div className="hidden items-center gap-3 lg:flex">
              <NotificationsDropdown />
              <span className="inline-flex items-center rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-semibold text-slate-600">
                {roleLabel}
              </span>

              <div className="relative">
                <button
                  type="button"
                  onClick={() => setDropdownOpen((value) => !value)}
                  className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white px-3 py-2 text-left shadow-sm transition hover:border-slate-300"
                >
                  <span className="flex h-10 w-10 items-center justify-center rounded-full bg-slate-950 text-sm font-semibold text-white">
                    {initial}
                  </span>
                  <span className="hidden max-w-32 flex-col text-left sm:flex">
                    <span className="truncate text-sm font-semibold text-slate-900">
                      {user?.name ?? user?.fullName ?? 'Account'}
                    </span>
                    <span className="truncate text-xs text-slate-500">{user?.email}</span>
                  </span>
                  <ChevronDown className="h-4 w-4 text-slate-500" />
                </button>

                {dropdownOpen ? (
                  <div className="absolute right-0 mt-3 w-56 overflow-hidden rounded-3xl border border-white/70 bg-white p-2 shadow-[0_30px_80px_rgba(15,23,42,0.14)]">
                    {dropdownItems.map(({ label, to, icon: Icon }) => (
                      <NavLink
                        key={label}
                        to={to}
                        onClick={() => setDropdownOpen(false)}
                        className="flex items-center gap-3 rounded-2xl px-3 py-3 text-sm text-slate-600 transition hover:bg-slate-100 hover:text-slate-950"
                      >
                        <Icon className="h-4 w-4" />
                        {label}
                      </NavLink>
                    ))}
                    <button
                      type="button"
                      onClick={handleLogout}
                      className="mt-1 flex w-full items-center gap-3 rounded-2xl px-3 py-3 text-sm text-rose-600 transition hover:bg-rose-50"
                    >
                      <LogOut className="h-4 w-4" />
                      Logout
                    </button>
                  </div>
                ) : null}
              </div>
            </div>

            <button
              type="button"
              onClick={() => setMenuOpen((value) => !value)}
              className="inline-flex items-center justify-center rounded-2xl border border-slate-200 bg-white p-3 text-slate-700 shadow-sm lg:hidden"
              aria-label="Toggle navigation menu"
            >
              {menuOpen ? <PanelTopClose className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </>
        ) : (
          <div className="flex items-center gap-3">
            <Link to={ROUTES.LOGIN} className="text-sm font-medium text-slate-600 hover:text-slate-950">
              Login
            </Link>
            <Button type="button" size="sm" onClick={handleRegister}>
              Register
            </Button>
          </div>
        )}
      </div>

      {isAuthenticated && menuOpen ? (
        <div className="border-t border-white/70 bg-white/90 px-4 py-4 backdrop-blur-xl lg:hidden">
          <div className="mx-auto flex max-w-7xl flex-col gap-3">
            <div className="flex items-center justify-between rounded-3xl border border-slate-200 bg-white px-4 py-3">
              <span className="inline-flex items-center rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-semibold text-slate-600">
                {roleLabel}
              </span>
              <span className="text-sm font-medium text-slate-600">{user?.email}</span>
            </div>

            <div className="rounded-3xl border border-slate-200 bg-white px-4 py-3">
              <NotificationsDropdown />
            </div>

            {visibleNavItems.map(({ label, to, icon: Icon }) => (
              <NavLink
                key={label}
                to={to}
                onClick={() => setMenuOpen(false)}
                className="flex items-center gap-3 rounded-2xl px-4 py-3 text-sm font-medium text-slate-600 transition hover:bg-slate-100 hover:text-slate-950"
              >
                <Icon className="h-4 w-4" />
                {label}
              </NavLink>
            ))}

            {dropdownItems.map(({ label, to, icon: Icon }) => (
              <NavLink
                key={label}
                to={to}
                onClick={() => setMenuOpen(false)}
                className="flex items-center gap-3 rounded-2xl px-4 py-3 text-sm font-medium text-slate-600 transition hover:bg-slate-100 hover:text-slate-950"
              >
                <Icon className="h-4 w-4" />
                {label}
              </NavLink>
            ))}

            <button
              type="button"
              onClick={handleLogout}
              className="flex items-center gap-3 rounded-2xl px-4 py-3 text-left text-sm font-medium text-rose-600 transition hover:bg-rose-50"
            >
              <LogOut className="h-4 w-4" />
              Logout
            </button>
          </div>
        </div>
      ) : null}
    </header>
  )
}

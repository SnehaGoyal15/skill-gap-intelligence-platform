import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'
import Navbar from './Navbar.jsx'
import Footer from './Footer.jsx'
import ErrorBoundary from '../common/ErrorBoundary.jsx'
import ScrollToTopButton from '../common/ScrollToTopButton.jsx'

const titleMap = {
  '/': 'SGIP Platform',
  '/login': 'Login | SGIP Platform',
  '/register': 'Register | SGIP Platform',
  '/dashboard': 'Dashboard | SGIP Platform',
  '/profile': 'Profile | SGIP Platform',
  '/skills': 'Skills | SGIP Platform',
  '/roles': 'Roles | SGIP Platform',
  '/gap-analysis': 'Gap Analysis | SGIP Platform',
  '/roadmap': 'Roadmap | SGIP Platform',
  '/notifications': 'Notifications | SGIP Platform',
  '/admin': 'Admin | SGIP Platform',
  '/mentor/review': 'Mentor Review | SGIP Platform',
}

export default function Layout({ children }) {
  const location = useLocation()

  useEffect(() => {
    document.title = titleMap[location.pathname] ?? 'SGIP Platform'
  }, [location.pathname])

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />
      <ErrorBoundary>
        <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8">
          <div className="mx-auto w-full max-w-7xl">{children}</div>
        </main>
      </ErrorBoundary>
      <Footer />
      <ScrollToTopButton />
    </div>
  )
}

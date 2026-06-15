import { AppContext } from './appContext.js'
import { useLocalStorage } from '../hooks/useLocalStorage.js'
import { APP_NAME } from '../constants/config.js'

export function AppProvider({ children }) {
  const [menuOpen, setMenuOpen] = useLocalStorage('sgip-menu-open', false)

  const value = {
    appName: APP_NAME ?? 'SGIP Frontend',
    menuOpen,
    setMenuOpen,
  }

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>
}

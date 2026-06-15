import { createRoot } from 'react-dom/client'
import { Toaster } from 'react-hot-toast'
import { AppProvider } from './context/AppContext.jsx'
import AuthProvider from './context/AuthContext.jsx'
import App from './App.jsx'
import './styles/globals.css'

console.log('✅ React app mounted - all click handlers should work')

createRoot(document.getElementById('root')).render(
  <AppProvider>
    <AuthProvider>
      <App />
    </AuthProvider>
    <Toaster
      position="top-right"
      toastOptions={{
        style: {
          background: '#0f172a',
          color: '#f8fafc',
          borderRadius: '16px',
          padding: '12px 16px',
        },
      }}
    />
  </AppProvider>,
)

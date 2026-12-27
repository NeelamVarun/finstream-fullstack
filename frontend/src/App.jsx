
import { useEffect, useRef, useState } from 'react'
import { Client } from '@stomp/stompjs'

import { AuthProvider, useAuth } from './context/AuthContext'
import Login from './pages/Login'
import Dashboard from './pages/Dashboard'
import AdminLogin from './pages/admin/AdminLogin'
import AdminDashboard from './pages/admin/AdminDashboard'

function AppView() {
  const { user } = useAuth()
  const [notification, setNotification] = useState(null)
  const [currentPath, setCurrentPath] = useState(window.location.pathname)
  const timerRef = useRef(null)

  useEffect(() => {
    const handleNavigation = () => {
      setCurrentPath(window.location.pathname)
    }

    window.addEventListener('popstate', handleNavigation)

    return () => {
      window.removeEventListener('popstate', handleNavigation)
    }
  }, [])

  useEffect(() => {
    if (!user) {
      setNotification(null)
      return
    }

    const token = sessionStorage.getItem('finstream_token')
    if (!token) return

    const defaultWsUrl =
      window.location.port === '5173'
        ? 'ws://localhost:8082/ws'
        : `${window.location.protocol === 'https:' ? 'wss' : 'ws'}://${window.location.host}/ws`

    const client = new Client({
      brokerURL:
        import.meta.env.VITE_WS_URL || defaultWsUrl,

      connectHeaders: {
        Authorization: `Bearer ${token}`
      },

      reconnectDelay: 5000,

      onConnect: () => {
        client.subscribe('/user/queue/notifications', (frame) => {
          try {
            const data = JSON.parse(frame.body)
            setNotification(data)
            window.dispatchEvent(new CustomEvent('finstream:refresh'))

            if (timerRef.current) {
              clearTimeout(timerRef.current)
            }

            timerRef.current = setTimeout(() => {
              setNotification(null)
            }, 5000)
          } catch (error) {
            console.error('Invalid notification:', error)
          }
        })
      },

      onStompError: (frame) => {
        console.error('WebSocket STOMP error:', frame.headers.message)
      }
    })

    client.activate()

    return () => {
      if (timerRef.current) {
        clearTimeout(timerRef.current)
      }

      client.deactivate()
    }
  }, [user])

  function navigate(path) {
    window.history.pushState({}, '', path)
    setCurrentPath(path)
  }

  // Admin routes
  if (currentPath === '/admin/login') {
    if (user?.role === 'ADMIN') {
      return <AdminDashboard />
    }

    if (user) {
      return <Login />
    }

    return <AdminLogin />
  }

  if (currentPath === '/admin/dashboard') {
    if (user?.role === 'ADMIN') {
      return <AdminDashboard />
    }

    if (user) {
      return <Login />
    }

    return <AdminLogin />
  }

  // Customer routes
  if (currentPath === '/dashboard') {
    if (user?.role === 'CUSTOMER') {
      return <Dashboard />
    }

    if (user?.role === 'ADMIN') {
      return <AdminDashboard />
    }

    return <Login />
  }

  // Default customer login / dashboard
  const page = user?.role === 'ADMIN'
    ? <AdminDashboard />
    : user?.role === 'CUSTOMER'
      ? <Dashboard />
      : <Login />

  return (
    <>
      {page}

      {notification && (
        <div style={{
          position: 'fixed',
          top: '24px',
          right: '24px',
          zIndex: 9999,
          width: '320px',
          padding: '18px',
          borderRadius: '12px',
          background: '#17251f',
          color: '#ffffff',
          boxShadow: '0 8px 30px rgba(0,0,0,0.25)'
        }}>
          <button
            onClick={() => {
              setNotification(null)
              if (timerRef.current) clearTimeout(timerRef.current)
            }}
            aria-label="Close notification"
            style={{
              position: 'absolute',
              top: '8px',
              right: '12px',
              border: 'none',
              background: 'transparent',
              color: '#ffffff',
              fontSize: '22px',
              cursor: 'pointer'
            }}
          >
            ×
          </button>

          <div style={{
            fontSize: '21px',
            fontWeight: '700',
            marginBottom: '7px'
          }}>
            ₹{Number(notification.amount).toLocaleString('en-IN', {
              minimumFractionDigits: 2,
              maximumFractionDigits: 2
            })}
          </div>

          <div style={{ fontSize: '13px', color: '#d1d5db' }}>
            {notification.message}
          </div>
        </div>
      )}
    </>
  )
}

export default function App() {
  return (
    <AuthProvider>
      <AppView />
    </AuthProvider>
  )
}

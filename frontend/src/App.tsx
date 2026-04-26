import React, { useEffect } from 'react'
import { AppRouter } from './router'
import { useAuthStore } from './store/authStore'

const App: React.FC = () => {
  const initAuth = useAuthStore((s) => s.initAuth)
  const isInitialising = useAuthStore((s) => s.isInitialising)

  useEffect(() => {
    initAuth()
  }, [initAuth])

  if (isInitialising) {
    return (
      <div style={{ minHeight:'100vh', display:'flex', alignItems:'center', justifyContent:'center', background:'var(--bg-secondary)' }}>
        <div style={{ width:36, height:36, borderRadius:'50%', border:'3px solid var(--brand)', borderTopColor:'transparent', animation:'spin 0.8s linear infinite' }} />
      </div>
    )
  }

  return <AppRouter />
}

export default App

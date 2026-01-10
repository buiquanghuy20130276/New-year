import React from 'react'
import { Routes, Route, Navigate } from 'react-router-dom'
import { useAuth } from './contexts/AuthContext'
import Login from './components/Login'
import Dashboard from './components/Dashboard'
import EnvelopeDraw from './components/EnvelopeDraw'
import SpinWheel from './components/SpinWheel'
import Admin from './components/Admin'
import Logs from './components/Logs'

function App() {
  const { user, loading } = useAuth()

  if (loading) {
    return (
      <div className="container">
        <div className="card">
          <h1 className="title">🎊 Loading... 🎊</h1>
        </div>
      </div>
    )
  }

  return (
    <div id="app">
      <Routes>
        <Route 
          path="/" 
          element={user ? <Navigate to="/dashboard" /> : <Login />} 
        />
        <Route 
          path="/dashboard" 
          element={user ? <Dashboard /> : <Navigate to="/" />} 
        />
        <Route 
          path="/envelope" 
          element={user ? <EnvelopeDraw /> : <Navigate to="/" />} 
        />
        <Route 
          path="/spin" 
          element={user ? <SpinWheel /> : <Navigate to="/" />} 
        />
        <Route 
          path="/admin" 
          element={user && user.role === 'admin' ? <Admin /> : <Navigate to="/" />} 
        />
        <Route 
          path="/logs" 
          element={user ? <Logs /> : <Navigate to="/" />} 
        />
      </Routes>
    </div>
  )
}

export default App

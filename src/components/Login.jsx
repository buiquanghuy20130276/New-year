import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'

function Login() {
  const navigate = useNavigate()
  const { login, signup, error, loading } = useAuth()
  
  const [activeTab, setActiveTab] = useState('login')
  const [successMessage, setSuccessMessage] = useState('')
  
  const [loginForm, setLoginForm] = useState({
    email: '',
    password: ''
  })
  
  const [signupForm, setSignupForm] = useState({
    name: '',
    email: '',
    password: ''
  })

  const handleLogin = async (e) => {
    e.preventDefault()
    const result = await login(loginForm.email, loginForm.password)
    if (result.success) {
      navigate('/dashboard')
    }
  }

  const handleSignup = async (e) => {
    e.preventDefault()
    const result = await signup(signupForm.email, signupForm.password, signupForm.name)
    if (result.success) {
      setSuccessMessage('Account created successfully!')
      setTimeout(() => {
        navigate('/dashboard')
      }, 1500)
    }
  }

  return (
    <div className="container">
      <div className="card">
        <h1 className="title">🎊 New Year Fortune 2025 🎊</h1>
        <p className="subtitle">Draw envelopes and spin for your fortune!</p>
        
        {/* Login Form */}
        <form onSubmit={handleLogin}>
          <div className="form-group">
            <input 
              type="email" 
              value={loginForm.email}
              onChange={(e) => setLoginForm({...loginForm, email: e.target.value})}
              placeholder="Email"
              className="form-input"
              required
            />
          </div>
          <div className="form-group">
            <input 
              type="password" 
              value={loginForm.password}
              onChange={(e) => setLoginForm({...loginForm, password: e.target.value})}
              placeholder="Password"
              className="form-input"
              required
            />
          </div>
          <button type="submit" className="btn" disabled={loading}>
            {loading ? 'Đang đăng nhập...' : 'Đăng nhập'}
          </button>
        </form>

        {error && (
          <div className="error-message show">
            {error}
          </div>
        )}
        
        {successMessage && (
          <div className="success-message show">
            {successMessage}
          </div>
        )}
      </div>
    </div>
  )
}

export default Login

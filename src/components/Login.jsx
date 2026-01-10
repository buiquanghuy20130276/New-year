import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'

function Login() {
  const navigate = useNavigate()
  const { login, signup, error, loading } = useAuth()
  
  const [activeTab, setActiveTab] = useState('login')
  const [successMessage, setSuccessMessage] = useState('')
  const [showLoginPassword, setShowLoginPassword] = useState(false)
  const [showSignupPassword, setShowSignupPassword] = useState(false)
  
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
        
        {/* Tabs */}
        <div className="login-tabs" style={{ display: 'flex', gap: '10px', marginBottom: '20px', borderBottom: '2px solid #e9ecef' }}>
          <button
            type="button"
            onClick={() => setActiveTab('login')}
            style={{
              flex: 1,
              padding: '12px',
              background: activeTab === 'login' ? '#667eea' : 'transparent',
              color: activeTab === 'login' ? 'white' : '#667eea',
              border: 'none',
              borderBottom: activeTab === 'login' ? '3px solid #667eea' : '3px solid transparent',
              cursor: 'pointer',
              fontWeight: '600',
              fontSize: '1rem',
              transition: 'all 0.3s ease'
            }}
          >
            Đăng nhập
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('signup')}
            style={{
              flex: 1,
              padding: '12px',
              background: activeTab === 'signup' ? '#667eea' : 'transparent',
              color: activeTab === 'signup' ? 'white' : '#667eea',
              border: 'none',
              borderBottom: activeTab === 'signup' ? '3px solid #667eea' : '3px solid transparent',
              cursor: 'pointer',
              fontWeight: '600',
              fontSize: '1rem',
              transition: 'all 0.3s ease'
            }}
          >
            Đăng ký
          </button>
        </div>
        
        {/* Login Form */}
        {activeTab === 'login' && (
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
              <div className="password-input-wrapper">
                <input 
                  type={showLoginPassword ? 'text' : 'password'}
                  value={loginForm.password}
                  onChange={(e) => setLoginForm({...loginForm, password: e.target.value})}
                  placeholder="Mật khẩu"
                  className="form-input"
                  required
                  style={{ paddingRight: '45px' }}
                />
                <button
                  type="button"
                  onClick={() => setShowLoginPassword(!showLoginPassword)}
                  className="password-toggle-btn"
                >
                  {showLoginPassword ? '👁️' : '👁️‍🗨️'}
                </button>
              </div>
            </div>
            <button type="submit" className="btn" disabled={loading}>
              {loading ? 'Đang đăng nhập...' : 'Đăng nhập'}
            </button>
          </form>
        )}

        {/* Signup Form */}
        {activeTab === 'signup' && (
          <form onSubmit={handleSignup}>
            <div className="form-group">
              <input 
                type="text" 
                value={signupForm.name}
                onChange={(e) => setSignupForm({...signupForm, name: e.target.value})}
                placeholder="Họ tên"
                className="form-input"
                required
              />
            </div>
            <div className="form-group">
              <input 
                type="email" 
                value={signupForm.email}
                onChange={(e) => setSignupForm({...signupForm, email: e.target.value})}
                placeholder="Email"
                className="form-input"
                required
              />
            </div>
            <div className="form-group">
              <div className="password-input-wrapper">
                <input 
                  type={showSignupPassword ? 'text' : 'password'}
                  value={signupForm.password}
                  onChange={(e) => setSignupForm({...signupForm, password: e.target.value})}
                  placeholder="Mật khẩu (tối thiểu 6 ký tự)"
                  className="form-input"
                  required
                  minLength="6"
                  style={{ paddingRight: '45px' }}
                />
                <button
                  type="button"
                  onClick={() => setShowSignupPassword(!showSignupPassword)}
                  className="password-toggle-btn"
                >
                  {showSignupPassword ? '👁️' : '👁️‍🗨️'}
                </button>
              </div>
            </div>
            <button type="submit" className="btn" disabled={loading}>
              {loading ? 'Đang đăng ký...' : 'Đăng ký'}
            </button>
          </form>
        )}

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

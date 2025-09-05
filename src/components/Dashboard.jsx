import React from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'

function Dashboard() {
  const navigate = useNavigate()
  const { user, userName, logout } = useAuth()
  
  const userStats = {
    envelopesDrawn: user?.envelopesDrawn?.length || 0,
    spinsCompleted: user?.spinResults?.length || 0
  }

  const goToEnvelope = () => {
    navigate('/envelope')
  }

  const goToSpin = () => {
    navigate('/spin')
  }

  const handleLogout = async () => {
    const result = await logout()
    if (result.success) {
      navigate('/')
    }
  }

  return (
    <div className="container">
      <div className="user-info">
        <span>👋 Welcome, {userName}!</span>
        <button onClick={handleLogout} className="logout-btn">Logout</button>
      </div>
      
      <div className="card">
        <h1 className="title">🎊 Choose Your Fortune 🎊</h1>
        <p className="subtitle">What would you like to try today?</p>
        
        <div className="options-grid">
          <div className="option-card" onClick={goToEnvelope}>
            <div className="option-icon">✉️</div>
            <h3 className="option-title">Rút phong bao</h3>
            <p className="option-desc">Chọn một phong bao may mắn và khám phá tài lộc năm mới!</p>
          </div>
          
          <div className="option-card" onClick={goToSpin}>
            <div className="option-icon">🎰</div>
            <h3 className="option-title">Vòng quay may mắn</h3>
            <p className="option-desc">Quay bánh xe may mắn để nhận những phần thưởng hấp dẫn!</p>
          </div>
          
          {user?.role === 'admin' && (
            <div className="option-card" onClick={() => navigate('/admin')}>
              <div className="option-icon">⚙️</div>
              <h3 className="option-title">Quản trị</h3>
              <p className="option-desc">Quản lý hệ thống và cài đặt trò chơi</p>
            </div>
          )}
        </div>
        
        {userStats && (
          <div className="stats-section">
            <h3>Your Statistics</h3>
            <div className="stats-grid">
              <div className="stat-item">
                <span className="stat-number">{userStats.envelopesDrawn}</span>
                <span className="stat-label">Envelopes Drawn</span>
              </div>
              <div className="stat-item">
                <span className="stat-number">{userStats.spinsCompleted}</span>
                <span className="stat-label">Spins Completed</span>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

export default Dashboard

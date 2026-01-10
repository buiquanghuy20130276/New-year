import React, { useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'

function Dashboard() {
  const navigate = useNavigate()
  const { user, userName, logout } = useAuth()
  
  const userStats = {
    envelopesDrawn: user?.envelopesDrawn?.length || 0,
    spinsCompleted: user?.spinResults?.length || 0
  }

  // Generate floating icons data once
  const floatingIcons = useMemo(() => {
    const icons = ['🧧', '🎊', '🎉', '💰', '🍀', '⭐', '✨']
    return Array.from({ length: 15 }, (_, i) => ({
      id: i,
      icon: icons[Math.floor(Math.random() * icons.length)],
      left: Math.random() * 100,
      delay: Math.random() * 3,
      duration: 3 + Math.random() * 2
    }))
  }, [])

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
    <div className="container dashboard-page">
      {/* Background decorations */}
      <div className="dashboard-decorations">
        {floatingIcons.map((item) => (
          <div 
            key={item.id} 
            className="floating-icon"
            style={{
              left: `${item.left}%`,
              animationDelay: `${item.delay}s`,
              animationDuration: `${item.duration}s`
            }}
          >
            {item.icon}
          </div>
        ))}
      </div>

      <div className="user-info dashboard-header">
        <div className="welcome-section">
          <span className="welcome-icon">👋</span>
          <span className="welcome-text">Chào mừng, <strong>{userName}</strong>!</span>
        </div>
        <button onClick={handleLogout} className="logout-btn">Đăng xuất</button>
      </div>
      
      <div className="card dashboard-card">
        <div className="dashboard-title-section">
          <h1 className="title dashboard-title">
            <span className="title-icon">🎊</span>
            <span className="title-text">Chọn Vận May Của Bạn</span>
            <span className="title-icon">🎊</span>
          </h1>
          <p className="subtitle dashboard-subtitle">
            Khám phá tài lộc và may mắn năm mới 2025! 🧧✨
          </p>
        </div>
        
        <div className="options-grid">
          <div className="option-card envelope-option" onClick={goToEnvelope}>
            <div className="option-card-bg"></div>
            <div className="option-icon-wrapper">
              <div className="option-icon">🧧</div>
              <div className="icon-sparkles">
                {[...Array(6)].map((_, i) => (
                  <span key={i} className="sparkle">✨</span>
                ))}
              </div>
            </div>
            <h3 className="option-title">Rút Lì Xì May Mắn</h3>
            <p className="option-desc">Chọn một phong bao đỏ và khám phá tài lộc năm mới của bạn!</p>
            <div className="option-badge">🎁 Tài Lộc</div>
          </div>
          
          <div className="option-card spin-option" onClick={goToSpin}>
            <div className="option-card-bg"></div>
            <div className="option-icon-wrapper">
              <div className="option-icon">🎰</div>
              <div className="icon-sparkles">
                {[...Array(6)].map((_, i) => (
                  <span key={i} className="sparkle">⭐</span>
                ))}
              </div>
            </div>
            <h3 className="option-title">Vòng Quay May Mắn</h3>
            <p className="option-desc">Quay bánh xe may mắn để nhận những phần thưởng hấp dẫn!</p>
            <div className="option-badge">🎯 Thử Vận</div>
          </div>
          
          <div className="option-card logs-option" onClick={() => navigate('/logs')}>
            <div className="option-card-bg"></div>
            <div className="option-icon-wrapper">
              <div className="option-icon">📋</div>
              <div className="icon-sparkles">
                {[...Array(6)].map((_, i) => (
                  <span key={i} className="sparkle">📊</span>
                ))}
              </div>
            </div>
            <h3 className="option-title">Lịch Sử Rút Thưởng</h3>
            <p className="option-desc">Xem tất cả các lần rút lì xì và quay vòng may mắn</p>
            <div className="option-badge">📝 Logs</div>
          </div>

          {user?.role === 'admin' && (
            <div className="option-card admin-option" onClick={() => navigate('/admin')}>
              <div className="option-card-bg"></div>
              <div className="option-icon-wrapper">
                <div className="option-icon">👑</div>
                <div className="icon-sparkles">
                  {[...Array(6)].map((_, i) => (
                    <span key={i} className="sparkle">💎</span>
                  ))}
                </div>
              </div>
              <h3 className="option-title">Quản Trị Hệ Thống</h3>
              <p className="option-desc">Quản lý người dùng và cài đặt trò chơi</p>
              <div className="option-badge">⚙️ Admin</div>
            </div>
          )}
        </div>
        
        {userStats && (
          <div className="stats-section">
            <div className="stats-header">
              <h3 className="stats-title">📊 Thống Kê Của Bạn</h3>
            </div>
            <div className="stats-grid">
              <div className="stat-item stat-envelope">
                <div className="stat-icon">🧧</div>
                <div className="stat-content">
                  <span className="stat-number">{userStats.envelopesDrawn}</span>
                  <span className="stat-label">Phong Bao Đã Rút</span>
                </div>
                <div className="stat-glow"></div>
              </div>
              <div className="stat-item stat-spin">
                <div className="stat-icon">🎰</div>
                <div className="stat-content">
                  <span className="stat-number">{userStats.spinsCompleted}</span>
                  <span className="stat-label">Lần Quay Hoàn Thành</span>
                </div>
                <div className="stat-glow"></div>
              </div>
            </div>
          </div>
        )}

        <div className="dashboard-footer">
          <p className="footer-text">
            <span className="footer-icon">🍀</span>
            Chúc bạn năm mới an khang thịnh vượng, vạn sự như ý!
            <span className="footer-icon">🍀</span>
          </p>
        </div>
      </div>
    </div>
  )
}

export default Dashboard

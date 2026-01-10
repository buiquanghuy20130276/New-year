import React, { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import { doc, updateDoc, arrayUnion, getDoc, collection, getDocs } from 'firebase/firestore'
import { db } from '../firebase.js'

function SpinWheel() {
  const navigate = useNavigate()
  const { user, userName, logout } = useAuth()
  
  // Helper function to check if user is admin
  const isAdmin = () => {
    const role = user?.role
    return role && (role.toLowerCase() === 'admin')
  }
  
  // Debug: Log user role
  useEffect(() => {
    console.log('SpinWheel - User:', user)
    console.log('SpinWheel - User role:', user?.role)
    console.log('SpinWheel - Is Admin:', isAdmin())
  }, [user])
  
  const [isSpinning, setIsSpinning] = useState(false)
  const [rotation, setRotation] = useState(0)
  const [result, setResult] = useState(null)
  const [wheelSegments, setWheelSegments] = useState([])
  const [availableSegments, setAvailableSegments] = useState([])
  const [loading, setLoading] = useState(true)
  const [hasSpun, setHasSpun] = useState(false)
  const [showResetDialog, setShowResetDialog] = useState(false)
  const [users, setUsers] = useState([])
  const [resetSearchTerm, setResetSearchTerm] = useState('')
  const [resetting, setResetting] = useState(false)
  const [spinHistory, setSpinHistory] = useState([]) // History of all spins

  useEffect(() => {
    if (user) {
      loadSpinSettings()
      checkUserSpinStatus()
      loadSpinHistory()
    }
  }, [user])

  const checkUserSpinStatus = async () => {
    if (!user) return
    
    try {
      const userDoc = await getDoc(doc(db, 'users', user.uid))
      if (userDoc.exists()) {
        const userData = userDoc.data()
        const spinResults = userData.spinResults || []
        if (spinResults.length > 0) {
          setHasSpun(true)
          // Get the most recent result
          const latestResult = spinResults[spinResults.length - 1]
          // Create result object from stored data
          const resultSegment = {
            id: 'previous',
            name: latestResult.segmentName || '',
            amount: latestResult.amount,
            formatted: latestResult.formatted || new Intl.NumberFormat('vi-VN').format(latestResult.amount) + ' ₫',
            isComplete: false
          }
          setResult(resultSegment)
        }
      }
    } catch (error) {
      console.error('Error checking user spin status:', error)
    }
  }

  const loadSpinHistory = async () => {
    try {
      const usersSnapshot = await getDocs(collection(db, 'users'))
      const historyList = []
      
      usersSnapshot.forEach((userDoc) => {
        const userData = userDoc.data()
        const spinResults = userData.spinResults || []
        
        spinResults.forEach((spinResult) => {
          historyList.push({
            id: `${userDoc.id}-${spinResult.timestamp?.seconds || Date.now()}`,
            userId: userDoc.id,
            userName: userData.name || userData.email?.split('@')[0] || 'Unknown',
            userEmail: userData.email,
            amount: spinResult.amount,
            formatted: spinResult.formatted || new Intl.NumberFormat('vi-VN').format(spinResult.amount) + ' ₫',
            segmentName: spinResult.segmentName || '',
            timestamp: spinResult.timestamp || spinResult.date || new Date(),
            date: spinResult.date || ''
          })
        })
      })
      
      // Sort by timestamp (newest first)
      historyList.sort((a, b) => {
        const dateA = a.timestamp?.toDate ? a.timestamp.toDate() : new Date(a.timestamp)
        const dateB = b.timestamp?.toDate ? b.timestamp.toDate() : new Date(b.timestamp)
        return dateB - dateA
      })
      
      setSpinHistory(historyList)
    } catch (error) {
      console.error('Error loading spin history:', error)
    }
  }

  const loadSpinSettings = async () => {
    try {
      const settingsDoc = await getDoc(doc(db, 'settings', 'game'))
      if (settingsDoc.exists()) {
        const data = settingsDoc.data()
        const { spinSettings } = data
        
        if (spinSettings) {
          // Generate segments with custom values or random values
          const { quantity = 8, minValue = 10000, maxValue = 100000, step = 10000, valuePrefix = '₫', cellValues } = spinSettings
          const colors = ['#4CAF50', '#2196F3', '#FF9800', '#00BCD4', '#E91E63', '#9C27B0', '#FF5722', '#3F51B5', '#795548', '#607D8B', '#FF6B6B', '#4ECDC4']
          const generatedSegments = []
          
          for (let i = 0; i < quantity; i++) {
            let value
            // Use custom value if available, otherwise generate random
            if (cellValues && Array.isArray(cellValues) && cellValues[i] !== undefined) {
              value = cellValues[i]
            } else {
              // Generate random value within range, respecting step
              const range = maxValue - minValue
              const steps = Math.floor(range / step)
              const randomStep = Math.floor(Math.random() * (steps + 1))
              value = minValue + (randomStep * step)
            }
            
            generatedSegments.push({
              id: `segment-${i}`,
              name: '',
              amount: value,
              color: colors[i % colors.length],
              formatted: new Intl.NumberFormat('vi-VN').format(value) + ' ' + valuePrefix
            })
          }
          setWheelSegments(generatedSegments)
          setAvailableSegments(generatedSegments)
        }
      } else {
        // Default segments if no settings found
        const defaultSegments = [
          { id: 'default-0', name: 'Phần thưởng 1', amount: 50000, color: '#4CAF50', formatted: '50.000 ₫' },
          { id: 'default-1', name: 'Phần thưởng 2', amount: 100000, color: '#2196F3', formatted: '100.000 ₫' },
          { id: 'default-2', name: 'Phần thưởng 3', amount: 200000, color: '#FF9800', formatted: '200.000 ₫' },
          { id: 'default-3', name: 'Phần thưởng 4', amount: 500000, color: '#00BCD4', formatted: '500.000 ₫' },
          { id: 'default-4', name: 'Phần thưởng 5', amount: 1000000, color: '#E91E63', formatted: '1.000.000 ₫' },
          { id: 'default-5', name: 'Phần thưởng 6', amount: 2000000, color: '#9C27B0', formatted: '2.000.000 ₫' },
          { id: 'default-6', name: 'Phần thưởng 7', amount: 5000000, color: '#FF5722', formatted: '5.000.000 ₫' },
          { id: 'default-7', name: 'Phần thưởng 8', amount: 10000000, color: '#3F51B5', formatted: '10.000.000 ₫' }
        ]
        setWheelSegments(defaultSegments)
        setAvailableSegments(defaultSegments)
      }
    } catch (error) {
      console.error('Error loading spin settings:', error)
      // Use default segments on error
      const defaultSegments = [
        { id: 'error-0', name: 'Phần thưởng 1', amount: 50000, color: '#4CAF50', formatted: '50.000 ₫' },
        { id: 'error-1', name: 'Phần thưởng 2', amount: 100000, color: '#2196F3', formatted: '100.000 ₫' },
        { id: 'error-2', name: 'Phần thưởng 3', amount: 200000, color: '#FF9800', formatted: '200.000 ₫' },
        { id: 'error-3', name: 'Phần thưởng 4', amount: 500000, color: '#00BCD4', formatted: '500.000 ₫' },
        { id: 'error-4', name: 'Phần thưởng 5', amount: 1000000, color: '#E91E63', formatted: '1.000.000 ₫' },
        { id: 'error-5', name: 'Phần thưởng 6', amount: 2000000, color: '#9C27B0', formatted: '2.000.000 ₫' },
        { id: 'error-6', name: 'Phần thưởng 7', amount: 5000000, color: '#FF5722', formatted: '5.000.000 ₫' },
        { id: 'error-7', name: 'Phần thưởng 8', amount: 10000000, color: '#3F51B5', formatted: '10.000.000 ₫' }
      ]
      setWheelSegments(defaultSegments)
      setAvailableSegments(defaultSegments)
    } finally {
      setLoading(false)
    }
  }

  const spinWheel = () => {
    if (isSpinning || availableSegments.length === 0) return
    if (hasSpun) {
      alert('Bạn đã quay rồi! Vui lòng liên hệ admin để reset quyền quay.')
      return
    }
    
    setIsSpinning(true)
    setResult(null)
    
    // Generate random rotation (multiple full spins + random position)
    const spins = 5 + Math.random() * 5 // 5-10 full spins
    const finalPosition = Math.random() * 360
    const totalRotation = rotation + (spins * 360) + finalPosition
    
    setRotation(totalRotation)
    
    // Calculate which segment was selected
    // Pointer is at top, segments start from top and go clockwise
    // Need to account for wheel rotation direction
    const normalizedRotation = totalRotation % 360
    const segmentAngle = 360 / availableSegments.length
    // Since wheel rotates clockwise but we want to match visual position
    const reversedRotation = (360 - normalizedRotation) % 360
    const segmentIndex = Math.floor(reversedRotation / segmentAngle) % availableSegments.length
    
    setTimeout(() => {
      setIsSpinning(false)
      const selectedSegment = availableSegments[segmentIndex]
      setResult(selectedSegment)
      saveSpinResult(selectedSegment)
      setHasSpun(true)
    }, 4000)
  }

  const saveSpinResult = async (spinResult) => {
    if (!user || !spinResult) return
    
    try {
      const result = {
        amount: spinResult.amount,
        formatted: spinResult.formatted,
        segmentName: spinResult.name || '',
        timestamp: new Date(),
        date: new Date().toISOString().split('T')[0]
      }
      
      await updateDoc(doc(db, 'users', user.uid), {
        spinResults: arrayUnion(result)
      })
      
      // Reload spin history after saving
      await loadSpinHistory()
    } catch (error) {
      console.error('Error saving spin result:', error)
    }
  }

  const spinAgain = () => {
    setResult(null)
  }

  const resetWheel = () => {
    setAvailableSegments([...wheelSegments])
    setResult(null)
    setRotation(0)
  }

  const goBack = () => {
    navigate('/dashboard')
  }

  const handleLogout = async () => {
    const result = await logout()
    if (result.success) {
      navigate('/')
    }
  }

  const loadUsers = async () => {
    try {
      const usersSnapshot = await getDocs(collection(db, 'users'))
      const usersList = []
      usersSnapshot.forEach((userDoc) => {
        const userData = userDoc.data()
        usersList.push({
          id: userDoc.id,
          name: userData.name || userData.email?.split('@')[0] || 'Unknown',
          email: userData.email,
          spinResults: userData.spinResults || []
        })
      })
      setUsers(usersList)
    } catch (error) {
      console.error('Error loading users:', error)
    }
  }

  const handleOpenResetDialog = async () => {
    setShowResetDialog(true)
    await loadUsers()
  }

  const handleResetUserSpin = async (userId) => {
    if (!window.confirm('Bạn có chắc muốn reset quyền quay cho user này?')) {
      return
    }
    
    setResetting(true)
    try {
      await updateDoc(doc(db, 'users', userId), {
        spinResults: []
      })
      
      // If resetting current user, update local state
      if (userId === user.uid) {
        setHasSpun(false)
        setResult(null)
      }
      
      await loadUsers()
      await loadSpinHistory() // Reload spin history after reset
      alert('Reset quyền quay thành công!')
    } catch (error) {
      console.error('Reset user spin error:', error)
      alert('Lỗi reset: ' + error.message)
    } finally {
      setResetting(false)
    }
  }

  if (loading) {
    return (
      <div className="spin-wheel-container">
        <div className="spin-wheel-card">
          <div className="loading-spinner">
            <div className="spinner"></div>
            <h1 className="loading-title">Đang tải... </h1>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="spin-wheel-container">
      {/* Header */}
      <div className="spin-wheel-header">
        <button onClick={goBack} className="back-button">
          <span className="back-icon">←</span>
          <span className="back-text">Về trang chủ</span>
        </button>
        
        <div className="user-profile">
          <div className="user-avatar">
            {user?.imageUrl ? (
              <img src={user.imageUrl} alt={userName} />
            ) : (
              <div className="avatar-placeholder">
                {user?.name?.charAt(0)?.toUpperCase() || user?.email?.charAt(0)?.toUpperCase() || 'U'}
              </div>
            )}
          </div>
          <span className="user-name">{userName}</span>
        </div>
        
        <button onClick={handleLogout} className="logout-button">
          <span className="logout-icon"></span>
          <span className="logout-text">Logout</span>
        </button>
      </div>

      {/* Main Content */}
      <div className="spin-wheel-card">
        {/* Title Section */}
        <div className="title-section">
          <h1 className="main-title">
            <span className="title-icon"></span>
            <span className="title-text">Spin the Wheel of Fortune</span>
          </h1>
          <p className="subtitle">Give it a spin and see what fortune awaits you!</p>
        </div>

        {/* Wheel Section */}
        <div className="wheel-section">
          <div className="wheel-container">
            <div className="wheel-pointer">
              <div className="pointer-arrow">▼</div>
            </div>
            
            <div className="wheel-wrapper">
              <svg 
                className={`wheel ${isSpinning ? 'spinning' : ''}`} 
                style={{ transform: `rotate(${rotation}deg)` }} 
                width="600" 
                height="600"
                viewBox="0 0 600 600"
              >
                {/* Outer ring for visual enhancement */}
                <circle cx="300" cy="300" r="290" fill="none" stroke="#E0E0E0" strokeWidth="10"/>
                
                {availableSegments.map((segment, index) => {
                  const segmentAngle = 360 / availableSegments.length
                  const startAngle = index * segmentAngle - 90 // Start from top (12 o'clock)
                  const endAngle = (index + 1) * segmentAngle - 90
                  const startAngleRad = (startAngle * Math.PI) / 180
                  const endAngleRad = (endAngle * Math.PI) / 180
                  
                  const radius = 270
                  const x1 = 300 + radius * Math.cos(startAngleRad)
                  const y1 = 300 + radius * Math.sin(startAngleRad)
                  const x2 = 300 + radius * Math.cos(endAngleRad)
                  const y2 = 300 + radius * Math.sin(endAngleRad)
                  
                  const largeArcFlag = segmentAngle > 180 ? 1 : 0
                  
                  const textAngle = startAngle + segmentAngle / 2
                  const textAngleRad = (textAngle * Math.PI) / 180
                  const textRadius = 180
                  const textX = 300 + textRadius * Math.cos(textAngleRad)
                  const textY = 300 + textRadius * Math.sin(textAngleRad)
                  
                  return (
                    <g key={index}>
                      <path
                        d={`M 300 300 L ${x1} ${y1} A ${radius} ${radius} 0 ${largeArcFlag} 1 ${x2} ${y2} Z`}
                        fill={segment.color}
                        stroke="#fff"
                        strokeWidth="4"
                      />
                      <text
                        x={textX}
                        y={textY}
                        fill="white"
                        fontSize="28"
                        fontWeight="900"
                        textAnchor="middle"
                        dominantBaseline="middle"
                        transform={`rotate(${textAngle}, ${textX}, ${textY})`}
                        style={{ textShadow: '0 2px 4px rgba(0,0,0,0.7)' }}
                      >
                        {segment.formatted}
                      </text>
                    </g>
                  )
                })}
                {/* Center circle with enhanced design */}
                <circle cx="300" cy="300" r="45" fill="url(#centerGradient)" stroke="#FF6B00" strokeWidth="6"/>
                <circle cx="300" cy="300" r="38" fill="#FFD700" stroke="#FF8C00" strokeWidth="3"/>
                {/* Center gradient definition */}
                <defs>
                  <radialGradient id="centerGradient" cx="50%" cy="50%" r="50%">
                    <stop offset="0%" stopColor="#FFD700" stopOpacity="1"/>
                    <stop offset="100%" stopColor="#FF8C00" stopOpacity="1"/>
                  </radialGradient>
                </defs>
              </svg>
            </div>
          </div>
        </div>

        {/* Status Information */}
        <div className="wheel-status">
          <div className="status-item">
            <span className="status-label">Còn lại:</span>
            <span className="status-value">{availableSegments.length} ô</span>
          </div>
          <div className="status-item">
            <span className="status-label">Tổng cộng:</span>
            <span className="status-value">{wheelSegments.length} ô</span>
          </div>
        </div>

        {/* Spin Button */}
        {!hasSpun && (
          <div className="spin-controls">
            <button 
              onClick={spinWheel} 
              className={`spin-button ${isSpinning ? 'spinning' : ''}`}
              disabled={isSpinning || availableSegments.length === 0 || hasSpun}
            >
              <span className="button-icon"></span>
              <span className="button-text">
                {isSpinning ? 'Đang quay...' : 
                 availableSegments.length === 0 ? 'Đã quay hết!' : 
                 'QUAY VÒNG QUAY!'}
              </span>
            </button>
          </div>
        )}

        {/* Result Display */}
        {result && (
          <div className="result-section">
            <div className="result-animation">
                              <div className={`result-card ${result.isComplete ? 'complete' : ''}`}>
                  <div className="result-header">
                    <div className="result-icon">{result.isComplete ? '🎉' : '🎯'}</div>
                    <div className="result-title">{result.name}</div>
                  </div>
                  {!result.isComplete && <div className="result-amount">{result.formatted}</div>}
                  <div className="result-message">
                    {result.isComplete ? (
                      <>
                        <p>🎊 Chúc mừng! 🎊</p>
                        <p>Tất cả phần thưởng đã được quay hết!</p>
                        <p>Bạn có thể làm mới vòng quay để bắt đầu lại</p>
                      </>
                    ) : (
                      <>
                        <p>Chúc mừng bạn đã trúng!</p>
                        <p>May mắn đang mỉm cười với bạn</p>
                      </>
                    )}
                  </div>
                </div>
            </div>
            
            <div className="result-actions">
              <button onClick={goBack} className="action-button secondary">
                <span className="action-icon"></span>
                <span>Về trang chủ</span>
              </button>
              {isAdmin() && (
                <button 
                  onClick={handleOpenResetDialog}
                  className="action-button secondary"
                  disabled={resetting}
                >
                  <span className="action-icon">🔄</span>
                  <span>Reset</span>
                </button>
              )}
            </div>
            {hasSpun && (
              <div className="already-spun-info" style={{ marginTop: '20px', textAlign: 'center', padding: '15px', background: 'rgba(255, 193, 7, 0.1)', borderRadius: '10px' }}>
                <p style={{ color: '#856404', fontSize: '0.9rem', marginBottom: '10px' }}>
                  {isAdmin() 
                    ? 'Bạn đã quay. Bạn có thể reset quyền quay để quay lại.'
                    : 'Bạn đã quay. Vui lòng liên hệ admin để reset nếu muốn quay lại.'}
                </p>
                {isAdmin() && (
                  <button 
                    onClick={handleOpenResetDialog}
                    className="btn-reset-envelopes"
                    disabled={resetting}
                    style={{ marginTop: '10px' }}
                  >
                    🔄 Reset quyền quay
                  </button>
                )}
              </div>
            )}
          </div>
        )}

        {/* Spin History Section */}
        <div className="spin-history-section" style={{ marginTop: '40px', padding: '20px', background: 'rgba(255, 255, 255, 0.95)', borderRadius: '20px', boxShadow: '0 4px 15px rgba(0, 0, 0, 0.1)' }}>
          <h3 style={{ marginBottom: '20px', color: '#667eea', fontSize: '1.5rem', fontWeight: '700', textAlign: 'center' }}>
            📋 Lịch Sử Quay Vòng Quay
          </h3>
          {spinHistory.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '40px', color: '#666' }}>
              <div style={{ fontSize: '3rem', marginBottom: '15px' }}>📭</div>
              <p>Chưa có lịch sử quay nào.</p>
            </div>
          ) : (
            <div className="spin-history-list" style={{ maxHeight: '500px', overflowY: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                <thead>
                  <tr style={{ background: '#f8f9fa', borderBottom: '2px solid #e9ecef' }}>
                    <th style={{ padding: '12px', textAlign: 'left', color: '#667eea', fontWeight: '600' }}>Thời gian</th>
                    <th style={{ padding: '12px', textAlign: 'left', color: '#667eea', fontWeight: '600' }}>Người dùng</th>
                    <th style={{ padding: '12px', textAlign: 'right', color: '#667eea', fontWeight: '600' }}>Giá trị</th>
                  </tr>
                </thead>
                <tbody>
                  {spinHistory.map((item) => {
                    const timestamp = item.timestamp?.toDate ? item.timestamp.toDate() : new Date(item.timestamp)
                    const isCurrentUser = item.userId === user?.uid
                    return (
                      <tr 
                        key={item.id} 
                        style={{ 
                          borderBottom: '1px solid #e9ecef',
                          background: isCurrentUser ? 'rgba(102, 126, 234, 0.05)' : 'transparent'
                        }}
                      >
                        <td style={{ padding: '12px', color: '#333' }}>
                          {timestamp.toLocaleString('vi-VN', {
                            year: 'numeric',
                            month: '2-digit',
                            day: '2-digit',
                            hour: '2-digit',
                            minute: '2-digit',
                            second: '2-digit'
                          })}
                        </td>
                        <td style={{ padding: '12px', color: '#333' }}>
                          <div style={{ fontWeight: isCurrentUser ? '600' : '400', color: isCurrentUser ? '#667eea' : '#333' }}>
                            {item.userName}
                            {isCurrentUser && <span style={{ marginLeft: '8px', fontSize: '0.85rem', color: '#667eea' }}>(Bạn)</span>}
                          </div>
                          <div style={{ fontSize: '0.85rem', color: '#666' }}>{item.userEmail}</div>
                        </td>
                        <td style={{ padding: '12px', textAlign: 'right', fontWeight: '700', color: '#28a745', fontSize: '1.1rem' }}>
                          {item.formatted}
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Reset User Spin Dialog */}
      {showResetDialog && (
        <div className="delete-dialog-overlay" onClick={() => setShowResetDialog(false)}>
          <div className="delete-dialog" onClick={(e) => e.stopPropagation()}>
            <div className="delete-dialog-header">
              <h3 className="delete-dialog-title">🔄 Reset quyền quay</h3>
              <button 
                className="delete-dialog-close"
                onClick={() => setShowResetDialog(false)}
                disabled={resetting}
              >
                ✕
              </button>
            </div>
            <div className="delete-dialog-content">
              <p className="delete-dialog-question">
                Chọn user để reset quyền quay
              </p>
              <div className="form-field" style={{ marginBottom: '20px' }}>
                <input
                  type="text"
                  placeholder="🔍 Tìm kiếm user..."
                  value={resetSearchTerm}
                  onChange={(e) => setResetSearchTerm(e.target.value)}
                  className="logs-search-input"
                />
              </div>
              <div className="reset-user-list" style={{ maxHeight: '400px', overflowY: 'auto' }}>
                {users
                  .filter(u => {
                    const searchLower = resetSearchTerm.toLowerCase()
                    return (
                      u.name?.toLowerCase().includes(searchLower) ||
                      u.email?.toLowerCase().includes(searchLower)
                    )
                  })
                  .map((userItem) => (
                    <div key={userItem.id} className="reset-user-item">
                      <div className="reset-user-info">
                        <div className="reset-user-name">{userItem.name || userItem.email}</div>
                        <div className="reset-user-email">{userItem.email}</div>
                        <div className="reset-user-status">
                          {userItem.spinResults && userItem.spinResults.length > 0 ? (
                            <span className="status-badge has-spun">Đã quay ({userItem.spinResults.length} lần)</span>
                          ) : (
                            <span className="status-badge not-spun">Chưa quay</span>
                          )}
                        </div>
                      </div>
                      <button
                        className="btn-reset-user"
                        onClick={() => handleResetUserSpin(userItem.id)}
                        disabled={resetting || !userItem.spinResults || userItem.spinResults.length === 0}
                      >
                        {resetting ? 'Đang reset...' : '🔄 Reset'}
                      </button>
                    </div>
                  ))}
                {users.filter(u => {
                  const searchLower = resetSearchTerm.toLowerCase()
                  return (
                    u.name?.toLowerCase().includes(searchLower) ||
                    u.email?.toLowerCase().includes(searchLower)
                  )
                }).length === 0 && (
                  <div className="empty-state">Không tìm thấy user nào</div>
                )}
              </div>
            </div>
            <div className="delete-dialog-actions">
              <button
                className="btn-dialog-cancel"
                onClick={() => setShowResetDialog(false)}
                disabled={resetting}
              >
                Đóng
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default SpinWheel

import React, { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import { doc, updateDoc, arrayUnion, getDoc, collection, getDocs } from 'firebase/firestore'
import { db } from '../firebase.js'

function EnvelopeDraw() {
  const navigate = useNavigate()
  const { user, userName, logout } = useAuth()
  
  // Helper function to check if user is admin
  const isAdmin = () => {
    const role = user?.role
    return role && (role.toLowerCase() === 'admin')
  }
  
  // Debug: Log user role
  useEffect(() => {
    console.log('EnvelopeDraw - User:', user)
    console.log('EnvelopeDraw - User role:', user?.role)
    console.log('EnvelopeDraw - Is Admin:', isAdmin())
  }, [user])
  
  const [envelopes, setEnvelopes] = useState([])
  const [drawnEnvelopes, setDrawnEnvelopes] = useState([]) // Track drawn envelopes
  const [selectedEnvelope, setSelectedEnvelope] = useState(null)
  const [isRevealed, setIsRevealed] = useState(false)
  const [isOpening, setIsOpening] = useState(false)
  const [envelopeCards, setEnvelopeCards] = useState([])
  const [selectedCard, setSelectedCard] = useState(null)
  const [loading, setLoading] = useState(true)
  const [envelopeSettings, setEnvelopeSettings] = useState(null)
  const [hasDrawn, setHasDrawn] = useState(false) // Track if user has drawn
  const [previousResult, setPreviousResult] = useState(null) // Store previous draw result
  const [showResetDialog, setShowResetDialog] = useState(false)
  const [users, setUsers] = useState([])
  const [resetSearchTerm, setResetSearchTerm] = useState('')
  const [resetting, setResetting] = useState(false)

  useEffect(() => {
    if (user) {
      loadEnvelopeSettings()
      checkUserEnvelopeStatus()
      if (isAdmin()) {
        loadUsers()
      }
    }
  }, [user])

  const checkUserEnvelopeStatus = async () => {
    if (!user) return
    
    try {
      const userDoc = await getDoc(doc(db, 'users', user.uid))
      if (userDoc.exists()) {
        const userData = userDoc.data()
        const envelopeResults = userData.envelopeResults || []
        if (envelopeResults.length > 0) {
          setHasDrawn(true)
          // Get the most recent result
          const latestResult = envelopeResults[envelopeResults.length - 1]
          setPreviousResult(latestResult)
          // Set selected envelope and card for display
          if (latestResult.card) {
            setSelectedCard(latestResult.card)
          }
          // Create envelope object from result
          const resultEnvelope = {
            id: 'previous',
            amount: latestResult.amount,
            display: latestResult.amount >= 1000000 ? `${latestResult.amount/1000000}M` : `${latestResult.amount/1000}K`,
            formatted: latestResult.formatted || new Intl.NumberFormat('vi-VN', { 
              style: 'currency', 
              currency: 'VND' 
            }).format(latestResult.amount)
          }
          setSelectedEnvelope(resultEnvelope)
          setIsRevealed(true)
        }
      }
    } catch (error) {
      console.error('Error checking user envelope status:', error)
    }
  }

  const loadEnvelopeSettings = async () => {
    try {
      const settingsDoc = await getDoc(doc(db, 'settings', 'game'))
      if (settingsDoc.exists()) {
        const data = settingsDoc.data()
        const envelopeSettingsData = data.envelopeSettings
        setEnvelopeSettings(envelopeSettingsData)
        setEnvelopeCards(data.envelopeCards || [])
        generateEnvelopes(envelopeSettingsData, envelopeSettingsData?.envelopeValues)
      } else {
        // Default settings
        const defaultSettings = {
          quantity: 8,
          minValue: 10000,
          maxValue: 100000,
          step: 10000
        }
        setEnvelopeSettings(defaultSettings)
        generateEnvelopes(defaultSettings)
      }
    } catch (error) {
      console.error('Error loading envelope settings:', error)
      // Use default settings on error
      const defaultSettings = {
        quantity: 8,
        minValue: 10000,
        maxValue: 100000,
        step: 10000
      }
      setEnvelopeSettings(defaultSettings)
      generateEnvelopes(defaultSettings)
    } finally {
      setLoading(false)
    }
  }
  
  const generateCurrencyValues = (settings, customValues) => {
    if (!settings) return []
    
    const { quantity, minValue, maxValue, step } = settings
    const values = []
    
    // Use custom values if available, otherwise generate random values based on settings
    if (customValues && Array.isArray(customValues) && customValues.length === quantity) {
      // Use custom values
      for (let i = 0; i < quantity; i++) {
        const value = customValues[i]
        values.push({
          amount: value,
          display: value >= 1000000 ? `${value/1000000}M` : `${value/1000}K`,
          formatted: new Intl.NumberFormat('vi-VN', { 
            style: 'currency', 
            currency: 'VND' 
          }).format(value)
        })
      }
    } else {
      // Generate random values based on settings
      for (let i = 0; i < quantity; i++) {
        const range = maxValue - minValue
        const steps = Math.floor(range / step)
        const randomStep = Math.floor(Math.random() * (steps + 1))
        const value = minValue + (randomStep * step)
        values.push({
          amount: value,
          display: value >= 1000000 ? `${value/1000000}M` : `${value/1000}K`,
          formatted: new Intl.NumberFormat('vi-VN', { 
            style: 'currency', 
            currency: 'VND' 
          }).format(value)
        })
      }
    }
    
    // Shuffle the values for randomness
    return values.sort(() => Math.random() - 0.5)
  }

  const generateEnvelopes = (settings, customValues) => {
    if (!settings) {
      console.error('generateEnvelopes: settings is null or undefined')
      return
    }
    
    const currencyValues = generateCurrencyValues(settings, customValues)
    console.log('generateEnvelopes - currencyValues:', currencyValues)
    console.log('generateEnvelopes - settings.quantity:', settings.quantity)
    
    const newEnvelopes = Array.from({ length: settings.quantity }, (_, index) => ({
      id: index + 1,
      ...currencyValues[index % currencyValues.length]
    }))
    console.log('generateEnvelopes - newEnvelopes:', newEnvelopes)
    setEnvelopes(newEnvelopes)
  }

  const selectEnvelope = async (envelope) => {
    if (isOpening || hasDrawn) return // Prevent if already drawn
    
    // Add envelope to drawn list (will be removed from display)
    setDrawnEnvelopes(prev => [...prev, envelope.id])
    
    setSelectedEnvelope(envelope)
    setIsOpening(true)
    
    // Select random card from settings
    let randomCard = null
    if (envelopeCards.length > 0) {
      randomCard = envelopeCards[Math.floor(Math.random() * envelopeCards.length)]
      setSelectedCard(randomCard)
    }
    
    // Simulate opening animation
    setTimeout(async () => {
      setIsRevealed(true)
      setIsOpening(false)
      setHasDrawn(true) // Mark as drawn
      
      // Save result to user's history
      try {
        await updateDoc(doc(db, 'users', user.uid), {
          envelopeResults: arrayUnion({
            amount: envelope.amount,
            timestamp: new Date(),
            formatted: envelope.formatted,
            card: randomCard
          })
        })
      } catch (error) {
        console.error('Error saving envelope result:', error)
      }
    }, 2000)
  }

  const openEnvelope = async () => {
    if (!selectedEnvelope) return
    
    setIsOpening(true)
    
    // Select random card from settings
    if (envelopeCards.length > 0) {
      const randomCard = envelopeCards[Math.floor(Math.random() * envelopeCards.length)]
      setSelectedCard(randomCard)
    }
    
    // Simulate opening animation
    setTimeout(async () => {
      setIsRevealed(true)
      setIsOpening(false)
      
      // Save result to user's history
      try {
        await updateDoc(doc(db, 'users', user.uid), {
          envelopeResults: arrayUnion({
            amount: selectedEnvelope.amount,
            timestamp: new Date(),
            formatted: selectedEnvelope.formatted,
            card: selectedCard
          })
        })
      } catch (error) {
        console.error('Error saving envelope result:', error)
      }
    }, 2000)
  }

  const drawAnother = () => {
    setSelectedEnvelope(null)
    setIsOpening(false)
    setIsRevealed(false)
    setSelectedCard(null)
    // Keep drawn envelopes - they won't appear again
  }
  
  const resetEnvelopes = () => {
    setDrawnEnvelopes([])
    setSelectedEnvelope(null)
    setIsOpening(false)
    setIsRevealed(false)
    setSelectedCard(null)
  }
  
  // Filter out drawn envelopes
  const availableEnvelopes = envelopes.filter(envelope => !drawnEnvelopes.includes(envelope.id))
  
  // Debug logs
  useEffect(() => {
    console.log('EnvelopeDraw - envelopes:', envelopes)
    console.log('EnvelopeDraw - availableEnvelopes:', availableEnvelopes)
    console.log('EnvelopeDraw - hasDrawn:', hasDrawn)
    console.log('EnvelopeDraw - selectedEnvelope:', selectedEnvelope)
  }, [envelopes, availableEnvelopes, hasDrawn, selectedEnvelope])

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
          envelopeResults: userData.envelopeResults || []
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

  const handleResetUserEnvelope = async (userId) => {
    if (!window.confirm('Bạn có chắc muốn reset quyền rút lì xì cho user này?')) {
      return
    }
    
    setResetting(true)
    try {
      await updateDoc(doc(db, 'users', userId), {
        envelopeResults: []
      })
      
      // If resetting current user, update local state
      if (userId === user.uid) {
        setHasDrawn(false)
        setDrawnEnvelopes([])
        setSelectedEnvelope(null)
        setIsRevealed(false)
        setSelectedCard(null)
      }
      
      await loadUsers()
      alert('Reset quyền rút lì xì thành công!')
    } catch (error) {
      console.error('Reset user envelope error:', error)
      alert('Lỗi reset: ' + error.message)
    } finally {
      setResetting(false)
    }
  }

  if (loading) {
    return (
      <div className="container">
        <div className="card">
          <h1 className="title">🎊 Đang tải... 🎊</h1>
        </div>
      </div>
    )
  }

  return (
    <div className="container envelope-page">
      <div className="user-info envelope-header-info">
        <button onClick={goBack} className="back-btn">
          <span>←</span>
          <span>Về trang chủ</span>
        </button>
        <span className="user-name-display">👤 {userName}</span>
        <button onClick={handleLogout} className="logout-btn">Đăng xuất</button>
      </div>
      
      <div className="card envelope-card">
        <div className="envelope-header">
          <h1 className="title">🧧 Rút Lì Xì May Mắn 🧧</h1>
          <p className="subtitle">Chọn một phong bao để nhận lì xì năm mới của bạn!</p>
        </div>
        
        {!selectedEnvelope && !hasDrawn && (
          <div className="envelopes-wrapper">
            {envelopes.length === 0 ? (
              <div className="loading-message">
                <div className="loading-spinner"></div>
                <p>Đang tải phong bao...</p>
              </div>
            ) : availableEnvelopes.length > 0 ? (
              <>
                <div className="envelopes-container">
                  {availableEnvelopes.map((envelope, index) => (
                    <div
                      key={envelope.id}
                      className="envelope-item"
                      style={{ animationDelay: `${index * 0.1}s` }}
                      onClick={() => selectEnvelope(envelope)}
                    >
                      <div className="envelope">
                        <div className="envelope-front">
                          <div className="envelope-gold-circle"></div>
                          <div className="envelope-decoration">🧧</div>
                          <div className="envelope-text">Lì Xì</div>
                          <div className="envelope-shine"></div>
                        </div>
                      </div>
                      <div className="envelope-number">{envelope.id}</div>
                    </div>
                  ))}
                </div>
                <div className="envelope-hint">
                  <p>✨ Chọn một phong bao để bắt đầu ✨</p>
                </div>
              </>
            ) : (
              <div className="all-drawn-message">
                <div className="all-drawn-icon">🎉</div>
                <h2>Bạn đã rút hết tất cả phong bao!</h2>
                <p>Cảm ơn bạn đã tham gia rút lì xì may mắn!</p>
                <button onClick={goBack} className="btn btn-primary">
                  🏠 Về trang chủ
                </button>
              </div>
            )}
          </div>
        )}
        
        {selectedEnvelope && !isRevealed && (
          <div className="selected-envelope-wrapper">
            <div className="selected-envelope">
              <div className={`envelope-large ${isOpening ? 'opening' : ''}`}>
                <div className="envelope-front">
                  <div className="envelope-gold-circle-large"></div>
                  <div className="envelope-seal">福</div>
                  <div className="envelope-text-large">Lì Xì</div>
                  <div className="envelope-shine-large"></div>
                </div>
              </div>
              <div className="opening-message">
                {isOpening ? (
                  <>
                    <div className="loading-spinner"></div>
                    <p>Đang mở phong bao...</p>
                  </>
                ) : (
                  <p>Đã chọn phong bao #{selectedEnvelope.id}</p>
                )}
              </div>
            </div>
          </div>
        )}
        
        {isRevealed && (
          <div className="fortune-reveal">
            <div className="confetti-container">
              {[...Array(20)].map((_, i) => (
                <div key={i} className="confetti" style={{ 
                  left: `${Math.random() * 100}%`,
                  animationDelay: `${Math.random() * 2}s`,
                  backgroundColor: ['#ffd700', '#ff6b6b', '#4ecdc4', '#45b7d1', '#ffa07a'][Math.floor(Math.random() * 5)]
                }}></div>
              ))}
            </div>
            <div className="fortune-animation">
              <div className="currency-card">
                <div className="card-gold-top"></div>
                <div className="card-content">
                  <div className="card-title">{selectedCard?.title || '🎊 CHÚC MỪNG NĂM MỚI 🎊'}</div>
                  <div className="card-username">👤 {userName}</div>
                  {selectedCard?.imageUrl && (
                    <div className="card-image">
                      <img src={selectedCard.imageUrl} alt="Card" />
                    </div>
                  )}
                  <div className="currency-amount">{selectedEnvelope.display}</div>
                  <div className="currency-label">{selectedEnvelope.formatted}</div>
                  <div className="card-message">{selectedCard?.message || 'Chúc bạn năm mới an khang thịnh vượng!'}</div>
                </div>
                <div className="card-sparkles">
                  {[...Array(6)].map((_, i) => (
                    <span key={i} className="sparkle">✨</span>
                  ))}
                </div>
              </div>
            </div>
            
            <div className="action-buttons">
              <button onClick={goBack} className="btn btn-secondary">
                🏠 Về trang chủ
              </button>
              {isAdmin() && (
                <button 
                  onClick={handleOpenResetDialog}
                  className="btn btn-secondary"
                  disabled={resetting}
                >
                  🔄 Reset quyền rút
                </button>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Reset User Envelope Dialog */}
      {showResetDialog && (
        <div className="delete-dialog-overlay" onClick={() => setShowResetDialog(false)}>
          <div className="delete-dialog reset-user-dialog" onClick={(e) => e.stopPropagation()}>
            <div className="delete-dialog-header">
              <h3 className="delete-dialog-title">🔄 Reset Quyền Rút Lì Xì</h3>
              <button onClick={() => setShowResetDialog(false)} className="delete-dialog-close" disabled={resetting}>
                &times;
              </button>
            </div>
            <div className="delete-dialog-content">
              <p className="delete-dialog-question">Chọn người dùng để reset quyền rút lì xì:</p>
              <input
                type="text"
                placeholder="🔍 Tìm kiếm người dùng..."
                value={resetSearchTerm}
                onChange={(e) => setResetSearchTerm(e.target.value)}
                className="logs-search-input"
              />
              <div className="reset-user-list">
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
                        <div className="reset-user-name">{userItem.name || userItem.email?.split('@')[0]}</div>
                        <div className="reset-user-email">{userItem.email}</div>
                        <div className="reset-user-status">
                          {userItem.envelopeResults && userItem.envelopeResults.length > 0 ? (
                            <span className="status-badge has-spun">Đã rút ({userItem.envelopeResults.length} lần)</span>
                          ) : (
                            <span className="status-badge not-spun">Chưa rút</span>
                          )}
                        </div>
                      </div>
                      <button
                        className="btn-reset-user"
                        onClick={() => handleResetUserEnvelope(userItem.id)}
                        disabled={resetting || !userItem.envelopeResults || userItem.envelopeResults.length === 0}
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
                  <div className="logs-empty">
                    <div className="empty-icon">🤷‍♂️</div>
                    <p>Không tìm thấy người dùng nào.</p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default EnvelopeDraw

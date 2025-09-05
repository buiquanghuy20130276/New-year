import React, { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import { doc, updateDoc, arrayUnion, getDoc } from 'firebase/firestore'
import { db } from '../firebase.js'

function SpinWheel() {
  const navigate = useNavigate()
  const { user, userName, logout } = useAuth()
  
  const [isSpinning, setIsSpinning] = useState(false)
  const [rotation, setRotation] = useState(0)
  const [result, setResult] = useState(null)
  const [wheelSegments, setWheelSegments] = useState([])
  const [availableSegments, setAvailableSegments] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    loadSpinSettings()
  }, [])

  const loadSpinSettings = async () => {
    try {
      const settingsDoc = await getDoc(doc(db, 'settings', 'game'))
      if (settingsDoc.exists()) {
        const data = settingsDoc.data()
        const { spinSettings, cellNames } = data
        
        if (cellNames && cellNames.length > 0) {
          // Use cell names with value generation based on settings
          const colors = ['#4CAF50', '#2196F3', '#FF9800', '#00BCD4', '#E91E63', '#9C27B0', '#FF5722', '#3F51B5', '#795548', '#607D8B', '#FF6B6B', '#4ECDC4']
          const segments = cellNames.map((name, index) => {
            let actualValue, formattedValue
            
            if (spinSettings.useRandomValues) {
              // Generate random value within range, respecting step
              const range = spinSettings.maxValue - spinSettings.minValue
              const steps = Math.floor(range / spinSettings.step)
              const randomStep = Math.floor(Math.random() * (steps + 1))
              actualValue = spinSettings.minValue + (randomStep * spinSettings.step)
              formattedValue = new Intl.NumberFormat('vi-VN').format(actualValue) + ' ' + (spinSettings.valuePrefix || '₫')
            } else {
              // Generate sequential values
              actualValue = spinSettings.minValue + (index * Math.floor((spinSettings.maxValue - spinSettings.minValue) / Math.max(cellNames.length - 1, 1)))
              formattedValue = new Intl.NumberFormat('vi-VN').format(actualValue) + ' ' + (spinSettings.valuePrefix || '₫')
            }
            
            return {
              id: `segment-${index}`,
              name: name,
              amount: actualValue,
              color: colors[index % colors.length],
              formatted: formattedValue
            }
          })
          setWheelSegments(segments)
          setAvailableSegments(segments)
        } else if (spinSettings) {
          // Generate segments from value settings (fallback)
          const { quantity, minValue, maxValue, step } = spinSettings
          const colors = ['#4CAF50', '#2196F3', '#FF9800', '#00BCD4', '#E91E63', '#9C27B0', '#FF5722', '#3F51B5', '#795548', '#607D8B', '#FF6B6B', '#4ECDC4']
          const generatedSegments = []
          
          for (let i = 0; i < quantity; i++) {
            const value = minValue + (i * Math.floor((maxValue - minValue) / (quantity - 1)))
            generatedSegments.push({
              id: `value-${i}`,
              name: `Phần thưởng ${i + 1}`,
              amount: value,
              color: colors[i % colors.length],
              formatted: new Intl.NumberFormat('vi-VN').format(value) + ' ₫'
            })
          }
          setWheelSegments(generatedSegments)
          setAvailableSegments(generatedSegments)
        }
      } else {
        // Default segments if no settings found
        const defaultSegments = [
          { id: 'default-0', name: 'An Khang', amount: 50000, color: '#4CAF50', formatted: '50.000 ₫' },
          { id: 'default-1', name: 'Bình An', amount: 100000, color: '#2196F3', formatted: '100.000 ₫' },
          { id: 'default-2', name: 'Cát Tường', amount: 200000, color: '#FF9800', formatted: '200.000 ₫' },
          { id: 'default-3', name: 'Đại Cát', amount: 500000, color: '#00BCD4', formatted: '500.000 ₫' },
          { id: 'default-4', name: 'Gia Hạnh', amount: 1000000, color: '#E91E63', formatted: '1.000.000 ₫' },
          { id: 'default-5', name: 'Hạnh Phúc', amount: 2000000, color: '#9C27B0', formatted: '2.000.000 ₫' },
          { id: 'default-6', name: 'Kim Cương', amount: 5000000, color: '#FF5722', formatted: '5.000.000 ₫' },
          { id: 'default-7', name: 'Long Phụng', amount: 10000000, color: '#3F51B5', formatted: '10.000.000 ₫' }
        ]
        setWheelSegments(defaultSegments)
        setAvailableSegments(defaultSegments)
      }
    } catch (error) {
      console.error('Error loading spin settings:', error)
      // Use default segments on error
      const defaultSegments = [
        { id: 'error-0', name: 'An Khang', amount: 50000, color: '#4CAF50', formatted: '50.000 ₫' },
        { id: 'error-1', name: 'Bình An', amount: 100000, color: '#2196F3', formatted: '100.000 ₫' },
        { id: 'error-2', name: 'Cát Tường', amount: 200000, color: '#FF9800', formatted: '200.000 ₫' },
        { id: 'error-3', name: 'Đại Cát', amount: 500000, color: '#00BCD4', formatted: '500.000 ₫' },
        { id: 'error-4', name: 'Gia Hạnh', amount: 1000000, color: '#E91E63', formatted: '1.000.000 ₫' },
        { id: 'error-5', name: 'Hạnh Phúc', amount: 2000000, color: '#9C27B0', formatted: '2.000.000 ₫' },
        { id: 'error-6', name: 'Kim Cương', amount: 5000000, color: '#FF5722', formatted: '5.000.000 ₫' },
        { id: 'error-7', name: 'Long Phụng', amount: 10000000, color: '#3F51B5', formatted: '10.000.000 ₫' }
      ]
      setWheelSegments(defaultSegments)
      setAvailableSegments(defaultSegments)
    } finally {
      setLoading(false)
    }
  }

  const spinWheel = () => {
    if (isSpinning || availableSegments.length === 0) return
    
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
      console.log('Final rotation:', totalRotation)
      console.log('Normalized rotation:', normalizedRotation)
      console.log('Reversed rotation:', reversedRotation)
      console.log('Segment index:', segmentIndex)
      console.log('Selected segment:', selectedSegment)
      setResult(selectedSegment)
      saveSpinResult(selectedSegment)
      
      // Remove the selected segment from available segments
      const updatedSegments = availableSegments.filter((_, index) => index !== segmentIndex)
      setAvailableSegments(updatedSegments)
      
      // If no segments left, show completion message
      if (updatedSegments.length === 0) {
        setTimeout(() => {
          setResult({
            name: '🎉 Hoàn thành! 🎉',
            amount: 0,
            formatted: 'Tất cả phần thưởng đã được quay!',
            isComplete: true
          })
        }, 2000)
      }
    }, 4000)
  }

  const saveSpinResult = async (spinResult) => {
    if (!user || !spinResult) return
    
    try {
      const result = {
        ...spinResult,
        timestamp: new Date().toISOString(),
        date: new Date().toLocaleDateString()
      }
      
      await updateDoc(doc(db, 'users', user.uid), {
        spinResults: arrayUnion(result)
      })
      
      // Update local user data
      if (!user.spinResults) {
        user.spinResults = []
      }
      user.spinResults.push(result)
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
          <span className="back-text">Dashboard</span>
        </button>
        
        <div className="user-profile">
          <div className="user-avatar"></div>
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
                width="400" 
                height="400"
                viewBox="0 0 400 400"
              >
                {/* Outer ring for visual enhancement */}
                <circle cx="200" cy="200" r="195" fill="none" stroke="#E0E0E0" strokeWidth="8"/>
                
                {availableSegments.map((segment, index) => {
                  const segmentAngle = 360 / availableSegments.length
                  const startAngle = index * segmentAngle - 90 // Start from top (12 o'clock)
                  const endAngle = (index + 1) * segmentAngle - 90
                  const startAngleRad = (startAngle * Math.PI) / 180
                  const endAngleRad = (endAngle * Math.PI) / 180
                  
                  const x1 = 200 + 180 * Math.cos(startAngleRad)
                  const y1 = 200 + 180 * Math.sin(startAngleRad)
                  const x2 = 200 + 180 * Math.cos(endAngleRad)
                  const y2 = 200 + 180 * Math.sin(endAngleRad)
                  
                  const largeArcFlag = segmentAngle > 180 ? 1 : 0
                  
                  const textAngle = startAngle + segmentAngle / 2
                  const textAngleRad = (textAngle * Math.PI) / 180
                  const textX = 200 + 120 * Math.cos(textAngleRad)
                  const textY = 200 + 120 * Math.sin(textAngleRad)
                  
                  return (
                    <g key={index}>
                      <path
                        d={`M 200 200 L ${x1} ${y1} A 180 180 0 ${largeArcFlag} 1 ${x2} ${y2} Z`}
                        fill={segment.color}
                        stroke="#fff"
                        strokeWidth="3"
                      />
                      <text
                        x={textX}
                        y={textY - 10}
                        fill="white"
                        fontSize="13"
                        fontWeight="700"
                        textAnchor="middle"
                        dominantBaseline="middle"
                        transform={`rotate(${textAngle}, ${textX}, ${textY})`}
                        style={{ textShadow: '0 1px 2px rgba(0,0,0,0.5)' }}
                      >
                        {segment.name}
                      </text>
                      <text
                        x={textX}
                        y={textY + 8}
                        fill="white"
                        fontSize="11"
                        textAnchor="middle"
                        dominantBaseline="middle"
                        transform={`rotate(${textAngle}, ${textX}, ${textY})`}
                        style={{ textShadow: '0 1px 2px rgba(0,0,0,0.5)' }}
                      >
                        {segment.formatted}
                      </text>
                    </g>
                  )
                })}
                {/* Center circle with enhanced design */}
                <circle cx="200" cy="200" r="30" fill="url(#centerGradient)" stroke="#FF6B00" strokeWidth="4"/>
                <circle cx="200" cy="200" r="25" fill="#FFD700" stroke="#FF8C00" strokeWidth="2"/>
                <text x="200" y="210" textAnchor="middle" fontSize="20" fill="#FF6B00"></text>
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
        <div className="spin-controls">
          <button 
            onClick={spinWheel} 
            className={`spin-button ${isSpinning ? 'spinning' : ''}`}
            disabled={isSpinning || availableSegments.length === 0}
          >
            <span className="button-icon"></span>
            <span className="button-text">
              {isSpinning ? 'Đang quay...' : 
               availableSegments.length === 0 ? 'Đã quay hết!' : 
               'QUAY VÒNG QUAY!'}
            </span>
          </button>
          
          {availableSegments.length === 0 && (
            <button 
              onClick={resetWheel} 
              className="reset-button"
            >
              <span className="button-icon">🔄</span>
              <span className="button-text">Làm mới vòng quay</span>
            </button>
          )}
        </div>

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
              <button onClick={spinAgain} className="action-button primary">
                <span className="action-icon"></span>
                <span>Quay lại</span>
              </button>
              <button onClick={goBack} className="action-button secondary">
                <span className="action-icon"></span>
                <span>Về trang chủ</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

export default SpinWheel

import React, { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import { doc, updateDoc, arrayUnion, getDoc } from 'firebase/firestore'
import { db } from '../firebase.js'

function EnvelopeDraw() {
  const navigate = useNavigate()
  const { user, userName, logout } = useAuth()
  
  const [envelopes, setEnvelopes] = useState([])
  const [selectedEnvelope, setSelectedEnvelope] = useState(null)
  const [isRevealed, setIsRevealed] = useState(false)
  const [isOpening, setIsOpening] = useState(false)
  const [envelopeCards, setEnvelopeCards] = useState([])
  const [selectedCard, setSelectedCard] = useState(null)
  const [loading, setLoading] = useState(true)
  const [envelopeSettings, setEnvelopeSettings] = useState(null)

  useEffect(() => {
    loadEnvelopeSettings()
  }, [])

  const loadEnvelopeSettings = async () => {
    try {
      const settingsDoc = await getDoc(doc(db, 'settings', 'game'))
      if (settingsDoc.exists()) {
        const data = settingsDoc.data()
        setEnvelopeSettings(data.envelopeSettings)
        setEnvelopeCards(data.envelopeCards || [])
        generateEnvelopes(data.envelopeSettings)
      } else {
        // Default settings
        const defaultSettings = {
          quantity: 8,
          minValue: 10000,
          maxValue: 2000000,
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
        maxValue: 2000000,
        step: 10000
      }
      setEnvelopeSettings(defaultSettings)
      generateEnvelopes(defaultSettings)
    } finally {
      setLoading(false)
    }
  }
  
  const generateCurrencyValues = (settings) => {
    if (!settings) return []
    
    const { quantity, minValue, maxValue, step } = settings
    const values = []
    
    // Generate values based on settings
    for (let i = 0; i < quantity; i++) {
      const value = minValue + (i * Math.floor((maxValue - minValue) / (quantity - 1)))
      values.push({
        amount: value,
        display: value >= 1000000 ? `${value/1000000}M` : `${value/1000}K`,
        formatted: new Intl.NumberFormat('vi-VN', { 
          style: 'currency', 
          currency: 'VND' 
        }).format(value)
      })
    }
    
    // Shuffle the values for randomness
    return values.sort(() => Math.random() - 0.5)
  }

  const generateEnvelopes = (settings) => {
    if (!settings) return
    
    const currencyValues = generateCurrencyValues(settings)
    const newEnvelopes = Array.from({ length: settings.quantity }, (_, index) => ({
      id: index + 1,
      ...currencyValues[index % currencyValues.length]
    }))
    setEnvelopes(newEnvelopes)
  }

  const selectEnvelope = async (envelope) => {
    if (isOpening) return
    setSelectedEnvelope(envelope)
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
            amount: envelope.amount,
            timestamp: new Date(),
            formatted: envelope.formatted,
            card: selectedCard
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
      <div className="container">
        <div className="card">
          <h1 className="title">🎊 Đang tải... 🎊</h1>
        </div>
      </div>
    )
  }

  return (
    <div className="container">
      <div className="user-info">
        <button onClick={goBack} className="back-btn">← Back to Dashboard</button>
        <span>{userName}</span>
        <button onClick={handleLogout} className="logout-btn">Logout</button>
      </div>
      
      <div className="card">
        <h1 className="title">✉️ Draw Your Lucky Envelope</h1>
        <p className="subtitle">Choose an envelope to reveal your New Year fortune!</p>
        
        {!selectedEnvelope && (
          <div className="envelopes-container">
          {envelopes.map((envelope) => (
            <div
              key={envelope.id}
              className={`envelope ${selectedEnvelope?.id === envelope.id ? 'selected' : ''}`}
              onClick={() => selectEnvelope(envelope)}
            >
              <div className="envelope-front">
                <div className="envelope-decoration">🧧</div>
                <div className="envelope-text">Lì Xì</div>
              </div>
            </div>
          ))}
        </div>
        )}
        
        {selectedEnvelope && !isRevealed && (
          <div className="selected-envelope">
            <div className={`envelope-large ${isOpening ? 'opening' : ''}`}>
              <div className="envelope-front">
                <div className="envelope-seal">福</div>
                <div className="envelope-text">Lì Xì</div>
              </div>
            </div>
            <div className="opening-message">
              {isOpening ? 'Đang mở...' : 'Đã chọn phong bao'}
            </div>
          </div>
        )}
        
        {isRevealed && (
          <div className="fortune-reveal">
            <div className="fortune-animation">
              <div className="currency-card">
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
            </div>
            
            <div className="action-buttons">
              <button onClick={drawAnother} className="btn">Rút lại</button>
              <button onClick={goBack} className="btn btn-secondary">Về trang chủ</button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

export default EnvelopeDraw

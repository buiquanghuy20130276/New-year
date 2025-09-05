import React, { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { createUserWithEmailAndPassword } from 'firebase/auth'
import { doc, setDoc, getDoc, updateDoc } from 'firebase/firestore'
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage'
import { auth, db, storage } from '../firebase'
import { useAuth } from '../contexts/AuthContext'

function Admin() {
  const navigate = useNavigate()
  const { user, userName, logout, loading: authLoading } = useAuth()
  
  console.log('Admin component - user:', user)
  console.log('Admin component - authLoading:', authLoading)
  
  // Show loading while auth is still loading
  if (authLoading) {
    return (
      <div className="container">
        <div className="card">
          <h1 className="title">🎊 Đang tải... 🎊</h1>
        </div>
      </div>
    )
  }
  
  // Redirect if not logged in
  if (!user) {
    console.log('No user, redirecting to /')
    navigate('/')
    return null
  }
  
  // Show debug info for role
  console.log('User role:', user.role)
  
  // Redirect if not admin
  if (user.role !== 'admin') {
    console.log('User is not admin, redirecting to dashboard')
    navigate('/dashboard')
    return null
  }
  
  const [activeTab, setActiveTab] = useState('users')
  
  // Envelope card content management
  const [envelopeCards, setEnvelopeCards] = useState([
    { id: 1, title: '🎊 CHÚC MỪNG NĂM MỚI 🎊', message: 'Chúc bạn năm mới an khang thịnh vượng!' },
    { id: 2, title: '🧧 LÌ XÌ MAY MẮN 🧧', message: 'Chúc bạn vạn sự như ý, tài lộc đầy nhà!' },
    { id: 3, title: '🌸 XUÂN AN KHANG 🌸', message: 'Chúc bạn sức khỏe dồi dào, hạnh phúc viên mãn!' }
  ])
  const [newCard, setNewCard] = useState({ title: '', message: '', image: null })
  const [cardImagePreview, setCardImagePreview] = useState(null)
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState('')
  
  // User creation form
  const [newUser, setNewUser] = useState({
    name: '',
    email: '',
    password: '',
    role: 'user',
    image: null
  })
  const [imagePreview, setImagePreview] = useState(null)
  
  // Envelope settings
  const [envelopeSettings, setEnvelopeSettings] = useState({
    quantity: 8,
    minValue: 10000,
    maxValue: 2000000,
    step: 10000
  })
  
  // Spin wheel settings
  const [spinSettings, setSpinSettings] = useState({
    minValue: 10000,
    maxValue: 1000000,
    step: 10000,
    useRandomValues: true,
    valuePrefix: '₫'
  })
  
  const [cellNamesText, setCellNamesText] = useState([
    'An Khang',
    'Bình An', 
    'Cát Tường',
    'Đại Cát',
    'Gia Hạnh',
    'Hạnh Phúc',
    'Kim Cương',
    'Long Phụng'
  ].join('\n'))
  
  const [cellNames, setCellNames] = useState([
    'An Khang',
    'Bình An', 
    'Cát Tường',
    'Đại Cát',
    'Gia Hạnh',
    'Hạnh Phúc',
    'Kim Cương',
    'Long Phụng'
  ])

  useEffect(() => {
    loadSettings()
  }, [])

  const loadSettings = async () => {
    try {
      const settingsDoc = await getDoc(doc(db, 'settings', 'game'))
      if (settingsDoc.exists()) {
        const data = settingsDoc.data()
        if (data.envelopeSettings) setEnvelopeSettings(data.envelopeSettings)
        if (data.spinSettings) setSpinSettings(data.spinSettings)
        if (data.cellNames) {
          setCellNames(data.cellNames)
          setCellNamesText(data.cellNames.join('\n'))
        }
      }
    } catch (error) {
      console.error('Error loading settings:', error)
    }
  }

  const handleImageChange = (e) => {
    const file = e.target.files[0]
    if (file) {
      setNewUser({ ...newUser, image: file })
      const reader = new FileReader()
      reader.onload = (e) => setImagePreview(e.target.result)
      reader.readAsDataURL(file)
    }
  }

  const handleCreateUser = async (e) => {
    e.preventDefault()
    setLoading(true)
    setMessage('')
    
    try {
      const userCredential = await createUserWithEmailAndPassword(auth, newUser.email, newUser.password)
      const user = userCredential.user
      
      let imageUrl = null
      if (newUser.image) {
        const imageRef = ref(storage, `user-images/${user.uid}`)
        await uploadBytes(imageRef, newUser.image)
        imageUrl = await getDownloadURL(imageRef)
      }
      
      await setDoc(doc(db, 'users', user.uid), {
        name: newUser.name,
        email: newUser.email,
        role: newUser.role,
        imageUrl: imageUrl,
        createdAt: new Date(),
        envelopeResults: [],
        spinResults: []
      })
      
      // Auto-login the newly created user
      // The user is already authenticated via createUserWithEmailAndPassword
      // Just redirect to dashboard
      setMessage('User created successfully! Redirecting to dashboard...')
      setTimeout(() => {
        navigate('/dashboard')
      }, 1500)
      
      setNewUser({ name: '', email: '', password: '', role: 'user', image: null })
      setImagePreview(null)
    } catch (error) {
      setMessage('Error creating user: ' + error.message)
    } finally {
      setLoading(false)
    }
  }

  const saveEnvelopeSettings = async () => {
    setLoading(true)
    try {
      const settingsRef = doc(db, 'settings', 'game')
      const settingsDoc = await getDoc(settingsRef)
      
      if (settingsDoc.exists()) {
        await updateDoc(settingsRef, {
          envelopeSettings: envelopeSettings
        })
      } else {
        await setDoc(settingsRef, {
          envelopeSettings: envelopeSettings,
          spinMode: 'values',
          spinSettings: {
            segments: 8,
            minValue: 5000,
            maxValue: 1000000,
            step: 5000
          },
          customSegments: [
            { name: 'Phần thưởng 1', value: '10K' },
            { name: 'Phần thưởng 2', value: '20K' },
            { name: 'Phần thưởng 3', value: '50K' },
            { name: 'Phần thưởng 4', value: '100K' },
            { name: 'Phần thưởng 5', value: '200K' },
            { name: 'Phần thưởng 6', value: '500K' },
            { name: 'Phần thưởng 7', value: '1M' },
            { name: 'Phần thưởng 8', value: '2M' }
          ]
        })
      }
      setMessage('Cài đặt phong bao đã được lưu!')
    } catch (error) {
      console.error('Save envelope settings error:', error)
      setMessage(`Lỗi: ${error.message}`)
    } finally {
      setLoading(false)
    }
  }

  const saveSpinSettings = async () => {
    setLoading(true)
    try {
      // Filter out empty lines before saving
      const filteredCellNames = cellNamesText.split('\n').map(name => name.trim()).filter(name => name !== '')
      
      const settingsRef = doc(db, 'settings', 'game')
      const settingsDoc = await getDoc(settingsRef)
      
      if (settingsDoc.exists()) {
        await updateDoc(settingsRef, {
          spinSettings: spinSettings,
          cellNames: filteredCellNames
        })
      } else {
        await setDoc(settingsRef, {
          envelopeSettings: {
            quantity: 8,
            minValue: 10000,
            maxValue: 2000000,
            step: 10000
          },
          spinSettings: spinSettings,
          cellNames: filteredCellNames
        })
      }
      setMessage('Cài đặt vòng quay đã được lưu!')
    } catch (error) {
      console.error('Save spin settings error:', error)
      setMessage('Lỗi lưu cài đặt vòng quay: ' + error.message)
    } finally {
      setLoading(false)
    }
  }

  const saveEnvelopeCards = async () => {
    setLoading(true)
    try {
      const settingsRef = doc(db, 'settings', 'game')
      const settingsDoc = await getDoc(settingsRef)
      
      if (settingsDoc.exists()) {
        await updateDoc(settingsRef, {
          envelopeCards: envelopeCards
        })
      } else {
        await setDoc(settingsRef, {
          envelopeSettings: {
            quantity: 8,
            minValue: 10000,
            maxValue: 2000000,
            step: 10000
          },
          spinMode: 'values',
          spinSettings: {
            segments: 8,
            minValue: 5000,
            maxValue: 1000000,
            step: 5000
          },
          customSegments: [
            { name: 'Phần thưởng 1', value: '10K' },
            { name: 'Phần thưởng 2', value: '20K' },
            { name: 'Phần thưởng 3', value: '50K' },
            { name: 'Phần thưởng 4', value: '100K' },
            { name: 'Phần thưởng 5', value: '200K' },
            { name: 'Phần thưởng 6', value: '500K' },
            { name: 'Phần thưởng 7', value: '1M' },
            { name: 'Phần thưởng 8', value: '2M' }
          ],
          envelopeCards: envelopeCards
        })
      }
      setMessage('Nội dung thẻ phong bao đã được lưu!')
    } catch (error) {
      console.error('Save envelope cards error:', error)
      setMessage('Lỗi lưu nội dung thẻ: ' + error.message)
    } finally {
      setLoading(false)
    }
  }

  const handleCardImageChange = (e) => {
    const file = e.target.files[0]
    if (file) {
      setNewCard({ ...newCard, image: file })
      const reader = new FileReader()
      reader.onload = (e) => setCardImagePreview(e.target.result)
      reader.readAsDataURL(file)
    }
  }

  const addEnvelopeCard = async () => {
    if (newCard.title && newCard.message) {
      setLoading(true)
      try {
        let imageUrl = null
        if (newCard.image) {
          const imageRef = ref(storage, `card-images/${Date.now()}-${newCard.image.name}`)
          await uploadBytes(imageRef, newCard.image)
          imageUrl = await getDownloadURL(imageRef)
        }
        
        const newId = Math.max(...envelopeCards.map(c => c.id), 0) + 1
        const cardToAdd = { ...newCard, id: newId, imageUrl, image: undefined }
        setEnvelopeCards([...envelopeCards, cardToAdd])
        setNewCard({ title: '', message: '', image: null })
        setCardImagePreview(null)
      } catch (error) {
        setMessage('Lỗi upload ảnh: ' + error.message)
      } finally {
        setLoading(false)
      }
    }
  }

  const removeEnvelopeCard = (id) => {
    setEnvelopeCards(envelopeCards.filter(card => card.id !== id))
  }

  const updateEnvelopeCard = (id, field, value) => {
    setEnvelopeCards(envelopeCards.map(card => 
      card.id === id ? { ...card, [field]: value } : card
    ))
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
        <button onClick={() => navigate('/dashboard')} className="back-btn">← Về trang chủ</button>
        <span>👑 Admin: {userName}</span>
        <button onClick={handleLogout} className="logout-btn">Đăng xuất</button>
      </div>
      
      <div className="card">
        <h1 className="title">⚙️ Quản trị hệ thống</h1>
        
        <div className="admin-tabs">
          <button 
            className={`tab-btn ${activeTab === 'users' ? 'active' : ''}`}
            onClick={() => setActiveTab('users')}
          >
            Quản lý người dùng
          </button>
          <button 
            className={`tab-btn ${activeTab === 'envelopes' ? 'active' : ''}`}
            onClick={() => setActiveTab('envelopes')}
          >
            Cài đặt phong bao
          </button>
          <button 
            className={`tab-btn ${activeTab === 'wheel' ? 'active' : ''}`}
            onClick={() => setActiveTab('wheel')}
          >
            Cài đặt vòng quay
          </button>
          <button 
            className={`tab-btn ${activeTab === 'cards' ? 'active' : ''}`}
            onClick={() => setActiveTab('cards')}
          >
            Nội dung thẻ phong bao
          </button>
        </div>

        {message && (
          <div className={`${message.includes('Lỗi') ? 'error-message' : 'success-message'} show`}>
            {message}
          </div>
        )}

        {/* Create User Tab */}
        {activeTab === 'users' && (
          <div className="admin-section">
            <h3 className="admin-title">Tạo tài khoản mới</h3>
            <form onSubmit={handleCreateUser}>
              <div className="form-row">
                <input
                  type="text"
                  placeholder="Họ tên"
                  value={newUser.name}
                  onChange={(e) => setNewUser({...newUser, name: e.target.value})}
                  required
                />
                <input
                  type="email"
                  placeholder="Email"
                  value={newUser.email}
                  onChange={(e) => setNewUser({...newUser, email: e.target.value})}
                  required
                />
              </div>
              <div className="form-row">
                <input
                  type="password"
                  placeholder="Mật khẩu"
                  value={newUser.password}
                  onChange={(e) => setNewUser({...newUser, password: e.target.value})}
                  required
                  minLength="6"
                />
                <select
                  value={newUser.role}
                  onChange={(e) => setNewUser({...newUser, role: e.target.value})}
                >
                  <option value="user">Người dùng</option>
                  <option value="admin">Quản trị viên</option>
                </select>
                
                <div className="image-upload-section">
                  <div className="file-input-container">
                    <label>Ảnh đại diện:</label>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleImageChange}
                      className="file-input"
                    />
                  </div>
                  {imagePreview && (
                    <div className="image-preview">
                      <img src={imagePreview} alt="Preview" className="preview-image" />
                    </div>
                  )}
                </div>
              </div>
              <button type="submit" className="btn" disabled={loading}>
                {loading ? 'Đang tạo...' : 'Tạo tài khoản'}
              </button>
            </form>
          </div>
        )}

        {/* Envelope Settings Tab */}
        {activeTab === 'envelopes' && (
          <div className="admin-section">
            <h3 className="admin-title">Cài đặt phong bao lì xì</h3>
            <div className="form-row">
              <div>
                <label>Số lượng phong bao:</label>
                <input
                  type="number"
                  value={envelopeSettings.quantity}
                  onChange={(e) => setEnvelopeSettings({...envelopeSettings, quantity: parseInt(e.target.value)})}
                  min="4"
                  max="12"
                />
              </div>
              <div>
                <label>Giá trị tối thiểu (VND):</label>
                <input
                  type="number"
                  value={envelopeSettings.minValue}
                  onChange={(e) => setEnvelopeSettings({...envelopeSettings, minValue: parseInt(e.target.value)})}
                  min="1000"
                />
              </div>
            </div>
            <div className="form-row">
              <div>
                <label>Giá trị tối đa (VND):</label>
                <input
                  type="number"
                  value={envelopeSettings.maxValue}
                  onChange={(e) => setEnvelopeSettings({...envelopeSettings, maxValue: parseInt(e.target.value)})}
                />
              </div>
              <div>
                <label>Bước nhảy (VND):</label>
                <input
                  type="number"
                  value={envelopeSettings.step}
                  onChange={(e) => setEnvelopeSettings({...envelopeSettings, step: parseInt(e.target.value)})}
                  min="1000"
                />
              </div>
            </div>
            <button onClick={saveEnvelopeSettings} className="btn" disabled={loading}>
              {loading ? 'Đang lưu...' : 'Lưu cài đặt'}
            </button>
          </div>
        )}

        {/* Spin Wheel Settings Tab */}
        {activeTab === 'wheel' && (
          <div className="admin-section">
            <h3 className="admin-title">🎯 Cài đặt vòng quay may mắn</h3>
            
            {/* Global Settings Section */}
            <div className="settings-group">
              <h4 className="settings-group-title">⚙️ Cài đặt chung</h4>
              <div className="form-row">
                <div className="form-field">
                  <label className="form-label">
                    <span className="label-icon">📊</span>
                    Giá trị tối thiểu (VND)
                  </label>
                  <input
                    type="number"
                    value={spinSettings.minValue}
                    onChange={(e) => setSpinSettings({...spinSettings, minValue: parseInt(e.target.value)})}
                    className="form-input"
                    placeholder="Nhập giá trị tối thiểu"
                  />
                </div>
                <div className="form-field">
                  <label className="form-label">
                    <span className="label-icon">📈</span>
                    Giá trị tối đa (VND)
                  </label>
                  <input
                    type="number"
                    value={spinSettings.maxValue}
                    onChange={(e) => setSpinSettings({...spinSettings, maxValue: parseInt(e.target.value)})}
                    className="form-input"
                    placeholder="Nhập giá trị tối đa"
                  />
                </div>
              </div>
              <div className="form-row">
                <div className="form-field">
                  <label className="form-label">
                    <span className="label-icon">⚡</span>
                    Bước nhảy (VND)
                  </label>
                  <input
                    type="number"
                    value={spinSettings.step}
                    onChange={(e) => setSpinSettings({...spinSettings, step: parseInt(e.target.value)})}
                    className="form-input"
                    placeholder="Nhập bước nhảy"
                  />
                </div>
                <div className="form-field">
                  <label className="form-label">
                    <span className="label-icon">🏷️</span>
                    Tiền tố hiển thị
                  </label>
                  <input
                    type="text"
                    value={spinSettings.valuePrefix}
                    onChange={(e) => setSpinSettings({...spinSettings, valuePrefix: e.target.value})}
                    className="form-input"
                    placeholder="Ví dụ: ₫, VND, $..."
                  />
                </div>
              </div>
              <div className="form-row">
                <div className="form-field">
                  <label className="form-label">
                    <span className="label-icon">🎲</span>
                    Sử dụng giá trị ngẫu nhiên cho tất cả ô
                  </label>
                  <div className="toggle-switch">
                    <input
                      type="checkbox"
                      id="useRandomValues"
                      checked={spinSettings.useRandomValues}
                      onChange={(e) => setSpinSettings({...spinSettings, useRandomValues: e.target.checked})}
                      className="toggle-input"
                    />
                    <label htmlFor="useRandomValues" className="toggle-label">
                      <span className="toggle-slider"></span>
                      <span className="toggle-text">
                        {spinSettings.useRandomValues ? 'Bật' : 'Tắt'}
                      </span>
                    </label>
                  </div>
                </div>
              </div>
            </div>

            {/* Cell Names Section */}
            <div className="settings-group">
              <h4 className="settings-group-title">🎨 Tên các ô trên vòng quay</h4>
              <div className="form-field">
                <label className="form-label">
                  <span className="label-icon">📝</span>
                  Danh sách tên ô (mỗi dòng = một ô)
                </label>
                <textarea
                  value={cellNamesText}
                  onChange={(e) => {
                    setCellNamesText(e.target.value)
                    // Update cellNames for preview, filtering out empty lines
                    const names = e.target.value.split('\n').map(name => name.trim()).filter(name => name !== '')
                    setCellNames(names)
                  }}
                  className="form-textarea"
                  placeholder="An Khang&#10;Bình An&#10;Cát Tường&#10;Đại Cát&#10;Gia Hạnh&#10;Hạnh Phúc&#10;Kim Cương&#10;Long Phụng"
                  rows="8"
                />
                <div className="textarea-info">
                  <span className="info-text">
                    Hiện tại: {cellNames.length} ô | Mỗi dòng = một ô trên vòng quay
                  </span>
                </div>
              </div>
            </div>

            {/* Preview Section */}
            <div className="settings-group">
              <h4 className="settings-group-title">🎯 Xem trước vòng quay</h4>
              
              {/* Quick Actions */}
              <div className="custom-actions">
                <button 
                  type="button"
                  className="action-btn add-btn"
                  onClick={() => {
                    const newNames = [...cellNames, `Phần thưởng ${cellNames.length + 1}`]
                    setCellNames(newNames)
                    setCellNamesText(newNames.join('\n'))
                  }}
                >
                  <span className="btn-icon">+</span>
                  Thêm ô mới
                </button>
                
                <button 
                  type="button"
                  className="action-btn clear-btn"
                  onClick={() => {
                    if (window.confirm('Bạn có chắc muốn xóa tất cả các ô? (Sẽ giữ lại 1 ô mặc định)')) {
                      const defaultNames = ['Phần thưởng 1']
                      setCellNames(defaultNames)
                      setCellNamesText(defaultNames.join('\n'))
                    }
                  }}
                >
                  <span className="btn-icon">🗑️</span>
                  Xóa tất cả
                </button>
              </div>
              
              <div className="custom-segments">
                {cellNames.map((name, index) => {
                  let value
                  if (spinSettings.useRandomValues) {
                    const range = spinSettings.maxValue - spinSettings.minValue
                    const steps = Math.floor(range / spinSettings.step)
                    const randomStep = Math.floor(Math.random() * (steps + 1))
                    value = spinSettings.minValue + (randomStep * spinSettings.step)
                  } else {
                    value = spinSettings.minValue + (index * Math.floor((spinSettings.maxValue - spinSettings.minValue) / Math.max(cellNames.length - 1, 1)))
                  }
                  
                  return (
                    <div key={index} className="segment-item">
                      <div className="segment-header">
                        <div className="segment-info">
                          <span className="segment-number">Ô {index + 1}</span>
                          <span className="segment-status">
                            {name ? '✅ Hoàn thành' : '⚠️ Chưa hoàn thành'}
                          </span>
                        </div>
                        <div className="segment-actions">
                          <button 
                            type="button"
                            className="action-btn move-up-btn"
                            onClick={() => {
                              if (index > 0) {
                                const newNames = [...cellNames]
                                [newNames[index], newNames[index - 1]] = [newNames[index - 1], newNames[index]]
                                setCellNames(newNames)
                                setCellNamesText(newNames.join('\n'))
                              }
                            }}
                            disabled={index === 0}
                            title="Di chuyển lên"
                          >
                            ↑
                          </button>
                          <button 
                            type="button"
                            className="action-btn move-down-btn"
                            onClick={() => {
                              if (index < cellNames.length - 1) {
                                const newNames = [...cellNames]
                                [newNames[index], newNames[index + 1]] = [newNames[index + 1], newNames[index]]
                                setCellNames(newNames)
                                setCellNamesText(newNames.join('\n'))
                              }
                            }}
                            disabled={index === cellNames.length - 1}
                            title="Di chuyển xuống"
                          >
                            ↓
                          </button>
                          <button 
                            type="button"
                            className="action-btn remove-btn"
                            onClick={() => {
                              if (cellNames.length > 1) {
                                const newNames = cellNames.filter((_, i) => i !== index)
                                setCellNames(newNames)
                                setCellNamesText(newNames.join('\n'))
                              }
                            }}
                            disabled={cellNames.length <= 1}
                            title="Xóa ô này"
                          >
                            ✕
                          </button>
                        </div>
                      </div>
                      <div className="form-row">
                        <div className="form-field">
                          <label className="form-label">
                            <span className="label-icon">🏷️</span>
                            Tên phần thưởng
                          </label>
                          <input
                            type="text"
                            placeholder="Ví dụ: An Khang, Bình An, Cát Tường..."
                            value={name}
                            onChange={(e) => {
                              const newNames = [...cellNames]
                              newNames[index] = e.target.value
                              setCellNames(newNames)
                              setCellNamesText(newNames.join('\n'))
                            }}
                            className="form-input"
                          />
                        </div>
                        <div className="form-field">
                          <label className="form-label">
                            <span className="label-icon">💰</span>
                            Giá trị hiển thị
                          </label>
                          <input
                            type="text"
                            placeholder="Ví dụ: 50.000 ₫, 1M, 500K..."
                            value={spinSettings.useRandomValues ? 
                              `${new Intl.NumberFormat('vi-VN').format(value)} ${spinSettings.valuePrefix}` : 
                              `${new Intl.NumberFormat('vi-VN').format(value)} ${spinSettings.valuePrefix}`
                            }
                            className="form-input"
                            disabled={true}
                          />
                          {spinSettings.useRandomValues && (
                            <div className="random-info">
                              <span className="info-text">
                                Giá trị ngẫu nhiên trong khoảng {new Intl.NumberFormat('vi-VN').format(spinSettings.minValue)} - {new Intl.NumberFormat('vi-VN').format(spinSettings.maxValue)} ₫
                              </span>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  )
                })}
              </div>
              
              {/* Summary */}
              <div className="custom-summary">
                <div className="summary-stats">
                  <div className="stat-item">
                    <span className="stat-label">Tổng số ô:</span>
                    <span className="stat-value">{cellNames.length}</span>
                  </div>
                  <div className="stat-item">
                    <span className="stat-label">Đã hoàn thành:</span>
                    <span className="stat-value">
                      {cellNames.filter(name => name && name.trim()).length}
                    </span>
                  </div>
                  <div className="stat-item">
                    <span className="stat-label">Chưa hoàn thành:</span>
                    <span className="stat-value">
                      {cellNames.filter(name => !name || !name.trim()).length}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Save Button */}
            <div className="settings-actions">
              <button onClick={saveSpinSettings} className="btn btn-primary" disabled={loading}>
                <span className="btn-icon">💾</span>
                {loading ? 'Đang lưu...' : 'Lưu cài đặt vòng quay'}
              </button>
            </div>
          </div>
        )}

        {/* Envelope Cards Tab */}
        {activeTab === 'cards' && (
          <div className="admin-section">
            <h3 className="admin-title">Quản lý nội dung thẻ phong bao</h3>
            
            <div className="card-management">
              <h4>Thêm thẻ mới:</h4>
              <div className="form-row">
                <div>
                  <label>Tiêu đề:</label>
                  <input
                    type="text"
                    value={newCard.title}
                    onChange={(e) => setNewCard({...newCard, title: e.target.value})}
                    placeholder="🎊 CHÚC MỪNG NĂM MỚI 🎊"
                  />
                </div>
                <div>
                  <label>Thông điệp:</label>
                  <input
                    type="text"
                    value={newCard.message}
                    onChange={(e) => setNewCard({...newCard, message: e.target.value})}
                    placeholder="Chúc bạn năm mới an khang thịnh vượng!"
                  />
                </div>
                <div className="image-upload-section">
                  <div className="file-input-container">
                    <label>Hình ảnh:</label>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleCardImageChange}
                      className="file-input"
                    />
                  </div>
                  {cardImagePreview && (
                    <div className="image-preview">
                      <img src={cardImagePreview} alt="Preview" className="preview-image" />
                    </div>
                  )}
                </div>
              </div>
              <button onClick={addEnvelopeCard} className="btn" disabled={loading} style={{marginBottom: '20px'}}>
                {loading ? 'Đang thêm...' : 'Thêm thẻ'}
              </button>
            </div>

            <div className="existing-cards">
              <h4>Thẻ hiện có:</h4>
              {envelopeCards.map(card => (
                <div key={card.id} className="card-item">
                  <div className="form-row">
                    <div>
                      <label>Tiêu đề:</label>
                      <input
                        type="text"
                        value={card.title}
                        onChange={(e) => updateEnvelopeCard(card.id, 'title', e.target.value)}
                      />
                    </div>
                    <div>
                      <label>Thông điệp:</label>
                      <input
                        type="text"
                        value={card.message}
                        onChange={(e) => updateEnvelopeCard(card.id, 'message', e.target.value)}
                      />
                    </div>
                  </div>
                  <button 
                    onClick={() => removeEnvelopeCard(card.id)} 
                    className="btn btn-danger"
                    style={{marginTop: '10px'}}
                  >
                    Xóa thẻ
                  </button>
                </div>
              ))}
            </div>

            <button onClick={saveEnvelopeCards} className="btn" disabled={loading}>
              {loading ? 'Đang lưu...' : 'Lưu cài đặt thẻ'}
            </button>
          </div>
        )}
      </div>
    </div>
  )
}

export default Admin

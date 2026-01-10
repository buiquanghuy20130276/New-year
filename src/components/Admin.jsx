import React, { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { createUserWithEmailAndPassword, signOut } from 'firebase/auth'
import { doc, setDoc, getDoc, updateDoc, collection, getDocs, deleteDoc } from 'firebase/firestore'
import { ref, uploadBytes, getDownloadURL, deleteObject } from 'firebase/storage'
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
  
  // User management
  const [users, setUsers] = useState([])
  const [editingUser, setEditingUser] = useState(null)
  const [editUserForm, setEditUserForm] = useState({
    name: '',
    email: '',
    role: 'user',
    image: null
  })
  const [editImagePreview, setEditImagePreview] = useState(null)
  const [searchTerm, setSearchTerm] = useState('')
  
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
    role: 'user'
  })
  const [showCreatePassword, setShowCreatePassword] = useState(false)
  
  // Envelope settings
  const [envelopeSettings, setEnvelopeSettings] = useState({
    quantity: 8,
    minValue: 10000,
    maxValue: 100000,
    step: 10000
  })
  
  // Spin wheel settings
  const [spinSettings, setSpinSettings] = useState({
    quantity: 8,
    minValue: 10000,
    maxValue: 100000,
    step: 10000,
    valuePrefix: '₫'
  })
  
  // Custom cell values for spin wheel
  const [cellValues, setCellValues] = useState([])
  
  // Custom envelope values
  const [envelopeValues, setEnvelopeValues] = useState([])
  
  // Reset dialog state
  const [showResetDialog, setShowResetDialog] = useState(false)
  const [resetSearchTerm, setResetSearchTerm] = useState('')

  useEffect(() => {
    loadSettings()
    loadUsers()
  }, [])

  // Generate random cell values based on settings
  const generateRandomCellValues = (quantity, minValue, maxValue, step) => {
    const values = []
    for (let i = 0; i < quantity; i++) {
      const range = maxValue - minValue
      const steps = Math.floor(range / step)
      const randomStep = Math.floor(Math.random() * (steps + 1))
      const value = minValue + (randomStep * step)
      values.push(value)
    }
    console.log('Generated random cell values:', values) // Debug log
    setCellValues(values)
    return values
  }

  // Generate random envelope values based on settings
  const generateRandomEnvelopeValues = (quantity, minValue, maxValue, step) => {
    const values = []
    for (let i = 0; i < quantity; i++) {
      const range = maxValue - minValue
      const steps = Math.floor(range / step)
      const randomStep = Math.floor(Math.random() * (steps + 1))
      const value = minValue + (randomStep * step)
      values.push(value)
    }
    console.log('Generated random envelope values:', values) // Debug log
    setEnvelopeValues(values)
    return values
  }

  // Update cell values when quantity, minValue, maxValue, or step changes
  useEffect(() => {
    if (spinSettings.quantity > 0 && spinSettings.minValue > 0 && spinSettings.maxValue > 0 && spinSettings.step > 0) {
      // If cellValues length doesn't match quantity, regenerate
      if (cellValues.length !== spinSettings.quantity) {
        generateRandomCellValues(spinSettings.quantity, spinSettings.minValue, spinSettings.maxValue, spinSettings.step)
      }
    } else if (spinSettings.quantity > 0 && cellValues.length === 0) {
      // Initialize with default values if empty
      generateRandomCellValues(spinSettings.quantity, spinSettings.minValue || 10000, spinSettings.maxValue || 100000, spinSettings.step || 10000)
    }
  }, [spinSettings.quantity, spinSettings.minValue, spinSettings.maxValue, spinSettings.step])

  // Update envelope values when quantity, minValue, maxValue, or step changes
  useEffect(() => {
    if (envelopeSettings.quantity > 0 && envelopeSettings.minValue > 0 && envelopeSettings.maxValue > 0 && envelopeSettings.step > 0) {
      // If envelopeValues length doesn't match quantity, regenerate
      if (envelopeValues.length !== envelopeSettings.quantity) {
        generateRandomEnvelopeValues(envelopeSettings.quantity, envelopeSettings.minValue, envelopeSettings.maxValue, envelopeSettings.step)
      }
    } else if (envelopeSettings.quantity > 0 && envelopeValues.length === 0) {
      // Initialize with default values if empty
      generateRandomEnvelopeValues(envelopeSettings.quantity, envelopeSettings.minValue || 10000, envelopeSettings.maxValue || 100000, envelopeSettings.step || 10000)
    }
  }, [envelopeSettings.quantity, envelopeSettings.minValue, envelopeSettings.maxValue, envelopeSettings.step])

  // Regenerate random values button for spin wheel
  const handleRegenerateValues = () => {
    generateRandomCellValues(spinSettings.quantity, spinSettings.minValue, spinSettings.maxValue, spinSettings.step)
  }

  // Regenerate random values button for envelopes
  const handleRegenerateEnvelopeValues = () => {
    generateRandomEnvelopeValues(envelopeSettings.quantity, envelopeSettings.minValue, envelopeSettings.maxValue, envelopeSettings.step)
  }

  // Update single cell value
  const handleCellValueChange = (index, newValue) => {
    const updatedValues = [...cellValues]
    // Ensure newValue is a valid number
    if (isNaN(newValue) || newValue < 0) {
      newValue = spinSettings.minValue
    }
    
    // Clamp to min/max first
    let clampedValue = Math.max(spinSettings.minValue, Math.min(spinSettings.maxValue, newValue))
    
    // Round to nearest step using integer arithmetic to avoid floating point errors
    // Normalize the value relative to minValue
    const normalizedValue = clampedValue - spinSettings.minValue
    // Calculate how many steps from minValue (round to nearest integer)
    const steps = Math.round(normalizedValue / spinSettings.step)
    // Calculate the final rounded value
    const finalValue = spinSettings.minValue + (steps * spinSettings.step)
    
    // Final clamp to ensure it's within bounds
    const finalClamped = Math.max(spinSettings.minValue, Math.min(spinSettings.maxValue, finalValue))
    
    updatedValues[index] = finalClamped
    setCellValues(updatedValues)
  }

  // Update single envelope value
  const handleEnvelopeValueChange = (index, newValue) => {
    const updatedValues = [...envelopeValues]
    // Ensure newValue is a valid number
    if (isNaN(newValue) || newValue < 0) {
      newValue = envelopeSettings.minValue
    }
    
    // Clamp to min/max first
    let clampedValue = Math.max(envelopeSettings.minValue, Math.min(envelopeSettings.maxValue, newValue))
    
    // Round to nearest step using integer arithmetic to avoid floating point errors
    // Normalize the value relative to minValue
    const normalizedValue = clampedValue - envelopeSettings.minValue
    // Calculate how many steps from minValue (round to nearest integer)
    const steps = Math.round(normalizedValue / envelopeSettings.step)
    // Calculate the final rounded value
    const finalValue = envelopeSettings.minValue + (steps * envelopeSettings.step)
    
    // Final clamp to ensure it's within bounds
    const finalClamped = Math.max(envelopeSettings.minValue, Math.min(envelopeSettings.maxValue, finalValue))
    
    updatedValues[index] = finalClamped
    setEnvelopeValues(updatedValues)
  }

  const loadSettings = async () => {
    try {
      const settingsDoc = await getDoc(doc(db, 'settings', 'game'))
      if (settingsDoc.exists()) {
        const data = settingsDoc.data()
        if (data.envelopeSettings) {
          const loadedEnvelopeSettings = {
            quantity: data.envelopeSettings.quantity || 8,
            minValue: data.envelopeSettings.minValue || 10000,
            maxValue: data.envelopeSettings.maxValue || 100000,
            step: data.envelopeSettings.step || 10000
          }
          setEnvelopeSettings(loadedEnvelopeSettings)
          
          // Check if envelopeValues exists and is valid
          const existingEnvelopeValues = data.envelopeSettings.envelopeValues
          const hasValidEnvelopeValues = existingEnvelopeValues && 
            Array.isArray(existingEnvelopeValues) && 
            existingEnvelopeValues.length === loadedEnvelopeSettings.quantity &&
            existingEnvelopeValues.length > 0 &&
            // Check if values are within valid range and not all the same
            existingEnvelopeValues.every(v => v >= loadedEnvelopeSettings.minValue && v <= loadedEnvelopeSettings.maxValue) &&
            (existingEnvelopeValues.length === 1 || new Set(existingEnvelopeValues).size > 1)
          
          if (hasValidEnvelopeValues) {
            console.log('Loading existing envelope values:', existingEnvelopeValues) // Debug log
            setEnvelopeValues(existingEnvelopeValues)
          } else {
            // Generate random values if not exists, quantity changed, or values are invalid
            console.log('Generating new random envelope values (existing values invalid or missing)') // Debug log
            generateRandomEnvelopeValues(loadedEnvelopeSettings.quantity, loadedEnvelopeSettings.minValue, loadedEnvelopeSettings.maxValue, loadedEnvelopeSettings.step)
          }
        } else {
          // Generate default random values
          generateRandomEnvelopeValues(8, 10000, 100000, 10000)
        }
        if (data.spinSettings) {
          const loadedSettings = {
            quantity: data.spinSettings.quantity || 8,
            minValue: data.spinSettings.minValue || 10000,
            maxValue: data.spinSettings.maxValue || 100000,
            step: data.spinSettings.step || 10000,
            valuePrefix: data.spinSettings.valuePrefix || '₫'
          }
          setSpinSettings(loadedSettings)
          
          // Check if cellValues exists and is valid
          const existingCellValues = data.spinSettings.cellValues
          const hasValidCellValues = existingCellValues && 
            Array.isArray(existingCellValues) && 
            existingCellValues.length === loadedSettings.quantity &&
            existingCellValues.length > 0 &&
            // Check if values are within valid range and not all the same
            existingCellValues.every(v => v >= loadedSettings.minValue && v <= loadedSettings.maxValue) &&
            (existingCellValues.length === 1 || new Set(existingCellValues).size > 1)
          
          if (hasValidCellValues) {
            console.log('Loading existing cell values:', existingCellValues) // Debug log
            setCellValues(existingCellValues)
          } else {
            // Generate random values if not exists, quantity changed, or values are invalid
            console.log('Generating new random cell values (existing values invalid or missing)') // Debug log
            generateRandomCellValues(loadedSettings.quantity, loadedSettings.minValue, loadedSettings.maxValue, loadedSettings.step)
          }
        } else {
          // Generate default random values for spin wheel
          generateRandomCellValues(8, 10000, 100000, 10000)
        }
      } else {
        // Generate default random values for both
        generateRandomCellValues(8, 10000, 100000, 10000)
        generateRandomEnvelopeValues(8, 10000, 100000, 10000)
      }
    } catch (error) {
      console.error('Error loading settings:', error)
      // Generate default random values on error
      generateRandomCellValues(8, 10000, 100000, 10000)
      generateRandomEnvelopeValues(8, 10000, 100000, 10000)
    }
  }

  const loadUsers = async () => {
    try {
      const usersSnapshot = await getDocs(collection(db, 'users'))
      const usersList = []
      usersSnapshot.forEach((doc) => {
        usersList.push({
          id: doc.id,
          ...doc.data()
        })
      })
      // Sort by createdAt descending
      usersList.sort((a, b) => {
        const dateA = a.createdAt?.toDate ? a.createdAt.toDate() : new Date(a.createdAt)
        const dateB = b.createdAt?.toDate ? b.createdAt.toDate() : new Date(b.createdAt)
        return dateB - dateA
      })
      setUsers(usersList)
    } catch (error) {
      console.error('Error loading users:', error)
      setMessage('Lỗi tải danh sách người dùng: ' + error.message)
    }
  }

  const handleCreateUser = async (e) => {
    e.preventDefault()
    setLoading(true)
    setMessage('')
    
    try {
      // Create new user (this will automatically sign in the new user)
      const userCredential = await createUserWithEmailAndPassword(auth, newUser.email, newUser.password)
      const newUserAuth = userCredential.user
      
      await setDoc(doc(db, 'users', newUserAuth.uid), {
        name: newUser.name,
        email: newUser.email,
        role: newUser.role,
        createdAt: new Date(),
        envelopeResults: [],
        spinResults: []
      })
      
      // Sign out the newly created user immediately
      await signOut(auth)
      
      setMessage(`Tạo tài khoản "${newUser.email}" thành công! Vui lòng đăng nhập lại với tài khoản admin.`)
      setNewUser({ name: '', email: '', password: '', role: 'user' })
      
      // Redirect to login after a short delay
      setTimeout(() => {
        navigate('/')
      }, 2000)
    } catch (error) {
      setMessage('Lỗi tạo tài khoản: ' + error.message)
      setLoading(false)
    }
  }

  const saveEnvelopeSettings = async () => {
    setLoading(true)
    try {
      const settingsRef = doc(db, 'settings', 'game')
      const settingsDoc = await getDoc(settingsRef)
      
      // Ensure envelopeValues array matches quantity
      let finalEnvelopeValues = envelopeValues
      if (envelopeValues.length !== envelopeSettings.quantity) {
        finalEnvelopeValues = generateRandomEnvelopeValues(envelopeSettings.quantity, envelopeSettings.minValue, envelopeSettings.maxValue, envelopeSettings.step)
      }
      
      const envelopeSettingsToSave = {
        ...envelopeSettings,
        envelopeValues: finalEnvelopeValues
      }
      
      if (settingsDoc.exists()) {
        await updateDoc(settingsRef, {
          envelopeSettings: envelopeSettingsToSave
        })
      } else {
        await setDoc(settingsRef, {
          envelopeSettings: envelopeSettingsToSave,
          spinMode: 'values',
          spinSettings: {
            segments: 8,
            minValue: 10000,
            maxValue: 100000,
            step: 10000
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
      const settingsRef = doc(db, 'settings', 'game')
      const settingsDoc = await getDoc(settingsRef)
      
      // Ensure cellValues array matches quantity
      let finalCellValues = cellValues
      if (cellValues.length !== spinSettings.quantity) {
        finalCellValues = generateRandomCellValues(spinSettings.quantity, spinSettings.minValue, spinSettings.maxValue, spinSettings.step)
      }
      
      const spinSettingsToSave = {
        ...spinSettings,
        cellValues: finalCellValues
      }
      
      if (settingsDoc.exists()) {
        await updateDoc(settingsRef, {
          spinSettings: spinSettingsToSave
        })
      } else {
        await setDoc(settingsRef, {
          envelopeSettings: {
            quantity: 8,
            minValue: 10000,
            maxValue: 100000,
            step: 10000
          },
          spinSettings: spinSettingsToSave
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

  const handleResetUserSpin = async (userId) => {
    if (!window.confirm('Bạn có chắc muốn reset quyền quay cho user này?')) {
      return
    }
    
    setLoading(true)
    try {
      await updateDoc(doc(db, 'users', userId), {
        spinResults: []
      })
      setMessage('Reset quyền quay thành công!')
      setShowResetDialog(false)
      await loadUsers()
    } catch (error) {
      console.error('Reset user spin error:', error)
      setMessage('Lỗi reset: ' + error.message)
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
            maxValue: 100000,
            step: 10000
          },
          spinMode: 'values',
          spinSettings: {
            segments: 8,
            minValue: 10000,
            maxValue: 100000,
            step: 10000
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

  // User management functions
  const handleEditUser = (user) => {
    setEditingUser(user.id)
    setEditUserForm({
      name: user.name || '',
      email: user.email || '',
      role: user.role || 'user',
      image: null
    })
    setEditImagePreview(user.imageUrl || null)
  }

  const handleEditImageChange = (e) => {
    const file = e.target.files[0]
    if (file) {
      setEditUserForm({ ...editUserForm, image: file })
      const reader = new FileReader()
      reader.onload = (e) => setEditImagePreview(e.target.result)
      reader.readAsDataURL(file)
    }
  }

  const handleUpdateUser = async (userId, e) => {
    if (e) {
      e.preventDefault()
      e.stopPropagation()
    }
    
    if (loading) {
      console.log('Already loading, skipping update')
      return
    }
    
    console.log('Updating user:', userId, editUserForm)
    setLoading(true)
    setMessage('')
    
    try {
      let imageUrl = editUserForm.image ? null : editImagePreview
      
      // Upload new image if provided
      if (editUserForm.image) {
        const imageRef = ref(storage, `user-images/${userId}`)
        await uploadBytes(imageRef, editUserForm.image)
        imageUrl = await getDownloadURL(imageRef)
      }
      
      const updateData = {
        name: editUserForm.name,
        role: editUserForm.role
      }
      
      if (imageUrl) {
        updateData.imageUrl = imageUrl
      }
      
      await updateDoc(doc(db, 'users', userId), updateData)
      
      setMessage('Cập nhật thông tin người dùng thành công!')
      setEditingUser(null)
      setEditUserForm({ name: '', email: '', role: 'user', image: null })
      setEditImagePreview(null)
      
      // Reload users list
      await loadUsers()
    } catch (error) {
      console.error('Update user error:', error)
      setMessage('Lỗi cập nhật người dùng: ' + error.message)
    } finally {
      setLoading(false)
    }
  }

  const handleDeleteUser = async (userId, userEmail) => {
    if (!window.confirm(`Bạn có chắc muốn xóa người dùng "${userEmail}"? Hành động này không thể hoàn tác.`)) {
      return
    }
    
    setLoading(true)
    setMessage('')
    
    try {
      // Get user data to check if exists
      const userDoc = await getDoc(doc(db, 'users', userId))
      if (!userDoc.exists()) {
        setMessage('Người dùng không tồn tại!')
        setLoading(false)
        return
      }
      
      // Delete user document from Firestore
      // Note: We skip image deletion due to CORS restrictions in Firebase Storage
      // Images can be manually deleted from Firebase Console if needed
      await deleteDoc(doc(db, 'users', userId))
      
      setMessage('Xóa người dùng thành công! (Lưu ý: Ảnh đại diện vẫn còn trong Storage, có thể xóa thủ công từ Firebase Console nếu cần)')
      
      // Reload users list
      await loadUsers()
    } catch (error) {
      console.error('Delete user error:', error)
      setMessage('Lỗi xóa người dùng: ' + error.message)
    } finally {
      setLoading(false)
    }
  }

  const cancelEdit = (e) => {
    if (e) {
      e.preventDefault()
      e.stopPropagation()
    }
    
    if (loading) {
      console.log('Loading, cannot cancel')
      return
    }
    
    console.log('Canceling edit')
    setEditingUser(null)
    setEditUserForm({ name: '', email: '', role: 'user', image: null })
    setEditImagePreview(null)
  }

  // Filter users based on search term
  const filteredUsers = users.filter(user => {
    const searchLower = searchTerm.toLowerCase()
    return (
      user.name?.toLowerCase().includes(searchLower) ||
      user.email?.toLowerCase().includes(searchLower) ||
      user.role?.toLowerCase().includes(searchLower)
    )
  })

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

        {/* User Management Tab */}
        {activeTab === 'users' && (
          <div className="admin-section">
            <div className="user-management-header">
              <h3 className="admin-title">Quản lý người dùng</h3>
              <div className="user-actions-bar">
                <input
                  type="text"
                  placeholder="🔍 Tìm kiếm theo tên, email, vai trò..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="search-input"
                />
                <button 
                  onClick={loadUsers} 
                  className="btn btn-secondary"
                  title="Làm mới danh sách"
                  type="button"
                >
                  🔄 Làm mới
                </button>
              </div>
            </div>

            {/* Create User Form */}
            <div className="create-user-section">
              <h4 className="section-subtitle">➕ Tạo tài khoản mới</h4>
              <form onSubmit={handleCreateUser} className="user-form">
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
                  <div className="password-input-wrapper" style={{ flex: 1 }}>
                    <input
                      type={showCreatePassword ? 'text' : 'password'}
                      placeholder="Mật khẩu (tối thiểu 6 ký tự)"
                      value={newUser.password}
                      onChange={(e) => setNewUser({...newUser, password: e.target.value})}
                      required
                      minLength="6"
                      style={{ paddingRight: '45px', width: '100%' }}
                    />
                    <button
                      type="button"
                      onClick={() => setShowCreatePassword(!showCreatePassword)}
                      className="password-toggle-btn"
                    >
                      {showCreatePassword ? '👁️' : '👁️‍🗨️'}
                    </button>
                  </div>
                  <select
                    value={newUser.role}
                    onChange={(e) => setNewUser({...newUser, role: e.target.value})}
                  >
                    <option value="user">Người dùng</option>
                    <option value="admin">Quản trị viên</option>
                  </select>
                </div>
                <button type="submit" className="btn" disabled={loading}>
                  {loading ? 'Đang tạo...' : 'Tạo tài khoản'}
                </button>
              </form>
            </div>

            {/* Users List */}
            <div className="users-list-section">
              <h4 className="section-subtitle">
                📋 Danh sách người dùng ({filteredUsers.length}/{users.length})
              </h4>
              
              {filteredUsers.length === 0 ? (
                <div className="empty-state">
                  <p>{searchTerm ? 'Không tìm thấy người dùng nào.' : 'Chưa có người dùng nào.'}</p>
                </div>
              ) : (
                <div className="users-table">
                  {filteredUsers.map((userItem) => (
                    <div key={userItem.id} className="user-item">
                      {editingUser === userItem.id ? (
                        // Edit Mode
                        <div className="user-edit-form">
                          <div className="form-row">
                            <input
                              type="text"
                              placeholder="Họ tên"
                              value={editUserForm.name}
                              onChange={(e) => setEditUserForm({...editUserForm, name: e.target.value})}
                              required
                            />
                            <input
                              type="email"
                              value={editUserForm.email}
                              disabled
                              className="disabled-input"
                            />
                            <select
                              value={editUserForm.role}
                              onChange={(e) => setEditUserForm({...editUserForm, role: e.target.value})}
                            >
                              <option value="user">Người dùng</option>
                              <option value="admin">Quản trị viên</option>
                            </select>
                          </div>
                          <div className="form-row">
                            <div className="image-upload-section">
                              <div className="file-input-container">
                                <label>Ảnh đại diện mới:</label>
                                <input
                                  type="file"
                                  accept="image/*"
                                  onChange={handleEditImageChange}
                                  className="file-input"
                                />
                              </div>
                              {editImagePreview && (
                                <div className="image-preview">
                                  <img src={editImagePreview} alt="Preview" className="preview-image" />
                                </div>
                              )}
                            </div>
                          </div>
                          <div className="user-item-actions">
                            <button
                              onClick={(e) => {
                                console.log('Save button clicked', userItem.id)
                                handleUpdateUser(userItem.id, e)
                              }}
                              className="btn btn-success"
                              disabled={loading}
                              type="button"
                              style={{ pointerEvents: loading ? 'none' : 'auto' }}
                            >
                              {loading ? '⏳ Đang lưu...' : '💾 Lưu'}
                            </button>
                            <button
                              onClick={(e) => {
                                console.log('Cancel button clicked')
                                cancelEdit(e)
                              }}
                              className="btn btn-secondary"
                              disabled={loading}
                              type="button"
                              style={{ pointerEvents: loading ? 'none' : 'auto' }}
                            >
                              ❌ Hủy
                            </button>
                          </div>
                        </div>
                      ) : (
                        // View Mode
                        <>
                          <div className="user-item-info">
                            <div className="user-avatar">
                              {userItem.imageUrl ? (
                                <img src={userItem.imageUrl} alt={userItem.name} />
                              ) : (
                                <div className="avatar-placeholder">
                                  {userItem.name?.charAt(0)?.toUpperCase() || userItem.email?.charAt(0)?.toUpperCase() || 'U'}
                                </div>
                              )}
                            </div>
                            <div className="user-details">
                              <div className="user-name">{userItem.name || 'Chưa có tên'}</div>
                              <div className="user-email">{userItem.email}</div>
                              <div className="user-meta">
                                <span className={`user-role ${userItem.role === 'admin' ? 'admin-badge' : 'user-badge'}`}>
                                  {userItem.role === 'admin' ? '👑 Admin' : '👤 User'}
                                </span>
                                {userItem.createdAt && (
                                  <span className="user-date">
                                    Tạo: {userItem.createdAt.toDate ? 
                                      new Date(userItem.createdAt.toDate()).toLocaleDateString('vi-VN') : 
                                      new Date(userItem.createdAt).toLocaleDateString('vi-VN')}
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>
                          <div className="user-item-actions">
                            <button
                              onClick={() => handleEditUser(userItem)}
                              className="btn btn-edit"
                              title="Chỉnh sửa"
                              type="button"
                            >
                              ✏️ Sửa
                            </button>
                            <button
                              onClick={() => handleDeleteUser(userItem.id, userItem.email)}
                              className="btn btn-danger"
                              disabled={loading || userItem.id === user.uid}
                              title={userItem.id === user.uid ? 'Không thể xóa chính mình' : 'Xóa người dùng'}
                              type="button"
                            >
                              🗑️ Xóa
                            </button>
                          </div>
                        </>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Envelope Settings Tab */}
        {activeTab === 'envelopes' && (
          <div className="admin-section">
            <h3 className="admin-title">🧧 Cài đặt phong bao lì xì</h3>
            
            {/* Global Settings Section */}
            <div className="settings-group">
              <h4 className="settings-group-title">⚙️ Cài đặt chung</h4>
              <div className="form-row">
                <div className="form-field">
                  <label className="form-label">
                    <span className="label-icon">🔢</span>
                    Số lượng phong bao
                  </label>
                  <input
                    type="number"
                    value={envelopeSettings.quantity}
                    onChange={(e) => setEnvelopeSettings({...envelopeSettings, quantity: parseInt(e.target.value) || 8})}
                    className="form-input"
                    placeholder="Nhập số lượng phong bao"
                    min="4"
                    max="12"
                  />
                  <div className="input-info">
                    <span className="info-text">
                      Số lượng phong bao sẽ được tạo (tối thiểu 4, tối đa 12)
                    </span>
                  </div>
                </div>
              </div>
              <div className="form-row">
                <div className="form-field">
                  <label className="form-label">
                    <span className="label-icon">📊</span>
                    Giá trị tối thiểu (VND)
                  </label>
                  <input
                    type="number"
                    value={envelopeSettings.minValue}
                    onChange={(e) => setEnvelopeSettings({...envelopeSettings, minValue: parseInt(e.target.value) || 10000})}
                    className="form-input"
                    placeholder="Nhập giá trị tối thiểu"
                    min="1000"
                  />
                </div>
                <div className="form-field">
                  <label className="form-label">
                    <span className="label-icon">📈</span>
                    Giá trị tối đa (VND)
                  </label>
                  <input
                    type="number"
                    value={envelopeSettings.maxValue}
                    onChange={(e) => setEnvelopeSettings({...envelopeSettings, maxValue: parseInt(e.target.value) || 100000})}
                    className="form-input"
                    placeholder="Nhập giá trị tối đa"
                  />
                </div>
              </div>
              <div className="form-row">
                <div className="form-field">
                  <label className="form-label">
                    <span className="label-icon">🔢</span>
                    Bước nhảy (VND)
                  </label>
                  <input
                    type="number"
                    value={envelopeSettings.step}
                    onChange={(e) => setEnvelopeSettings({...envelopeSettings, step: parseInt(e.target.value) || 10000})}
                    className="form-input"
                    placeholder="Nhập bước nhảy"
                    min="1000"
                  />
                  <div className="input-info">
                    <span className="info-text">
                      Giá trị sẽ được làm tròn theo bước nhảy này
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Custom Envelope Values Section */}
            <div className="settings-group">
              <div className="settings-group-header">
                <h4 className="settings-group-title">💰 Tùy chỉnh giá trị từng phong bao</h4>
                <button
                  type="button"
                  onClick={handleRegenerateEnvelopeValues}
                  className="btn-regenerate-values"
                  disabled={loading}
                >
                  <span className="btn-icon">🎲</span>
                  Tạo giá trị ngẫu nhiên
                </button>
              </div>
              <p className="settings-description">
                Bạn có thể chỉnh sửa giá trị cho từng phong bao. Giá trị sẽ tự động được làm tròn theo bước nhảy và giới hạn trong khoảng min-max.
              </p>
              <div className="cell-values-list">
                {Array.from({ length: envelopeSettings.quantity }).map((_, index) => {
                  const currentValue = envelopeValues[index] !== undefined ? envelopeValues[index] : envelopeSettings.minValue
                  return (
                    <div key={index} className="cell-value-item">
                      <div className="cell-value-label">
                        <span className="cell-number">Phong bao {index + 1}:</span>
                      </div>
                      <div className="cell-value-input-wrapper">
                        <input
                          type="number"
                          value={currentValue}
                          onChange={(e) => {
                            const inputValue = e.target.value
                            // If empty, don't update - keep current value
                            if (inputValue === '') {
                              return
                            }
                            const numValue = parseFloat(inputValue)
                            if (!isNaN(numValue) && numValue >= 0) {
                              handleEnvelopeValueChange(index, numValue)
                            }
                          }}
                          onBlur={(e) => {
                            // If empty on blur, restore to current value
                            if (e.target.value === '' || isNaN(parseFloat(e.target.value))) {
                              // Force re-render with current value
                              handleEnvelopeValueChange(index, currentValue)
                            } else {
                              const inputValue = parseFloat(e.target.value)
                              if (!isNaN(inputValue)) {
                                handleEnvelopeValueChange(index, inputValue)
                              }
                            }
                          }}
                          className="cell-value-input"
                          min={envelopeSettings.minValue}
                          max={envelopeSettings.maxValue}
                          step={envelopeSettings.step}
                        />
                        <span className="cell-value-formatted">
                          = {new Intl.NumberFormat('vi-VN').format(currentValue)} ₫
                        </span>
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>

            {/* Save Button */}
            <div className="settings-actions">
              <button onClick={saveEnvelopeSettings} className="btn btn-primary" disabled={loading}>
                <span className="btn-icon">💾</span>
                {loading ? 'Đang lưu...' : 'Lưu cài đặt phong bao'}
              </button>
            </div>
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
                    <span className="label-icon">🔢</span>
                    Số lượng ô trên vòng quay
                  </label>
                  <input
                    type="number"
                    value={spinSettings.quantity}
                    onChange={(e) => setSpinSettings({...spinSettings, quantity: parseInt(e.target.value) || 8})}
                    className="form-input"
                    placeholder="Nhập số lượng ô"
                    min="2"
                    max="20"
                  />
                  <div className="input-info">
                    <span className="info-text">
                      Số lượng ô sẽ được tạo trên vòng quay (tối thiểu 2, tối đa 20)
                    </span>
                  </div>
                </div>
              </div>
              <div className="form-row">
                <div className="form-field">
                  <label className="form-label">
                    <span className="label-icon">ℹ️</span>
                    Thông tin
                  </label>
                  <div className="info-box">
                    <p>Mỗi ô trên vòng quay sẽ có giá trị ngẫu nhiên được tạo tự động trong khoảng:</p>
                    <p className="info-highlight">
                      {new Intl.NumberFormat('vi-VN').format(spinSettings.minValue)} - {new Intl.NumberFormat('vi-VN').format(spinSettings.maxValue)} {spinSettings.valuePrefix}
                    </p>
                    <p>Giá trị sẽ được làm tròn theo bước nhảy: {new Intl.NumberFormat('vi-VN').format(spinSettings.step)} {spinSettings.valuePrefix}</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Custom Cell Values Section */}
            <div className="settings-group">
              <div className="settings-group-header">
                <h4 className="settings-group-title">💰 Tùy chỉnh giá trị từng ô</h4>
                <button
                  type="button"
                  onClick={handleRegenerateValues}
                  className="btn-regenerate-values"
                  disabled={loading}
                >
                  <span className="btn-icon">🎲</span>
                  Tạo giá trị ngẫu nhiên
                </button>
              </div>
              <p className="settings-description">
                Bạn có thể chỉnh sửa giá trị cho từng ô trên vòng quay. Giá trị sẽ tự động được làm tròn theo bước nhảy và giới hạn trong khoảng min-max.
              </p>
              <div className="cell-values-list">
                {Array.from({ length: spinSettings.quantity }).map((_, index) => {
                  const currentValue = cellValues[index] !== undefined ? cellValues[index] : spinSettings.minValue
                  return (
                    <div key={index} className="cell-value-item">
                      <div className="cell-value-label">
                        <span className="cell-number">Ô {index + 1}</span>
                      </div>
                      <div className="cell-value-input-wrapper">
                        <input
                          type="number"
                          value={currentValue}
                          onChange={(e) => {
                            const inputValue = e.target.value
                            // If empty, don't update - keep current value
                            if (inputValue === '') {
                              return
                            }
                            const numValue = parseFloat(inputValue)
                            if (!isNaN(numValue) && numValue >= 0) {
                              handleCellValueChange(index, numValue)
                            }
                          }}
                          onBlur={(e) => {
                            // If empty on blur, restore to current value
                            if (e.target.value === '' || isNaN(parseFloat(e.target.value))) {
                              // Force re-render with current value
                              handleCellValueChange(index, currentValue)
                            } else {
                              const inputValue = parseFloat(e.target.value)
                              if (!isNaN(inputValue)) {
                                handleCellValueChange(index, inputValue)
                              }
                            }
                          }}
                          className="cell-value-input"
                          min={spinSettings.minValue}
                          max={spinSettings.maxValue}
                          step={spinSettings.step}
                        />
                        <span className="cell-value-formatted">
                          = {new Intl.NumberFormat('vi-VN').format(currentValue)} {spinSettings.valuePrefix}
                        </span>
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>

            {/* Reset Section */}
            <div className="settings-group">
              <h4 className="settings-group-title">🔄 Reset quyền quay</h4>
              <p className="settings-description">
                Reset quyền quay cho user để họ có thể quay lại một lần nữa
              </p>
              <button 
                onClick={() => setShowResetDialog(true)} 
                className="btn btn-secondary"
                disabled={loading}
              >
                <span className="btn-icon">🔄</span>
                Chọn user để reset
              </button>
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

      {/* Reset User Spin Dialog */}
      {showResetDialog && (
        <div className="delete-dialog-overlay" onClick={() => setShowResetDialog(false)}>
          <div className="delete-dialog" onClick={(e) => e.stopPropagation()}>
            <div className="delete-dialog-header">
              <h3 className="delete-dialog-title">🔄 Reset quyền quay</h3>
              <button 
                className="delete-dialog-close"
                onClick={() => setShowResetDialog(false)}
                disabled={loading}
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
                        disabled={loading || !userItem.spinResults || userItem.spinResults.length === 0}
                      >
                        🔄 Reset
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
                disabled={loading}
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

export default Admin

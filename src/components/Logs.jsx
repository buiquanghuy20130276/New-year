import React, { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import { collection, getDocs, doc, updateDoc, arrayRemove, getDoc } from 'firebase/firestore'
import { db } from '../firebase'

function Logs() {
  const navigate = useNavigate()
  const { user, userName, logout } = useAuth()
  const [logs, setLogs] = useState([])
  const [loading, setLoading] = useState(true)
  const [deleting, setDeleting] = useState(false)
  const [showDeleteDialog, setShowDeleteDialog] = useState(false)
  const [selectedLog, setSelectedLog] = useState(null)
  const [filter, setFilter] = useState('all') // 'all', 'envelope', 'spin'
  const [sortBy, setSortBy] = useState('newest') // 'newest', 'oldest', 'amount'
  const [searchTerm, setSearchTerm] = useState('')

  useEffect(() => {
    if (user) {
      loadLogs()
    }
  }, [user])

  const loadLogs = async () => {
    setLoading(true)
    try {
      const usersSnapshot = await getDocs(collection(db, 'users'))
      const allLogs = []

      usersSnapshot.forEach((userDoc) => {
        const userData = userDoc.data()
        const userId = userDoc.id

        // Get envelope results
        if (userData.envelopeResults && Array.isArray(userData.envelopeResults)) {
          userData.envelopeResults.forEach((result, index) => {
            allLogs.push({
              id: `${userId}-envelope-${result.timestamp?.toDate?.()?.getTime() || Date.now()}-${index}`,
              type: 'envelope',
              userId: userId,
              userName: userData.name || userData.email?.split('@')[0] || 'Unknown',
              userEmail: userData.email,
              amount: result.amount,
              formatted: result.formatted,
              timestamp: result.timestamp,
              card: result.card,
              originalData: result // Store original data for deletion
            })
          })
        }

        // Get spin results
        if (userData.spinResults && Array.isArray(userData.spinResults)) {
          userData.spinResults.forEach((result, index) => {
            allLogs.push({
              id: `${userId}-spin-${result.timestamp?.toDate?.()?.getTime() || Date.now()}-${index}`,
              type: 'spin',
              userId: userId,
              userName: userData.name || userData.email?.split('@')[0] || 'Unknown',
              userEmail: userData.email,
              amount: result.amount,
              formatted: result.formatted,
              timestamp: result.timestamp,
              segmentName: result.segmentName,
              originalData: result // Store original data for deletion
            })
          })
        }
      })

      setLogs(allLogs)
    } catch (error) {
      console.error('Error loading logs:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleLogout = async () => {
    const result = await logout()
    if (result.success) {
      navigate('/')
    }
  }

  // Filter and sort logs
  const filteredAndSortedLogs = logs
    .filter(log => {
      // Filter by type
      if (filter !== 'all' && log.type !== filter) return false
      
      // Filter by search term
      if (searchTerm) {
        const searchLower = searchTerm.toLowerCase()
        return (
          log.userName.toLowerCase().includes(searchLower) ||
          log.userEmail?.toLowerCase().includes(searchLower) ||
          log.formatted?.toLowerCase().includes(searchLower) ||
          log.segmentName?.toLowerCase().includes(searchLower)
        )
      }
      
      return true
    })
    .sort((a, b) => {
      const timeA = a.timestamp?.toDate ? a.timestamp.toDate() : new Date(a.timestamp)
      const timeB = b.timestamp?.toDate ? b.timestamp.toDate() : new Date(b.timestamp)
      
      switch (sortBy) {
        case 'newest':
          return timeB - timeA
        case 'oldest':
          return timeA - timeB
        case 'amount':
          return (b.amount || 0) - (a.amount || 0)
        default:
          return timeB - timeA
      }
    })

  const formatDate = (timestamp) => {
    if (!timestamp) return 'N/A'
    const date = timestamp.toDate ? timestamp.toDate() : new Date(timestamp)
    return new Intl.DateTimeFormat('vi-VN', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit'
    }).format(date)
  }

  const handleLogClick = (log) => {
    if (!user || user.role !== 'admin') {
      return // Only admin can delete
    }
    setSelectedLog(log)
    setShowDeleteDialog(true)
  }

  const handleDeleteLog = async () => {
    if (!selectedLog) return

    setDeleting(true)
    try {
      const userDoc = await getDoc(doc(db, 'users', selectedLog.userId))
      if (!userDoc.exists()) {
        alert('Người dùng không tồn tại!')
        return
      }

      const userData = userDoc.data()
      const fieldName = selectedLog.type === 'envelope' ? 'envelopeResults' : 'spinResults'
      const results = userData[fieldName] || []

      // Find the exact match to remove
      const resultToRemove = selectedLog.originalData

      await updateDoc(doc(db, 'users', selectedLog.userId), {
        [fieldName]: arrayRemove(resultToRemove)
      })

      // Reload logs
      await loadLogs()
      setShowDeleteDialog(false)
      setSelectedLog(null)
      alert('Xóa log thành công!')
    } catch (error) {
      console.error('Error deleting log:', error)
      alert('Lỗi xóa log: ' + error.message)
    } finally {
      setDeleting(false)
    }
  }

  const handleCloseDialog = () => {
    if (!deleting) {
      setShowDeleteDialog(false)
      setSelectedLog(null)
    }
  }

  const handleDeleteAllLogs = async () => {
    if (!user || user.role !== 'admin') {
      alert('Chỉ admin mới có quyền xóa tất cả log!')
      return
    }

    const count = filteredAndSortedLogs.length
    if (count === 0) {
      alert('Không có log nào để xóa!')
      return
    }

    if (!window.confirm(`Bạn có chắc muốn xóa TẤT CẢ ${count} log đang hiển thị?\nHành động này không thể hoàn tác!`)) {
      return
    }

    setDeleting(true)
    try {
      // Group logs by userId and type
      const logsByUser = {}
      filteredAndSortedLogs.forEach(log => {
        const key = `${log.userId}-${log.type}`
        if (!logsByUser[key]) {
          logsByUser[key] = {
            userId: log.userId,
            type: log.type,
            logsToDelete: []
          }
        }
        logsByUser[key].logsToDelete.push(log.originalData)
      })

      // Delete logs for each user
      const deletePromises = Object.values(logsByUser).map(async ({ userId, type, logsToDelete }) => {
        const userDoc = await getDoc(doc(db, 'users', userId))
        if (!userDoc.exists()) return

        const fieldName = type === 'envelope' ? 'envelopeResults' : 'spinResults'
        const userData = userDoc.data()
        const currentResults = userData[fieldName] || []

        // Create a set of timestamps and amounts to identify logs to delete
        const deleteSet = new Set()
        logsToDelete.forEach(logToDelete => {
          const time = logToDelete.timestamp?.toDate?.()?.getTime() || new Date(logToDelete.timestamp).getTime()
          const key = `${time}-${logToDelete.amount}`
          deleteSet.add(key)
        })

        // Filter out logs that match any in deleteSet
        const updatedResults = currentResults.filter(result => {
          const time = result.timestamp?.toDate?.()?.getTime() || new Date(result.timestamp).getTime()
          const key = `${time}-${result.amount}`
          return !deleteSet.has(key)
        })

        await updateDoc(doc(db, 'users', userId), {
          [fieldName]: updatedResults
        })
      })

      await Promise.all(deletePromises)
      await loadLogs()
      alert(`Đã xóa thành công ${count} log!`)
    } catch (error) {
      console.error('Error deleting all logs:', error)
      alert('Lỗi xóa log: ' + error.message)
    } finally {
      setDeleting(false)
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
    <div className="container logs-page">
      <div className="user-info logs-header">
        <button onClick={() => navigate('/dashboard')} className="back-btn">
          <span>←</span>
          <span>Về trang chủ</span>
        </button>
        <span className="user-name-display">📋 Quản Lý Log</span>
        <button onClick={handleLogout} className="logout-btn">Đăng xuất</button>
      </div>

      <div className="card logs-card">
        <div className="logs-title-section">
          <h1 className="title logs-title">
            <span className="title-icon">📊</span>
            <span className="title-text">Lịch Sử Rút Thưởng</span>
            <span className="title-icon">📊</span>
          </h1>
          <p className="subtitle logs-subtitle">
            Xem tất cả các lần rút lì xì và quay vòng may mắn
          </p>
        </div>

        {/* Filters and Search */}
        <div className="logs-controls">
          <div className="logs-filters">
            <button
              className={`filter-btn ${filter === 'all' ? 'active' : ''}`}
              onClick={() => setFilter('all')}
            >
              Tất cả
            </button>
            <button
              className={`filter-btn ${filter === 'envelope' ? 'active' : ''}`}
              onClick={() => setFilter('envelope')}
            >
              🧧 Lì Xì
            </button>
            <button
              className={`filter-btn ${filter === 'spin' ? 'active' : ''}`}
              onClick={() => setFilter('spin')}
            >
              🎰 Vòng Quay
            </button>
          </div>

          <div className="logs-search-sort">
            <input
              type="text"
              placeholder="🔍 Tìm kiếm theo tên, email, giá trị..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="logs-search-input"
            />
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="logs-sort-select"
            >
              <option value="newest">Mới nhất</option>
              <option value="oldest">Cũ nhất</option>
              <option value="amount">Giá trị cao nhất</option>
            </select>
          </div>
        </div>

        {/* Stats Summary */}
        <div className="logs-summary">
          <div className="summary-item">
            <span className="summary-label">Tổng số log:</span>
            <span className="summary-value">{filteredAndSortedLogs.length}</span>
          </div>
          <div className="summary-item">
            <span className="summary-label">Lì xì:</span>
            <span className="summary-value">{logs.filter(l => l.type === 'envelope').length}</span>
          </div>
          <div className="summary-item">
            <span className="summary-label">Vòng quay:</span>
            <span className="summary-value">{logs.filter(l => l.type === 'spin').length}</span>
          </div>
          <div className="summary-item">
            <span className="summary-label">Tổng giá trị:</span>
            <span className="summary-value">
              {new Intl.NumberFormat('vi-VN').format(
                logs.reduce((sum, log) => sum + (log.amount || 0), 0)
              )} ₫
            </span>
          </div>
          {user?.role === 'admin' && filteredAndSortedLogs.length > 0 && (
            <div className="summary-item summary-delete-all">
              <button
                onClick={handleDeleteAllLogs}
                className="btn-delete-all"
                disabled={deleting}
              >
                🗑️ Xóa tất cả ({filteredAndSortedLogs.length})
              </button>
            </div>
          )}
        </div>

        {/* Logs Table */}
        {filteredAndSortedLogs.length === 0 ? (
          <div className="logs-empty">
            <div className="empty-icon">📭</div>
            <p>Không có log nào được tìm thấy.</p>
          </div>
        ) : (
          <div className="logs-table-container">
            <table className="logs-table">
              <thead>
                <tr>
                  <th>Thời gian</th>
                  <th>Người dùng</th>
                  <th>Loại</th>
                  <th>Giá trị</th>
                  <th>Chi tiết</th>
                </tr>
              </thead>
              <tbody>
                {filteredAndSortedLogs.map((log) => (
                  <tr 
                    key={log.id} 
                    className={`log-row log-${log.type} ${user?.role === 'admin' ? 'log-row-clickable' : ''}`}
                    onClick={() => user?.role === 'admin' && handleLogClick(log)}
                  >
                    <td className="log-time">
                      <div className="time-icon">🕐</div>
                      <div className="time-text">{formatDate(log.timestamp)}</div>
                    </td>
                    <td className="log-user">
                      <div className="user-name">{log.userName}</div>
                      <div className="user-email">{log.userEmail}</div>
                    </td>
                    <td className="log-type">
                      <span className={`type-badge ${log.type}`}>
                        {log.type === 'envelope' ? '🧧 Lì Xì' : '🎰 Vòng Quay'}
                      </span>
                    </td>
                    <td className="log-amount">
                      <div className="amount-value">{log.formatted || `${new Intl.NumberFormat('vi-VN').format(log.amount || 0)} ₫`}</div>
                    </td>
                    <td className="log-details">
                      {log.type === 'envelope' && log.card && (
                        <div className="detail-card">
                          <div className="card-title-small">{log.card.title || '🎊 Chúc mừng'}</div>
                        </div>
                      )}
                      {log.type === 'spin' && log.segmentName && (
                        <div className="detail-segment">
                          <span className="segment-name">{log.segmentName}</span>
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <div className="logs-footer">
          <button onClick={loadLogs} className="btn btn-secondary">
            🔄 Làm mới
          </button>
        </div>
      </div>

      {/* Delete Confirmation Dialog */}
      {showDeleteDialog && selectedLog && (
        <div className="delete-dialog-overlay" onClick={handleCloseDialog}>
          <div className="delete-dialog" onClick={(e) => e.stopPropagation()}>
            <div className="delete-dialog-header">
              <h3 className="delete-dialog-title">🗑️ Xác nhận xóa log</h3>
              <button 
                className="delete-dialog-close"
                onClick={handleCloseDialog}
                disabled={deleting}
              >
                ✕
              </button>
            </div>
            <div className="delete-dialog-content">
              <p className="delete-dialog-question">
                Bạn có chắc chắn muốn xóa log này?
              </p>
              <div className="delete-dialog-info">
                <div className="info-row">
                  <span className="info-label">👤 Người dùng:</span>
                  <span className="info-value">{selectedLog.userName}</span>
                </div>
                <div className="info-row">
                  <span className="info-label">📧 Email:</span>
                  <span className="info-value">{selectedLog.userEmail}</span>
                </div>
                <div className="info-row">
                  <span className="info-label">🎯 Loại:</span>
                  <span className="info-value">
                    {selectedLog.type === 'envelope' ? '🧧 Lì Xì' : '🎰 Vòng Quay'}
                  </span>
                </div>
                <div className="info-row">
                  <span className="info-label">💰 Giá trị:</span>
                  <span className="info-value">
                    {selectedLog.formatted || `${new Intl.NumberFormat('vi-VN').format(selectedLog.amount || 0)} ₫`}
                  </span>
                </div>
                <div className="info-row">
                  <span className="info-label">🕐 Thời gian:</span>
                  <span className="info-value">{formatDate(selectedLog.timestamp)}</span>
                </div>
                {selectedLog.type === 'envelope' && selectedLog.card && (
                  <div className="info-row">
                    <span className="info-label">🎴 Card:</span>
                    <span className="info-value">{selectedLog.card.title || '🎊 Chúc mừng'}</span>
                  </div>
                )}
                {selectedLog.type === 'spin' && selectedLog.segmentName && (
                  <div className="info-row">
                    <span className="info-label">🎰 Segment:</span>
                    <span className="info-value">{selectedLog.segmentName}</span>
                  </div>
                )}
              </div>
              <p className="delete-dialog-warning">
                ⚠️ Hành động này không thể hoàn tác!
              </p>
            </div>
            <div className="delete-dialog-actions">
              <button
                className="btn-dialog-cancel"
                onClick={handleCloseDialog}
                disabled={deleting}
              >
                Hủy
              </button>
              <button
                className="btn-dialog-delete"
                onClick={handleDeleteLog}
                disabled={deleting}
              >
                {deleting ? 'Đang xóa...' : '🗑️ Xóa'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default Logs

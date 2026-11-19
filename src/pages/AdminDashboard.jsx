
import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'

const initialUsers = [
  { id: 1, name: 'Food Palace', email: 'foodpalace@example.com', role: 'Restaurant', status: 'Active' },
  { id: 2, name: 'Helping Hands NGO', email: 'helpinghands@example.com', role: 'NGO', status: 'Active' },
  { id: 3, name: 'Aarav Sharma', email: 'aarav@example.com', role: 'Volunteer', status: 'Active' },
  { id: 4, name: 'Royal Kitchen', email: 'royalkitchen@example.com', role: 'Restaurant', status: 'Pending' },
  { id: 5, name: 'Hope Foundation', email: 'hope@example.com', role: 'NGO', status: 'Active' },
]

const initialDonations = [
  { id: 101, food: 'Fresh Vegetable Meals', donor: 'Food Palace', quantity: '20 kg', date: '19 Oct 2026', status: 'Available' },
  { id: 102, food: 'Bread & Bakery Items', donor: 'Royal Kitchen', quantity: '50 packets', date: '19 Oct 2026', status: 'Requested' },
  { id: 103, food: 'Fresh Fruit Boxes', donor: 'Green Basket Cafe', quantity: '15 boxes', date: '18 Oct 2026', status: 'Delivered' },
  { id: 104, food: 'Cooked Rice', donor: 'City Restaurant', quantity: '25 kg', date: '18 Oct 2026', status: 'Accepted' },
]



function AdminDashboard() {
  const [activeTab, setActiveTab] = useState('overview')
  const [stats, setStats] = useState({
  totalUsers: 0,
  totalDonations: 0,
  totalRequests: 0,
  totalDistributions: 0
})
 const [users, setUsers] = useState([])
 const [requests, setRequests] = useState([])
 const [volunteers, setVolunteers] = useState([])


useEffect(() => {
  fetch('http://localhost:5000/api/admin/requests', {
    headers: {
      Authorization: 'Bearer ' + localStorage.getItem('foodconnectToken')
    }
  })
    .then(response => response.json())
    .then(data => {
      if (Array.isArray(data)) {
        setRequests(data)
      }
    })
    .catch(error => console.error('Error fetching requests:', error))
}, [])

 
useEffect(() => {
  fetch('http://localhost:5000/api/admin/volunteers', {
    headers: {
      Authorization: 'Bearer ' + localStorage.getItem('foodconnectToken')
    }
  })
    .then(response => response.json())
    .then(data => {
      if (Array.isArray(data)) {
        setVolunteers(data)
      }
    })
    .catch(error => console.error('Error fetching volunteers:', error))
}, [])

 useEffect(() => {
  fetch('http://localhost:5000/api/admin/donations', {
    headers: {
      Authorization: 'Bearer ' + localStorage.getItem('foodconnectToken')
    }
  })
    .then(response => response.json())
    .then(data => {
      if (Array.isArray(data)) {
        setDonations(data.map(item => ({
          id: item.Donation_ID,
          food: item.Food_Name,
          donor: item.Restaurant_Name,
          quantity: `${item.Quantity} ${item.Unit || ''}`,
          date: item.Donation_Date
            ? new Date(item.Donation_Date).toLocaleDateString()
            : 'Not available',
          status: item.Status
        })))
      }
    })
    .catch(error => console.error('Error fetching donations:', error))
}, [])

useEffect(() => {
  fetch('http://localhost:5000/api/admin/stats', {
    headers: {
      Authorization: 'Bearer ' + localStorage.getItem('foodconnectToken')
    }
  })
    .then(response => response.json())
    .then(data => {
      if (data && !data.message) {
        setStats({
          totalUsers: Number(data.totalUsers),
          totalDonations: Number(data.totalDonations),
          totalRequests: Number(data.totalRequests),
          totalDistributions: Number(data.totalDistributions)
        })
      }
    })
    .catch(error => console.error('Error fetching stats:', error))
}, [])

  const [donations, setDonations] = useState([])
  const [notice, setNotice] = useState('')
  const [searchTerm, setSearchTerm] = useState('')
  const [roleFilter, setRoleFilter] = useState('All')
 const [activityItems, setActivityItems] = useState([])

const [donationFilter, setDonationFilter] = useState('All')


useEffect(() => {
  fetch('http://localhost:5000/api/admin/activity', {
    headers: {
      Authorization: 'Bearer ' + localStorage.getItem('foodconnectToken')
    }
  })
    .then(response => response.json())
    .then(data => {
      if (Array.isArray(data)) {
        setActivityItems(data.map(item => ({
          icon: item.icon,
          title: item.title,
          detail: item.detail,
          time: item.event_date
            ? new Date(item.event_date).toLocaleString()
            : 'Recently'
        })))
      }
    })
    .catch(error => console.error('Error fetching activity:', error))
}, [])


  const activeUsers = users.filter((user) => user.status === 'Active').length
  const pendingUsers = users.filter((user) => user.status === 'Pending').length
  const deliveredDonations = donations.filter((item) => item.status === 'Delivered').length
  const pendingDonations = donations.filter(
    (item) => item.status === 'Available' || item.status === 'Requested'
  ).length

  const filteredUsers = users.filter((user) => {
    const matchesSearch =
      user.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      user.email.toLowerCase().includes(searchTerm.toLowerCase())

    const matchesRole = roleFilter === 'All' || user.role === roleFilter
    return matchesSearch && matchesRole
  })

  const filteredDonations = donations.filter((item) => {
    const matchesSearch =
      item.food.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.donor.toLowerCase().includes(searchTerm.toLowerCase())

    const matchesStatus =
      donationFilter === 'All' || item.status === donationFilter

    return matchesSearch && matchesStatus
  })

 const changeUserStatus = async (id) => {
  const selectedUser = users.find(user => user.id === id)
  if (!selectedUser) return

  const nextStatus = selectedUser.status === 'Active' ? 'Pending' : 'Active'

  try {
    const response = await fetch(
      `http://localhost:5000/api/admin/users/${id}/status`,
      {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: 'Bearer ' + localStorage.getItem('foodconnectToken')
        },
        body: JSON.stringify({
          isActive: nextStatus === 'Active' ? 1 : 0
        })
      }
    )

    const data = await response.json()

    if (!response.ok) {
      setNotice(data.message || 'Could not update user status.')
      return
    }

    setUsers(current =>
      current.map(user =>
        user.id === id ? { ...user, status: nextStatus } : user
      )
    )

    setNotice(`${selectedUser.name} is now marked ${nextStatus}.`)
  } catch (error) {
    setNotice('Cannot connect to the server.')
  }
}


const updateDonationStatus = async (id, nextStatus) => {
  try {
    const response = await fetch(
      `http://localhost:5000/api/admin/donations/${id}/status`,
      {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: 'Bearer ' + localStorage.getItem('foodconnectToken')
        },
        body: JSON.stringify({ status: nextStatus })
      }
    )

    const data = await response.json()

    if (!response.ok) {
      setNotice(data.message || 'Could not update donation status.')
      return
    }

    setDonations(current =>
      current.map(item =>
        item.id === id ? { ...item, status: nextStatus } : item
      )
    )

    setNotice(data.message)
  } catch (error) {
    setNotice('Cannot connect to the server.')
  }
}
const updateRequestStatus = async (id, status) => {
  try {
    const response = await fetch(
      `http://localhost:5000/api/admin/requests/${id}/status`,
      {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: 'Bearer ' + localStorage.getItem('foodconnectToken')
        },
        body: JSON.stringify({ status })
      }
    )

    const data = await response.json()

    if (!response.ok) {
      setNotice(data.message || 'Could not update request.')
      return
    }

    setRequests(current =>
      current.map(item =>
        item.Request_ID === id
          ? { ...item, Status: status }
          : item
      )
    )

    setNotice(data.message)
  } catch (error) {
    console.error(error)
    setNotice('Could not connect to the server.')
  }
}

const assignVolunteer = async (requestId, volunteerId) => {
  try {
    const response = await fetch(
      'http://localhost:5000/api/admin/assignments',
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: 'Bearer ' + localStorage.getItem('foodconnectToken')
        },
        body: JSON.stringify({ requestId, volunteerId })
      }
    )

    const data = await response.json()

    if (!response.ok) {
      setNotice(data.message || 'Could not assign volunteer.')
      return
    }

    setNotice(data.message)

    setVolunteers(current =>
      current.filter(item => item.Volunteer_ID !== Number(volunteerId))
    )
  } catch (error) {
    console.error(error)
    setNotice('Could not connect to the server.')
  }
}

  const openTab = (tab) => {
    setActiveTab(tab)
    setSearchTerm('')
    setNotice('')
  }

  const logout = () => {
    localStorage.removeItem('foodconnectRole')
    window.location.href = '/'
  }

  const donationStatusClass = (status) => {
    if (status === 'Delivered') return 'fc-status-completed'
    if (status === 'Accepted') return 'fc-status-picked'
    if (status === 'Requested') return 'fc-status-transit'
    return 'fc-status-assigned'
  }

  return (
    <div className="fc-dashboard-shell">
      <aside className="fc-sidebar">
        <Link to="/" className="fc-side-brand">
  <img
    src="/logo-2.png"
    alt="FoodConnect Logo"
    className="fc-sidebar-logo"
  />
</Link>

        <div className="fc-side-user">
          <div className="fc-avatar"></div>
          <div>
            <strong>Administrator</strong>
            <br />
            <span>Platform Manager</span>
          </div>
        </div>

        

        <button
          className={`fc-side-link ${activeTab === 'overview' ? 'active' : ''}`}
          onClick={() => openTab('overview')}
        >
          <span>▦</span> Overview
        </button>

        <button
          className={`fc-side-link ${activeTab === 'users' ? 'active' : ''}`}
          onClick={() => openTab('users')}
        >
          <span>♙</span> Manage Users
        </button>

        <button
          className={`fc-side-link ${activeTab === 'donations' ? 'active' : ''}`}
          onClick={() => openTab('donations')}
        >
          <span>♡</span> Manage Donations
        </button>

        <button
          className={`fc-side-link ${activeTab === 'activity' ? 'active' : ''}`}
          onClick={() => openTab('activity')}
        >
          <span>◷</span> Recent Activity
        </button>

<button
  className={`fc-side-link ${activeTab === 'requests' ? 'active' : ''}`}
  onClick={() => openTab('requests')}
>
  <span>☷</span> Manage Requests
</button>

        <div className="fc-sidebar-bottom">
          <div className="fc-sidebar-help">
            <strong>Admin control centre</strong>
            <p>Monitor donations and help keep food moving to communities.</p>
          </div>
          <button className="fc-side-link fc-logout" onClick={logout}>
            <span>↪</span> Log Out
          </button>
        </div>
      </aside>

      <main className="fc-dashboard-main">
        <header className="fc-dash-topbar">
          <div>
            <p className="fc-dash-eyebrow">FOODCONNECT MANAGEMENT</p>
            <h1>
              {activeTab === 'overview' && 'Admin Overview'}
              {activeTab === 'users' && 'Manage Users'}
              {activeTab === 'donations' && 'Manage Donations'}
              {activeTab === 'activity' && 'Recent Activity'}
            </h1>
          </div>
          <Link to="/" className="fc-dashboard-home-link">
            Visit Website ↗
          </Link>
        </header>

        {notice && (
          <div className="fc-volunteer-notice" role="status">
            <span>✓</span> {notice}
            <button onClick={() => setNotice('')} aria-label="Dismiss message">
              ×
            </button>
          </div>
        )}

        {activeTab === 'overview' && (
          <>
            <section className="fc-dash-stats">
  <div className="fc-stat-card">
    <div className="fc-stat-icon">♙</div>
    <span>Registered Users</span>
    <br/>
    <strong>{stats.totalUsers}</strong>
    <br/>
    <small>Across all user roles</small>
  </div>

  <div className="fc-stat-card">
    <div className="fc-stat-icon">♡</div>
    <span>Total Donations</span>
    <br/>
    <strong>{stats.totalDonations}</strong>
    <br/>
    <small>Real donation records</small>
  </div>

  <div className="fc-stat-card">
    <div className="fc-stat-icon">↗</div>
    <span>NGO Requests</span>
    <br/>
    <strong>{stats.totalRequests}</strong>
    <br/>
    <small>Total food requests</small>
  </div>

  <div className="fc-stat-card">
    <div className="fc-stat-icon">✓</div>
    <span>Distributions</span>
    <br/>
    <strong>{stats.totalDistributions}</strong>
    <br/>
    <small>Recorded distributions</small>
  </div>
</section>

            <section className="fc-dash-stats">
              <div className="fc-stat-card">
                <div className="fc-stat-icon">♙</div>
                <span>Registered Users</span>
                <br/>
                <strong>{users.length}</strong>
                <br/>
                <small>Across all user roles</small>
                
              </div>
              <div className="fc-stat-card">
                <div className="fc-stat-icon">✓</div>
                <span>Active Users</span>
                <br/>
                <strong>{activeUsers}</strong>
                <br/>
                <small>Currently marked active</small>
              </div>
              <div className="fc-stat-card">
                <div className="fc-stat-icon">♡</div>
                <span>Total Donations</span>
                <br/>
                <strong>{donations.length}</strong>
                <br/>
                <small>Sample donation records</small>
              </div>
              <div className="fc-stat-card">
                <div className="fc-stat-icon">◷</div>
                <span>Awaiting Action</span>
                <br/>
                <strong>{pendingDonations + pendingUsers}</strong>
                <br/>
                <small>Pending demo records</small>
              </div>
            </section>

            <div className="fc-admin-overview-grid">
              <section className="fc-dash-panel">
                <div className="fc-panel-heading">
                  <div>
                    <h2>Recent Donations</h2>
                    <p>Latest food donation records.</p>
                  </div>
                  <button
                    className="fc-admin-text-button"
                    onClick={() => openTab('donations')}
                  >
                    View all →
                  </button>
                </div>

                <div className="fc-admin-table-wrap">
                  <table className="fc-data-table">
                    <thead>
                      <tr>
                        <th>Food Item</th>
                        <th>Donor</th>
                        <th>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {donations.slice(0, 4).map((item) => (
                        <tr key={item.id}>
                          <td>
                            <strong>{item.food}</strong>
                            <small className="fc-admin-cell-subtitle">
                              {item.quantity}
                            </small>
                          </td>
                          <td>{item.donor}</td>
                          <td>
                            <span className={`fc-status-pill ${donationStatusClass(item.status)}`}>
                              {item.status}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>

              <section className="fc-dash-panel fc-admin-activity-panel">
                <div className="fc-panel-heading">
                  <div>
                    <h2>Recent Activity</h2>
                    <p>Example platform events.</p>
                  </div>
                  <button
                    className="fc-admin-text-button"
                    onClick={() => openTab('activity')}
                  >
                    View all →
                  </button>
                </div>

                <div className="fc-admin-activity-list">
                  {activityItems.slice(0, 3).map((item, index) => (
                    <div className="fc-admin-activity-item" key={item.title}>
                      <span className="fc-admin-activity-icon">{item.icon}</span>
                      <div>
                        <strong>{item.title}</strong>
                        <p>{item.detail}</p>
                        <small>{item.time}</small>
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            </div>

            <section className="fc-dash-panel fc-admin-quick-actions">
              <div className="fc-panel-heading">
                <div>
                  <h2>Quick Actions</h2>
                  <p>Go directly to common management tasks.</p>
                </div>
              </div>
              <div className="fc-admin-action-grid">
                <button onClick={() => openTab('users')}>
                  <span>♙</span>
                  <strong>Review Users</strong>
                  <small>Check account statuses</small>
                </button>
                <button onClick={() => openTab('donations')}>
                  <span>♡</span>
                  <strong>Review Donations</strong>
                  <small>Monitor food listings</small>
                </button>
                <button onClick={() => openTab('activity')}>
                  <span>◷</span>
                  <strong>View Activity</strong>
                  <small>See example events</small>
                </button>
              </div>
            </section>
          </>
        )}

        {activeTab === 'users' && (
          <section className="fc-dash-panel fc-admin-management-panel">
            <div className="fc-panel-heading">
              <div>
                <h2>User Accounts</h2>
                <p>Search accounts and change their demo status.</p>
              </div>
              <span className="fc-assignment-count">{users.length} users</span>
            </div>

            <div className="fc-admin-filters">
              <input
                type="search"
                placeholder="Search name or email..."
                aria-label="Search users"
                value={searchTerm}
                onChange={(event) => setSearchTerm(event.target.value)}
              />
              <select
                aria-label="Filter users by role"
                value={roleFilter}
                onChange={(event) => setRoleFilter(event.target.value)}
              >
                <option value="All">All roles</option>
                <option value="Restaurant">Restaurant</option>
                <option value="NGO">NGO</option>
                <option value="Volunteer">Volunteer</option>
              </select>
            </div>

            <div className="fc-admin-table-wrap">
              <table className="fc-data-table">
                <thead>
                  <tr>
                    <th>User</th>
                    <th>Role</th>
                    <th>Status</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredUsers.map((user) => (
                    <tr key={user.id}>
                      <td>
                        <strong>{user.name}</strong>
                        <small className="fc-admin-cell-subtitle">{user.email}</small>
                      </td>
                      <td>{user.role}</td>
                      <td>
                        <span className={`fc-status-pill ${user.status === 'Active' ? 'fc-status-completed' : 'fc-status-assigned'}`}>
                          {user.status}
                        </span>
                      </td>
                      <td>
                        <button
                          className="fc-admin-table-button"
                          onClick={() => changeUserStatus(user.id)}
                        >
                          {user.status === 'Active' ? 'Mark Pending' : 'Activate'}
                        </button>
                      </td>
                    </tr>
                  ))}
                  {filteredUsers.length === 0 && (
                    <tr>
                      <td colSpan="4" className="fc-admin-no-results">
                        No users match your search.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {activeTab === 'donations' && (
          <section className="fc-dash-panel fc-admin-management-panel">
            <div className="fc-panel-heading">
              <div>
                <h2>Donation Records</h2>
                <p>Review and update the status of sample donations.</p>
              </div>
              <span className="fc-assignment-count">{donations.length} records</span>
            </div>

            <div className="fc-admin-filters">
              <input
                type="search"
                placeholder="Search food or donor..."
                aria-label="Search donations"
                value={searchTerm}
                onChange={(event) => setSearchTerm(event.target.value)}
              />
              <select
                aria-label="Filter donations by status"
                value={donationFilter}
                onChange={(event) => setDonationFilter(event.target.value)}
              >
                <option value="All">All statuses</option>
                <option value="Available">Available</option>
                <option value="Requested">Requested</option>
                <option value="Accepted">Accepted</option>
                <option value="Delivered">Delivered</option>
              </select>
            </div>

            <div className="fc-admin-table-wrap">
              <table className="fc-data-table">
                <thead>
                  <tr>
                    <th>Food Item</th>
                    <th>Donor</th>
                    <th>Date Listed</th>
                    <th>Status</th>
                    <th>Update Status</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredDonations.map((item) => (
                    <tr key={item.id}>
                      <td>
                        <strong>{item.food}</strong>
                        <small className="fc-admin-cell-subtitle">{item.quantity}</small>
                      </td>
                      <td>{item.donor}</td>
                      <td>{item.date}</td>
                      <td>
                        <span className={`fc-status-pill ${donationStatusClass(item.status)}`}>
                          {item.status}
                        </span>
                      </td>
                      <td>
                        <select
                          className="fc-admin-status-select"
                          aria-label={`Update status for ${item.food}`}
                          value={item.status}
                          onChange={(event) => updateDonationStatus(item.id, event.target.value)}
                        >
                          <option value="Available">Available</option>
                          <option value="Requested">Requested</option>
                          <option value="Accepted">Accepted</option>
                          <option value="Delivered">Delivered</option>
                        </select>
                      </td>
                    </tr>
                  ))}
                  {filteredDonations.length === 0 && (
                    <tr>
                      <td colSpan="5" className="fc-admin-no-results">
                        No donations match your search.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </section>
        )}


{activeTab === 'requests' && (
  <section className="fc-dash-panel fc-admin-management-panel">
    <div className="fc-panel-heading">
      <div>
        <h2>NGO Requests</h2>
        <p>Review food requests and approve or reject them.</p>
      </div>
      <span className="fc-assignment-count">
        {requests.length} requests
      </span>
    </div>

    <div className="fc-admin-table-wrap">
      <table className="fc-data-table">
        <thead>
          <tr>
            <th>NGO</th>
            <th>Food</th>
            <th>Quantity</th>
            <th>Status</th>
            <th>Action</th>
          </tr>
        </thead>
        <tbody>
          {requests.map(item => (
            <tr key={item.Request_ID}>
              <td>{item.NGO_Name}</td>
              <td>{item.Food_Name}</td>
              <td>{item.Requested_Quantity} {item.Unit}</td>
              <td>
                <span className="fc-status-pill">
                  {item.Status}
                </span>
              </td>
                            <td>
                {item.Status === 'Pending' ? (
                  <>
                    <button
                      className="fc-admin-table-button"
                      onClick={() => updateRequestStatus(item.Request_ID, 'Approved')}
                    >
                      Approve
                    </button>
                    {' '}
                    <button
                      className="fc-admin-table-button"
                      onClick={() => updateRequestStatus(item.Request_ID, 'Rejected')}
                    >
                      Reject
                    </button>
                  </>
                ) : item.Status === 'Approved' ? (
                  <select
                    value=""
                    onChange={(event) => {
                      if (event.target.value) {
                        assignVolunteer(item.Request_ID, event.target.value)
                      }
                    }}
                  >
                    <option value="">Assign Volunteer</option>
                    {volunteers.map(volunteer => (
                      <option
                        key={volunteer.Volunteer_ID}
                        value={volunteer.Volunteer_ID}
                      >
                        {volunteer.Volunteer_Name}
                      </option>
                    ))}
                  </select>
                ) : (
                  item.Status
                )}
              </td>
            </tr>
          ))}

          {requests.length === 0 && (
            <tr>
              <td colSpan="5" className="fc-admin-no-results">
                No NGO requests found.
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  </section>
)}

        {activeTab === 'activity' && (
          <section className="fc-dash-panel fc-admin-management-panel">
            <div className="fc-panel-heading">
              <div>
                <h2>Platform Activity</h2>
                <p>Example events to illustrate an admin activity feed.</p>
              </div>
            </div>

            <div className="fc-admin-activity-list fc-admin-full-activity">
              {activityItems.map((item) => (
                <div className="fc-admin-activity-item" key={item.title}>
                  <span className="fc-admin-activity-icon">{item.icon}</span>
                  <div>
                    <strong>{item.title}</strong>
                    <p>{item.detail}</p>
                    <small>{item.time}</small>
                  </div>
                </div>
              ))}
            </div>
            <p className="fc-admin-demo-note">
              These are sample activities. Live activity tracking will require a
              backend connection.
            </p>
          </section>
        )}

        <footer className="fc-dashboard-footer">
          <span>© 2026 FoodConnect</span>
          <span>Reducing waste. Sharing hope.</span>
        </footer>
      </main>
    </div>
  )
}

export default AdminDashboard

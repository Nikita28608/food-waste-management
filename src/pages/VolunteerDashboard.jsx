import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'

const initialAssignments = [
  {
    id: 1,
    food: 'Fresh Vegetable Meals',
    quantity: '20 kg',
    pickup: 'MI Road, Jaipur',
    delivery: 'Community Distribution Point, Jaipur',
    time: 'Today, 8:00 PM',
    status: 'Assigned',
    image:
      'https://images.unsplash.com/photo-1547592180-85f173990554?auto=format&fit=crop&w=800&q=80',
  },
  {
    id: 2,
    food: 'Bread & Bakery Items',
    quantity: '50 packets',
    pickup: 'Mansarovar, Jaipur',
    delivery: 'Community Food Centre, Jaipur',
    time: 'Today, 8:30 PM',
    status: 'Picked Up',
    image:
      'https://images.unsplash.com/photo-1509440159596-0249088772ff?auto=format&fit=crop&w=800&q=80',
  },
  {
    id: 3,
    food: 'Fresh Fruit Boxes',
    quantity: '15 boxes',
    pickup: 'Vaishali Nagar, Jaipur',
    delivery: 'Community Distribution Point, Jaipur',
    time: 'Today, 9:00 PM',
    status: 'Out for Delivery',
    image:
      'https://images.unsplash.com/photo-1610832958506-aa56368176cf?auto=format&fit=crop&w=800&q=80',
  },

]

const statusSteps = [
  'Assigned',
  'Picked Up',
  'Out for Delivery',
  'Completed',
]

function VolunteerDashboard() {
  const [assignments, setAssignments] = useState([])
  const [activeTab, setActiveTab] = useState('assignments')
  const [notice, setNotice] = useState('')
  const [showDistributionForm, setShowDistributionForm] = useState(false)
const [selectedAssignmentId, setSelectedAssignmentId] = useState(null)
const [quantityDistributed, setQuantityDistributed] = useState('')
const [peopleServed, setPeopleServed] = useState('')
const [distributionLocation, setDistributionLocation] = useState('')

useEffect(() => {
  fetch('http://localhost:5000/api/volunteer/assignments', {
    headers: {
      Authorization: 'Bearer ' + localStorage.getItem('foodconnectToken')
    }
  })
    .then(response => response.json())
    .then(data => {
      if (Array.isArray(data)) {
        setAssignments(data)
      } else {
        console.log(data.message)
      }
    })
    .catch(error => console.error('Assignment fetch error:', error))
}, [])


 const completed = assignments.filter(
  (item) => item.Status === 'Completed'
)

 const activeAssignments = assignments.filter(
  (item) => item.Status !== 'Completed'
)

  const deliveredQuantity = completed.reduce((total, item) => {
    const quantity = parseFloat(item.Quantity)
    return total + (Number.isNaN(quantity) ? 0 : quantity)
  }, 0)


const updateStatus = async (id) => {
  const assignment = assignments.find(
    (item) => item.Assignment_ID === id
  )

  if (!assignment) return

  const currentIndex = statusSteps.indexOf(assignment.Status)

  if (currentIndex < 0 || currentIndex === statusSteps.length - 1) return

  const nextStatus = statusSteps[currentIndex + 1]

  try {
    const response = await fetch(
      `http://localhost:5000/api/volunteer/assignments/${id}/status`,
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
      setNotice(data.message || 'Could not update assignment.')
      return
    }

    setAssignments((current) =>
      current.map((item) =>
        item.Assignment_ID === id
          ? { ...item, Status: nextStatus }
          : item
      )
    )

    setNotice(`Assignment updated to "${nextStatus}".`)
  } catch (error) {
    console.error(error)
    setNotice('Could not connect to the server.')
  }
}


const completeDelivery = async (event) => {
  event.preventDefault()

  try {
    const response = await fetch(
      `http://localhost:5000/api/volunteer/assignments/${selectedAssignmentId}/complete`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: 'Bearer ' + localStorage.getItem('foodconnectToken')
        },
        body: JSON.stringify({
          quantityDistributed,
          peopleServed,
          distributionLocation
        })
      }
    )

    const data = await response.json()

    if (!response.ok) {
      setNotice(data.message || 'Could not complete delivery.')
      return
    }

    setAssignments(current =>
      current.map(item =>
        item.Assignment_ID === selectedAssignmentId
          ? { ...item, Status: 'Completed' }
          : item
      )
    )

    setShowDistributionForm(false)
    setQuantityDistributed('')
    setPeopleServed('')
    setDistributionLocation('')
    setNotice(data.message)
  } catch (error) {
    console.error(error)
    setNotice('Could not connect to the server.')
  }
}

  const getActionLabel = (status) => {
    if (status === 'Assigned') return 'Confirm Pickup'
    if (status === 'Picked Up') return 'Start Delivery'
    if (status === 'Out for Delivery') return 'Complete Delivery'
    return 'Completed'
  }

  const getStatusClass = (status) => {
    if (status === 'Completed') return 'fc-status-completed'
    if (status === 'Out for Delivery') return 'fc-status-transit'
    if (status === 'Picked Up') return 'fc-status-picked'
    return 'fc-status-assigned'
  }

  const logout = () => {
    localStorage.removeItem('foodconnectRole')
    window.location.href = '/'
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
  <br />
</Link>

        <div className="fc-side-user">
          <div className="fc-avatar"></div>
          <div>
            <strong>VOLUNTEER</strong>
            <br />
            <span>Delivery Partner</span>
            <br />
          </div>
        </div>
<br/>

        <button
          className={`fc-side-link ${activeTab === 'assignments' ? 'active' : ''}`}
          onClick={() => {
            setActiveTab('assignments')
            setNotice('')
          }}
        >
          <span>▦</span> My Assignments
        </button>

        <button
          className={`fc-side-link ${activeTab === 'completed' ? 'active' : ''}`}
          onClick={() => {
            setActiveTab('completed')
            setNotice('')
          }}
        >
          <span>✓</span> Completed Deliveries
        </button>

        <button
          className={`fc-side-link ${activeTab === 'impact' ? 'active' : ''}`}
          onClick={() => {
            setActiveTab('impact')
            setNotice('')
          }}
        >
          <span>♡</span> My Impact
        </button>

        <button
          className={`fc-side-link ${activeTab === 'profile' ? 'active' : ''}`}
          onClick={() => {
            setActiveTab('profile')
            setNotice('')
          }}
        >
          <span>◎</span> My Profile
        </button>

        <div className="fc-sidebar-bottom">
          <div className="fc-sidebar-help">
            <strong>Making a difference!</strong>
            <p>Every delivery brings a meal closer to someone in need.</p>
          </div>
          <button className="fc-side-link fc-logout" onClick={logout}>
            <span>↪</span> Log Out
          </button>
        </div>
      </aside>

      <main className="fc-dashboard-main">
        <header className="fc-dash-topbar">
          <div>
            <p className="fc-dash-eyebrow">VOLUNTEER WORKSPACE</p>
            <h1>
              {activeTab === 'assignments' && 'My Assignments'}
              {activeTab === 'completed' && 'Completed Deliveries'}
              {activeTab === 'impact' && 'My Community Impact'}
              {activeTab === 'profile' && 'My Profile'}
            </h1>
          </div>
          <Link to="/" className="fc-dashboard-home-link">
            Visit Website ↗
          </Link>
        </header>
        
{showDistributionForm && (
  <form className="fc-dash-panel" onSubmit={completeDelivery}>
    <h2>Complete Delivery</h2>

    <label>Quantity Distributed</label>
    <input
      type="number"
      min="0.01"
      step="0.01"
      value={quantityDistributed}
      onChange={(event) => setQuantityDistributed(event.target.value)}
      required
    />

    <label>People Served</label>
    <input
      type="number"
      min="0"
      step="1"
      value={peopleServed}
      onChange={(event) => setPeopleServed(event.target.value)}
      required
    />

    <label>Distribution Location</label>
    <input
      type="text"
      value={distributionLocation}
      onChange={(event) => setDistributionLocation(event.target.value)}
      placeholder="Enter delivery location"
    />

    <button type="submit">Save Distribution</button>

    <button
      type="button"
      onClick={() => setShowDistributionForm(false)}
    >
      Cancel
    </button>
  </form>
)}

        {notice && (
          <div className="fc-volunteer-notice" role="status">
            <span>✓</span> {notice}
            <button onClick={() => setNotice('')} aria-label="Dismiss message">
              ×
            </button>
          </div>
        )}

        <section className="fc-dash-welcome">
          <div>
            <span className="fc-welcome-tag">YOUR KINDNESS COUNTS</span>
            <h2>Every delivery makes a difference.</h2>
            <p>
              Collect surplus food, deliver it safely, and help your community
              fight food waste.
            </p>
            <button
              className="fc-volunteer-primary"
              onClick={() => {
                setActiveTab('assignments')
                setNotice('')
              }}
            >
              View My Assignments →
            </button>
          </div>
            <img
  className="fc-volunteer-welcome-image"
  src="https://sowhatelse.org/wp-content/uploads/2024/08/food-bank-volunteer-1.jpg"
  alt="Volunteers preparing food for distribution"
/>
        </section>

        <section className="fc-dash-stats">
          <div className="fc-stat-card">
            <div className="fc-stat-icon">▦</div>
            <span>Active Assignments</span>
            <br/>
            <strong>{activeAssignments.length}</strong>
            <br/>
            <small>Deliveries in progress</small>
          </div>

          <div className="fc-stat-card">
            <div className="fc-stat-icon">✓</div>
            <span>Completed Deliveries</span>
            <br/>
            <strong>{completed.length}</strong>
            <br/>
            <small>Successfully delivered</small>
          </div>

          <div className="fc-stat-card">
            <div className="fc-stat-icon">♧</div>
            <span>Completed Food Items</span>
            <br/>
            <strong>{deliveredQuantity}</strong>
            <br/>
            <small>Sum of displayed quantities</small>
          </div>

          <div className="fc-stat-card">
            <div className="fc-stat-icon">♡</div>
            <span>People Helped</span>
            <br/>
            <strong>—</strong>
            <br/>
            <small>Impact tracking not connected</small>
          </div>
        </section>

        {activeTab === 'assignments' && (
          <section className="fc-dash-panel fc-volunteer-assignments">
            <div className="fc-panel-heading">
              <div>
                <h2>Delivery Assignments</h2>
                <p>Track each donation from pickup to delivery.</p>
              </div>
              <span className="fc-assignment-count">
                {activeAssignments.length} active
              </span>
            </div>

            {assignments.length === 0 ? (
              <div className="fc-ngo-empty">
                <h3>No assignments yet</h3>
                <p>Your new volunteer assignments will appear here.</p>
              </div>
            ) : (
              <div className="fc-volunteer-list">
                
{assignments.map((item) => (
  <article className="fc-volunteer-card" key={item.Assignment_ID}>
    <div className="fc-volunteer-card-body">
      <div className="fc-volunteer-card-heading">
        <div>
          <h3>{item.Food_Name}</h3>
          <p>Volunteer food collection assignment</p>
        </div>
        <span className={`fc-status-pill ${getStatusClass(item.Status)}`}>
          {item.Status}
        </span>
      </div>

      <div className="fc-volunteer-details">
        <div>
          <span className="fc-detail-icon">□</span>
          <div>
            <small>Quantity</small>
            <br/>
            <strong>{item.Quantity} {item.Unit}</strong>
          </div>
        </div>

        <div>
          <span className="fc-detail-icon">⌖</span>
          <div>
            <small>Pickup location</small>
            <br/>
            <strong>
              {[item.Restaurant_Name, item.Pickup_Address, item.Pickup_City]
                .filter(Boolean).join(', ') || 'Location not provided'}
            </strong>
          </div>
        </div>

        <div>
          <span className="fc-detail-icon">⌖</span>
          <div>
            <small>Deliver to</small>
            <strong>
              {[item.NGO_Name, item.NGO_Address, item.NGO_City]
                .filter(Boolean).join(', ') || 'Location not provided'}
            </strong>
          </div>
        </div>

        <div>
          <span className="fc-detail-icon">◷</span>
          <div>
            <small>Scheduled time</small>
            <strong>
              {item.Pickup_Time
                ? new Date(item.Pickup_Time).toLocaleString()
                : 'Not scheduled'}
            </strong>
          </div>
        </div>
      </div>

      <div className="fc-volunteer-card-footer">
        <div className="fc-progress-track" aria-label={`Status: ${item.Status}`}>
          {statusSteps.map((step, index) => (
            <span
              key={step}
              className={
                index <= statusSteps.indexOf(item.Status)
                  ? 'fc-progress-step done'
                  : 'fc-progress-step'
              }
              title={step}
            />
          ))}
        </div>

        {item.Status !== 'Completed' ? (
          <button
  onClick={() => {
    if (item.Status === 'Out for Delivery') {
      setSelectedAssignmentId(item.Assignment_ID)
      setQuantityDistributed(item.Quantity)
      setPeopleServed('')
      setDistributionLocation('')
      setShowDistributionForm(true)
    } else {
      updateStatus(item.Assignment_ID)
    }
  }}
>
  {getActionLabel(item.Status)}
</button>
        ) : (
          <span className="fc-volunteer-finished">✓ Delivery Complete</span>
        )}
      </div>
    </div>
  </article>
))}

                
              </div>
            )}
          </section>
        )}

        {activeTab === 'completed' && (
          <section className="fc-dash-panel">
            <div className="fc-panel-heading">
              <div>
                <h2>Completed Deliveries</h2>
                <p>Your successfully completed assignments.</p>
              </div>
            </div>

            {completed.length === 0 ? (
              <div className="fc-ngo-empty">
                <h3>No completed deliveries yet</h3>
                <p>Finish an assignment to see it listed here.</p>
                <button
                  className="fc-volunteer-primary"
                  onClick={() => setActiveTab('assignments')}
                >
                  Go to assignments →
                </button>
              </div>
            ) : (
              <div className="fc-volunteer-list">
                
{completed.map((item) => (
  <article className="fc-volunteer-card" key={item.Assignment_ID}>
    <div className="fc-volunteer-card-body">
      <div className="fc-volunteer-card-heading">
        <div>
          <h3>{item.Food_Name}</h3>
          <p>Quantity: {item.Quantity} {item.Unit}</p>
        </div>
        <span className="fc-status-pill fc-status-completed">
          Completed ✓
        </span>
      </div>

      <p className="fc-completed-route">
        Pickup: {item.Restaurant_Name} → Delivered to: {item.NGO_Name}
      </p>

      <p>
        Delivery Time: {item.Delivery_Time || 'Not recorded'}
      </p>
    </div>
  </article>
))}

              </div>
            )}
          </section>
        )}

        {activeTab === 'impact' && (
          <section className="fc-dash-panel fc-volunteer-impact">
            <h2>Your Contribution Matters</h2>
            <p>
              Thank you for helping connect surplus food with people who need it.
              Your current figures are based on this demo dashboard.
            </p>
            <div className="fc-impact-number-grid">
              <div>
                <strong>{completed.length}</strong>
                <span>Deliveries completed</span>
              </div>
              <div>
                <strong>{deliveredQuantity}</strong>
                <span>Displayed quantity total</span>
              </div>
              <div>
                <strong>{activeAssignments.length}</strong>
                <span>Assignments remaining</span>
              </div>
            </div>
            <button
              className="fc-volunteer-primary"
              onClick={() => setActiveTab('assignments')}
            >
              Continue volunteering →
            </button>
          </section>
        )}

        {activeTab === 'profile' && (
          <section className="fc-dash-panel fc-volunteer-profile">
            <div className="fc-profile-avatar-large">V</div>
            <h2>Volunteer Profile</h2>
            <p>Community Volunteer</p>
            <div className="fc-profile-info-row">
              <span>Role</span>
              <strong>Volunteer</strong>
            </div>
            <div className="fc-profile-info-row">
              <span>Dashboard status</span>
              <strong>Demo account</strong>
            </div>
            <div className="fc-profile-info-row">
              <span>Completed deliveries</span>
              <strong>{completed.length}</strong>
            </div>
            <p className="fc-profile-demo-note">
              This prototype does not save profile details to a database.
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

export default VolunteerDashboard

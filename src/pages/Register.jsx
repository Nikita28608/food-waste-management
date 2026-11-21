
import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Eye, EyeOff } from 'lucide-react'

function Register() {
  const navigate = useNavigate()

  const [role, setRole] = useState('restaurant')
  const [name, setName] = useState('')
  const [organizationName, setOrganizationName] = useState('')
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [city, setCity] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (event) => {
    console.log('REGISTER BUTTON CLICKED!');
    event.preventDefault()
    setError('')
const phonePattern = /^[6-9]\d{9}$/

if (!phonePattern.test(phone.trim())) {
  setError('Please enter a valid 10-digit Indian mobile number.')
  return
}

  if (
  !name.trim() ||
  ((role === 'restaurant' || role === 'ngo') && !organizationName.trim()) ||
  !email.trim() ||
  !city.trim() ||
  !password ||
  !confirmPassword
) {
  setError('Please fill in all required fields.')
  return
}
    if (password.length < 6) {
      setError('Your password must contain at least 6 characters.')
      return
    }

    if (password !== confirmPassword) {
      setError('The passwords do not match. Please try again.')
      return
    }

    try {
      setLoading(true)

      const response = await fetch('https://food-management-t576.vercel.app/api/register', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          name: name.trim(),
          organizationName: organizationName.trim(),
          email: email.trim(),
          phone: phone.trim() || null,
          city: city.trim() || null,
          password: password,
          role: role,
        }),
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || data.error || 'Registration failed.')
      }

      alert(data.message || 'Account created successfully! Please log in.')

      navigate('/login')
    } catch (error) {
      setError(error.message || 'Unable to connect to the server.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="fc-auth-page fc-register-page">
      <section className="fc-auth-visual">
        <div className="fc-auth-visual-content">
          <span className="fc-auth-eyebrow">
            JOIN THE MOVEMENT
          </span>
          <br />

          <h1>Small acts of sharing create a bigger impact.</h1>

          <p>
            Become part of a community that connects surplus food
            with people who need it. Together, we can reduce waste
            and make a difference.
          </p>
        </div>

        <div className="fc-auth-visual-footer">
          Every meal shared matters.
        </div>
      </section>

      <section className="fc-auth-form-section">
        <div className="fc-auth-form-wrap fc-register-form-wrap">
          <Link to="/" className="fc-auth-mobile-brand">
            <span className="fc-auth-brand-icon">FC</span>
            FoodConnect
          </Link>

          <span className="fc-auth-eyebrow">GET STARTED</span>

          <h2>Create your account</h2>

          <p className="fc-auth-subtitle">
            Join FoodConnect as a food donor, NGO, or volunteer.
          </p>

          <form
            className="fc-auth-form fc-register-form"
            onSubmit={handleSubmit}
          >
            <label htmlFor="register-role">
              I want to join as *
            </label>

            <select
              id="register-role"
              value={role}
              onChange={(event) => setRole(event.target.value)}
              required
            >
              <option value="restaurant">
                Restaurant / Food Donor
              </option>
              <option value="ngo">NGO / Charity</option>
              <option value="volunteer">Volunteer</option>
            </select>

            
{(role === 'restaurant' || role === 'ngo') && (
  <>
    <label htmlFor="register-organization">
      {role === 'restaurant' ? 'Restaurant Name *' : 'Organization Name *'}
    </label>

    <input
      id="register-organization"
      type="text"
      placeholder={role === 'restaurant' ? 'Enter restaurant name' : 'Enter organization name'}
      value={organizationName}
      onChange={(event) => setOrganizationName(event.target.value)}
      required
    />
  </>
)}

<label htmlFor="register-name">
  {role === 'restaurant'
    ? 'Owner Name *'
    : role === 'ngo'
      ? 'Contact Person *'
      : 'Volunteer Name *'}
</label>

<input
  id="register-name"
  type="text"
  placeholder="Enter your name"
  autoComplete="name"
  value={name}
  onChange={(event) => setName(event.target.value)}
  required
/>


            <label htmlFor="register-email">Email address *</label>

            <input
              id="register-email"
              type="email"
              placeholder="you@example.com"
              autoComplete="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              required
            />

            <label htmlFor="register-phone">
  Phone Number *
</label>

<input
  id="register-phone"
  type="tel"
  placeholder="Enter your phone number"
  autoComplete="tel"
  value={phone}
  onChange={(event) => setPhone(event.target.value)}
  required
/>
            
    

<label htmlFor="register-city">
  City <span className="fc-register-optional">(required)</span>
</label>

<input
  id="register-city"
  type="text"
  placeholder="Enter your city"
  autoComplete="address-level2"
  value={city}
  onChange={(event) => setCity(event.target.value)}
  required
/>
            
<label htmlFor="register-password">Create password *</label>

            

<div style={{ position: 'relative' }}>
  <input
    id="register-password"
    type={showPassword ? 'text' : 'password'}
    placeholder="At least 6 characters"
    autoComplete="new-password"
    minLength={6}
    value={password}
    onChange={(event) => setPassword(event.target.value)}
    required
    style={{ paddingRight: '45px' }}
  />

  <button
    type="button"
    onClick={() => setShowPassword(!showPassword)}
    style={{
      position: 'absolute',
      right: '12px',
      top: '50%',
      transform: 'translateY(-50%)',
      border: 'none',
      background: 'transparent',
      cursor: 'pointer'
    }}
  >
    {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
  </button>
</div>

            <label htmlFor="register-confirm-password">
              Confirm password *
            </label>

           

<div style={{ position: 'relative' }}>
  <input
    id="register-confirm-password"
    type={showConfirmPassword ? 'text' : 'password'}
    placeholder="Enter your password again"
    autoComplete="new-password"
    value={confirmPassword}
    onChange={(event) => setConfirmPassword(event.target.value)}
    required
    style={{ paddingRight: '45px' }}
  />

  <button
    type="button"
    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
    style={{
      position: 'absolute',
      right: '12px',
      top: '50%',
      transform: 'translateY(-50%)',
      border: 'none',
      background: 'transparent',
      cursor: 'pointer'
    }}
  >
    {showConfirmPassword ? <EyeOff size={20} /> : <Eye size={20} />}
  </button>
</div>

            {error && (
              <p className="fc-auth-error" role="alert">
                {error}
              </p>
            )}

            <button
              className="fc-auth-submit"
              type="submit"
              disabled={loading}
            >
              {loading ? 'Creating Account...' : 'Create Account →'}
            </button>
          </form>

          <p className="fc-auth-switch">
            Already have an account? <Link to="/login">Log in</Link>
          </p>

          <p className="fc-auth-demo-note">
            Your account details will be saved securely in the
            FoodConnect database. Your password is hashed before storage.
          </p>
        </div>
      </section>
    </main>
  )
}

export default Register

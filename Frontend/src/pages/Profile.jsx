import React, { useCallback, useContext, useEffect, useState } from 'react'
import axios from 'axios'
import { Link } from 'react-router-dom'
import { toast } from '../utils/notifications'
import { ShopContext } from '../context/shop-context'

const Profile = () => {
  const { backendUrl, token, navigate, setToken, setCartItems } = useContext(ShopContext)
  const [profile, setProfile] = useState({ name: '', email: '', createdAt: '' })
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [loadError, setLoadError] = useState('')

  const loadProfile = useCallback(async () => {
    if (!token) {
      navigate('/login', { replace: true, state: { from: '/profile' } })
      return
    }

    try {
      const response = await axios.get(`${backendUrl}/api/user/profile`, { headers: { token } })
      if (!response.data.success || !response.data.profile) {
        throw new Error(response.data.message || 'The profile service returned an invalid response')
      }
      setProfile({
        name: response.data.profile.name,
        email: response.data.profile.email,
        createdAt: response.data.profile.createdAt || '',
      })
      setLoadError('')
    } catch (error) {
      const message = error.response?.data?.message || error.message || 'Unable to load your account'
      setLoadError(message)
      toast.error(message)
    } finally {
      setLoading(false)
    }
  }, [backendUrl, navigate, token])

  useEffect(() => {
    loadProfile()
  }, [loadProfile])

  const onSubmit = async (event) => {
    event.preventDefault()
    if (saving) return

    setSaving(true)
    try {
      const response = await axios.post(
        `${backendUrl}/api/user/profile`,
        { name: profile.name, email: profile.email },
        { headers: { token } }
      )
      if (!response.data.success || !response.data.profile) {
        throw new Error(response.data.message || 'Unable to update your profile')
      }
      setProfile((current) => ({ ...current, ...response.data.profile }))
      toast.success(response.data.message || 'Profile updated')
    } catch (error) {
      toast.error(error.response?.data?.message || error.message)
    } finally {
      setSaving(false)
    }
  }

  const logout = () => {
    localStorage.removeItem('token')
    setToken('')
    setCartItems({})
    navigate('/login', { replace: true })
  }

  if (loading) {
    return <main className='collection-state' role='status'>Loading your account…</main>
  }

  if (loadError) {
    return (
      <main className='collection-state' role='alert'>
        <h2>We couldn’t load your account.</h2>
        <p>{loadError}</p>
        <button type='button' className='text-action' onClick={() => {
          setLoading(true)
          loadProfile()
        }}>Try again</button>
      </main>
    )
  }

  return (
    <main className='account-page'>
      <header className='account-heading'>
        <div>
          <p className='eyebrow'>Your account</p>
          <h1>Welcome back{profile.name ? `, ${profile.name.split(' ')[0]}` : ''}.</h1>
          <p>Manage your details and keep track of the pieces you love.</p>
        </div>
      </header>

      <div className='account-layout'>
        <nav className='account-sidebar' aria-label='Account navigation'>
          <a className='is-current' href='#account-overview'>Overview</a>
          <a href='#personal-information'>Personal information</a>
          <Link to='/orders'>My orders</Link>
          <Link to='/wishlist'>Wishlist</Link>
          <button type='button' onClick={logout}>Sign out</button>
        </nav>

        <div className='account-content'>
          <section className='account-overview' id='account-overview' aria-labelledby='account-overview-title'>
            <div>
              <p className='eyebrow'>Account overview</p>
              <h2 id='account-overview-title'>{profile.name}</h2>
              <p>{profile.email}</p>
            </div>
            {profile.createdAt && (
              <p className='account-member-since'>
                Member since {new Date(profile.createdAt).toLocaleDateString(undefined, { month: 'long', year: 'numeric' })}
              </p>
            )}
          </section>

          <section className='account-shortcuts' aria-label='Account shortcuts'>
            <Link to='/orders'>
              <span className='eyebrow'>Your purchases</span>
              <strong>My orders</strong>
              <span>View order details and delivery status <span aria-hidden='true'>↗</span></span>
            </Link>
            <Link to='/wishlist'>
              <span className='eyebrow'>Your saved pieces</span>
              <strong>Wishlist</strong>
              <span>Return to the pieces you love <span aria-hidden='true'>↗</span></span>
            </Link>
          </section>

          <section className='account-edit' id='personal-information' aria-labelledby='personal-information-title'>
            <div className='account-section-heading'>
              <div>
                <p className='eyebrow'>Your details</p>
                <h2 id='personal-information-title'>Personal information</h2>
              </div>
            </div>
            <form onSubmit={onSubmit}>
              <label>
                Name
                <input
                  type='text'
                  autoComplete='name'
                  minLength={2}
                  maxLength={100}
                  required
                  value={profile.name}
                  onChange={(event) => setProfile((current) => ({ ...current, name: event.target.value }))}
                />
              </label>
              <label>
                Email address
                <input
                  type='email'
                  autoComplete='email'
                  maxLength={254}
                  required
                  value={profile.email}
                  onChange={(event) => setProfile((current) => ({ ...current, email: event.target.value }))}
                />
              </label>
              <button type='submit' disabled={saving} className='button-primary'>
                {saving ? 'Saving…' : 'Save changes'}
              </button>
            </form>
          </section>
          <p className='account-address-note'>Saved delivery addresses are not available for this account yet. Add your address during checkout.</p>
        </div>
      </div>
    </main>
  )
}

export default Profile

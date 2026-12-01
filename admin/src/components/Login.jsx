import axios from 'axios'
import React, { useState } from 'react'
import { toast } from '../utils/notifications'
import { backendUrl } from '../config'
import { assets } from '../assets/assets.js'

const Login = ({setToken, darkMode, setDarkMode}) => {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [showPassword, setShowPassword] = useState(false)

  const onSubmitHandler = async (e) => {
    e.preventDefault();
    if (submitting) return
    setSubmitting(true)
    try {
      const response = await axios.post(backendUrl + '/api/user/admin', {email, password})
      if (response.data.success && typeof response.data.token === 'string' && response.data.token) {
        setToken(response.data.token)
        toast.success('Welcome to AVERON admin')
      } else {
        toast.error(response.data.message || 'Unable to sign in')
      }
    } catch (error) {
      toast.error(error.response?.data?.message || error.message)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className='admin-login-screen'>
      <button
        type='button'
        className='admin-theme-button admin-login-theme-button'
        onClick={() => setDarkMode((enabled) => !enabled)}
        aria-label={`Switch to ${darkMode ? 'light' : 'dark'} mode`}
        aria-pressed={darkMode}
      >
        {darkMode ? 'Light mode' : 'Dark mode'}
      </button>
      <div className='admin-login-layout'>
        <aside className='admin-login-story'>
          <p className='admin-eyebrow'>AVERON · STORE OPERATIONS</p>
          <h1>Thoughtful commerce.<br /><em>Beautifully managed.</em></h1>
          <p>A considered space to care for your collection, your customers and every order in between.</p>
          <span>AVERON / 01</span>
        </aside>
        <section className='admin-login-card'>
          <img className='admin-login-logo' src={assets.logo} alt='AVERON Admin Panel' />
          <p className='admin-eyebrow'>WELCOME BACK</p>
          <h2>Sign in securely</h2>
          <p className='admin-login-intro'>Use your administrator credentials to access the store workspace.</p>
          <form onSubmit={onSubmitHandler} className='admin-login-form'>
            <label>
              <span>Email address</span>
              <input onChange={(e)=>setEmail(e.target.value)} value={email} type='email' autoComplete='username' maxLength={254} placeholder='your@email.com' required />
            </label>
            <label>
              <span>Password</span>
              <div className='admin-password-control'>
                <input onChange={(e)=>setPassword(e.target.value)} value={password} type={showPassword ? 'text' : 'password'} autoComplete='current-password' placeholder='Enter your password' required />
                <button type='button' onClick={() => setShowPassword((visible) => !visible)} aria-pressed={showPassword}>
                  {showPassword ? 'Hide' : 'Show'}
                </button>
              </div>
            </label>
            <button disabled={submitting} type='submit'>
              {submitting ? 'Signing in…' : 'Enter workspace'}
              <span aria-hidden='true'>→</span>
            </button>
          </form>
          <p className='admin-login-footnote'>Protected administrator access</p>
        </section>
      </div>
    </div>
  )
}

export default Login
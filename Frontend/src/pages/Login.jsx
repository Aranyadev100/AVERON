import React, { useContext, useState } from 'react'
import { useLocation } from 'react-router-dom'
import axios from 'axios'
import { toast } from '../utils/notifications'
import { ShopContext } from '../context/shop-context'
import { GoogleLogin, GoogleOAuthProvider } from '@react-oauth/google'

const Login = () => {
  const location = useLocation()
  const googleClientId = import.meta.env.VITE_GOOGLE_CLIENT_ID
  const [currentState, setCurrentState] = useState('Login');
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const { backendUrl, setToken, navigate } = useContext(ShopContext)

  const destination = typeof location.state?.from === 'string'
    ? location.state.from
    : location.state?.from?.pathname
  const returnTo = destination?.startsWith('/') && !destination.startsWith('//')
    ? destination
    : '/collection'
  const returnState = returnTo === '/place-order' && location.state?.formData
    ? { formData: location.state.formData }
    : undefined

  const onSubmitHandler = async (event) => {
    event.preventDefault()
    if (submitting) return
    setSubmitting(true)
    try {
      const endpoint = currentState === 'Login' ? '/api/user/login' : '/api/user/register'
      const response = await axios.post(backendUrl + endpoint, { name, email, password })
      if (!response.data.success) {
        toast.error(response.data.message || 'Unable to sign in')
        return
      }
      const userToken = response.data.token
      if (typeof userToken !== 'string' || !userToken) {
        toast.error('The authentication service did not return a valid session')
        return
      }
      localStorage.setItem('token', userToken)
      setToken(userToken)
      toast.success(currentState === 'Login' ? 'Welcome back' : 'Your AVERON account is ready')
      navigate(returnTo, { replace: true, state: returnState })
    } catch (error) {
      toast.error(error.response?.data?.message || error.message)
    } finally {
      setSubmitting(false)
    }
  }

  // গুগল লগইন সফল হলে এই ফাংশন কাজ করবে
  const handleGoogleSuccess = async (credentialResponse) => {
    if (submitting) return
    const googleToken = credentialResponse?.credential
    if (typeof googleToken !== 'string' || !googleToken) {
      toast.error('Google did not return a valid sign-in credential')
      return
    }
    setSubmitting(true)
    try {
      const response = await axios.post(backendUrl + '/api/user/google-login', { token: googleToken })

      if (!response.data.success) {
        toast.error(response.data.message || 'Google authentication failed')
        return
      }

      const userToken = response.data.token
      if (typeof userToken !== 'string' || !userToken) {
        toast.error('The authentication service did not return a valid session')
        return
      }
      localStorage.setItem('token', userToken)
      setToken(userToken)
      toast.success('Welcome to AVERON')
      navigate(returnTo, { replace: true, state: returnState })
    } catch (error) {
      toast.error(error.response?.data?.message || error.message)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <main className='auth-page'>
      <section className='auth-editorial' aria-label='The AVERON experience'>
        <p className='eyebrow'>A wardrobe, made personal</p>
        <h1>Considered style.<br /><em>Closer to you.</em></h1>
        <p>Sign in to revisit your saved pieces, follow an order and make the next find yours.</p>
        <span>AVERON · EVERYDAY, ELEVATED</span>
      </section>
      
      <form onSubmit={onSubmitHandler} className='auth-form'>
        <p className='eyebrow'>YOUR AVERON ACCOUNT</p>
        <h2>{currentState === 'Login' ? 'Welcome back' : 'Create your account'}</h2>
        
        {currentState !== 'Login' && (
          <label htmlFor='customer-name'>Full name
            <input id='customer-name' type='text' autoComplete='name' minLength={2} maxLength={100} value={name} onChange={(event) => setName(event.target.value)} required />
          </label>
        )}
        <label htmlFor='customer-email'>Email address
          <input id='customer-email' type='email' autoComplete='email' maxLength={254} value={email} onChange={(event) => setEmail(event.target.value)} required />
        </label>
        <div className='auth-password-field'>
          <label htmlFor='customer-password'>Password</label>
          <div className='auth-password-control'>
            <input
              id='customer-password'
              type={showPassword ? 'text' : 'password'}
              autoComplete={currentState === 'Login' ? 'current-password' : 'new-password'}
              minLength={currentState === 'Login' ? undefined : 8}
              maxLength={128}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              required
            />
            <button type='button' onClick={() => setShowPassword((visible) => !visible)} aria-pressed={showPassword}>
              {showPassword ? 'Hide' : 'Show'}
            </button>
          </div>
        </div>
        
        <button type='submit' disabled={submitting} className='auth-submit'>
          {submitting ? 'Please wait…' : currentState === 'Login' ? 'Sign in' : 'Create account'}
        </button>

        {googleClientId ? (
          <div className='auth-google-login'>
            <GoogleOAuthProvider clientId={googleClientId}>
              <GoogleLogin onSuccess={handleGoogleSuccess} onError={() => toast.error('Google sign-in failed')} />
            </GoogleOAuthProvider>
          </div>
        ) : (
          <p className='auth-google-unavailable'>Google sign-in is not configured for this storefront.</p>
        )}

        <p className='auth-switch'>
          {currentState === 'Login' ? 'New to AVERON?' : 'Already have an account?'}
          <button type='button' onClick={() => setCurrentState(currentState === 'Login' ? 'Sign Up' : 'Login')}>
            {currentState === 'Login' ? 'Create account' : 'Sign in'}
          </button>
        </p>
      </form>
    </main>
  )
}

export default Login
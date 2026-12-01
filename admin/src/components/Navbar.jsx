import React from 'react'
import { Link } from 'react-router-dom'
import { assets } from '../assets/assets.js'

const Navbar = ({setToken, darkMode, setDarkMode}) => {
  return (
    <header className='admin-topbar'>
      <Link to='/dashboard' className='admin-brand' aria-label='AVERON admin dashboard'>
        <img src={assets.logo} alt='AVERON Admin Panel' />
      </Link>
      <div className='admin-topbar-actions'>
        <span className='admin-secure-label'>SECURE WORKSPACE</span>
        <button
          type='button'
          className='admin-theme-button'
          onClick={() => setDarkMode((enabled) => !enabled)}
          aria-label={`Switch to ${darkMode ? 'light' : 'dark'} mode`}
          aria-pressed={darkMode}
        >
          {darkMode ? 'Light mode' : 'Dark mode'}
        </button>
        <button type='button' onClick={() => setToken('')} className='admin-logout-button'>Log out</button>
      </div>
    </header>
  )
}

export default Navbar
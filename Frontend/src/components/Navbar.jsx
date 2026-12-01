import React, { useContext, useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { assets } from '../assets/assets'
import { NavLink, Link, useNavigate } from 'react-router-dom'
import { ShopContext } from '../context/shop-context'

const Navbar = ({ darkMode, setDarkMode }) => { // ১. প্রপস রিসিভ করা হলো
  const [visible, setVisible] = useState(false);
  const { setShowSearch, getCartCount, wishlistItems, token, setToken, setCartItems } = useContext(ShopContext);
  const navigate = useNavigate()

  const openSearch = () => {
    setShowSearch(true)
    setVisible(false)
    navigate('/collection')
  }

  const logout = () => {
    localStorage.removeItem('token')
    setToken('')
    setCartItems({})
    setVisible(false)
    navigate('/login', { replace: true })
  }

  useEffect(() => {
    if (!visible) return undefined

    const closeOnEscape = (event) => {
      if (event.key === 'Escape') setVisible(false)
    }
    window.addEventListener('keydown', closeOnEscape)
    return () => window.removeEventListener('keydown', closeOnEscape)
  }, [visible])

  const closeMenu = () => setVisible(false)
  const mobileMenu = (
    <>
      {visible && <button type='button' className='mobile-menu-backdrop' onClick={closeMenu} aria-label='Close navigation menu' />}
      <div id='mobile-navigation' className={`mobile-menu fixed inset-y-0 right-0 z-50 overflow-hidden bg-white dark:bg-zinc-900 ${visible ? 'is-open' : ''}`} aria-hidden={!visible} inert={!visible}>
        <div className='mobile-menu-content flex flex-col text-gray-600 dark:text-gray-300'>
          <button type='button' onClick={closeMenu} className='flex items-center gap-4 p-3 cursor-pointer'>
            <img className='h-4 rotate-180' src={assets.dropdown_icon} alt="Back" />
            <p>Close menu</p>
          </button>

          {/* মোবাইল মেনুর ভেতর ডার্ক মোড টগল বাটন */}
          <button
            type='button'
            onClick={() => setDarkMode((enabled) => !enabled)}
            className='mobile-menu-link flex items-center justify-between'
            aria-label={`Switch to ${darkMode ? 'light' : 'dark'} mode`}
            aria-pressed={darkMode}
          >
            <span>THEME</span>
            <span className='text-xs px-2 py-1 rounded bg-gray-200 dark:bg-gray-800'>
              {darkMode ? '☀️ Light' : '🌙 Dark'}
            </span>
          </button>

          <button type='button' onClick={openSearch} className='mobile-menu-link'>SEARCH</button>
          <NavLink onClick={closeMenu} className='mobile-menu-link' to='/'>HOME</NavLink>
          <NavLink onClick={closeMenu} className='mobile-menu-link' to='/collection'>COLLECTION</NavLink>
          <NavLink onClick={closeMenu} className='mobile-menu-link' to='/about'>ABOUT</NavLink>
          <NavLink onClick={closeMenu} className='mobile-menu-link' to='/contact'>CONTACT</NavLink>
          <NavLink onClick={closeMenu} className='mobile-menu-link' to={token ? '/profile' : '/login'}>MY ACCOUNT</NavLink>
          <NavLink onClick={closeMenu} className='mobile-menu-link' to='/orders'>MY ORDERS</NavLink>
          <NavLink onClick={closeMenu} className='mobile-menu-link' to='/wishlist'>WISHLIST</NavLink>
          <NavLink onClick={closeMenu} className='mobile-menu-link' to='/cart'>SHOPPING CART <span>({getCartCount()})</span></NavLink>
        </div>
      </div>
    </>
  )

  return (
    <>
      <div className='site-announcement' aria-label='The AVERON edit'>
        <span className='site-announcement-label'>THE AVERON EDIT</span>
        <span className='site-announcement-message'>New-season pieces, thoughtfully chosen.</span>
        <Link to='/collection' className='site-announcement-link'>Explore now <span aria-hidden='true'>→</span></Link>
      </div>
      <header className='site-header flex items-center justify-between font-medium py-4'>
        {/* Logo */}
        <Link to='/' className='site-logo' aria-label='AVERON home'>
          <img src={assets.logo} alt='' />
        </Link>

        {/* Desktop Menu */}
        <ul className='site-nav hidden sm:flex text-gray-700 dark:text-gray-200 gap-6'>
          <NavLink to='/' className='flex flex-col items-center gap-1 hover:text-black dark:hover:text-white transition-colors'>
            <p>HOME</p>
            <hr className='w-2/4 border-none h-[1.5px] bg-gray-700 dark:bg-white hidden' />
          </NavLink>
          <NavLink to='/collection' className='flex flex-col items-center gap-1 hover:text-black dark:hover:text-white transition-colors'>
            <p>COLLECTION</p>
            <hr className='w-2/4 border-none h-[1.5px] bg-gray-700 dark:bg-white hidden' />
          </NavLink>
          <NavLink to='/about' className='flex flex-col items-center gap-1 hover:text-black dark:hover:text-white transition-colors'>
            <p>ABOUT</p>
            <hr className='w-2/4 border-none h-[1.5px] bg-gray-700 dark:bg-white hidden' />
          </NavLink>
          <NavLink to='/contact' className='flex flex-col items-center gap-1 hover:text-black dark:hover:text-white transition-colors'>
            <p>CONTACT</p>
            <hr className='w-2/4 border-none h-[1.5px] bg-gray-700 dark:bg-white hidden' />
          </NavLink>
        </ul>

        {/* Right Side Icons */}
        <div className='site-actions flex items-center gap-4'>

          {/* ২. ডেস্কটপ ভিউয়ের জন্য নেভবারে ডার্ক মোড টগল বাটন */}
          <button
            type='button'
            onClick={() => setDarkMode((enabled) => !enabled)}
            className='p-2 rounded-full hover:bg-gray-100 dark:hover:bg-zinc-800 transition-all text-sm'
            aria-label={`Switch to ${darkMode ? 'light' : 'dark'} mode`}
            aria-pressed={darkMode}
          >
            {darkMode ? (
              <svg viewBox='0 0 24 24' className='w-5 h-5' fill='none' aria-hidden='true'>
                <circle cx='12' cy='12' r='3.5' stroke='currentColor' strokeWidth='1.5'/>
                <path d='M12 2v2.2M12 19.8V22M22 12h-2.2M4.2 12H2M19.1 4.9l-1.5 1.5M6.4 17.6l-1.5 1.5M19.1 19.1l-1.5-1.5M6.4 6.4 4.9 4.9' stroke='currentColor' strokeWidth='1.5' strokeLinecap='round'/>
              </svg>
            ) : (
              <svg viewBox='0 0 24 24' className='w-5 h-5' fill='none' aria-hidden='true'>
                <path d='M20 15.2A8.5 8.5 0 0 1 8.8 4a8.5 8.5 0 1 0 11.2 11.2Z' stroke='currentColor' strokeWidth='1.5' strokeLinejoin='round'/>
              </svg>
            )}
          </button>

          <button type='button' onClick={openSearch} aria-label='Search products'>
            <img src={assets.search_icon} className='w-5 cursor-pointer dark:invert' alt="" />
          </button>

          <div className='group relative'>
            <Link to={token ? '/profile' : '/login'}>
              <img src={assets.profile_icon} className='w-5 cursor-pointer dark:invert' alt="Profile" />
            </Link>
            {/* Dropdown Menu */}
            <div className='group-hover:block hidden absolute dropdown-menu right-0 pt-4 z-50'>
              <div className='flex flex-col gap-2 w-36 py-3 px-5 bg-slate-100 dark:bg-zinc-800 text-gray-500 dark:text-gray-200 rounded shadow-lg'>
                {token && <Link to='/profile' className='hover:text-black dark:hover:text-white'>My Profile</Link>}
                <Link to='/orders' className='hover:text-black dark:hover:text-white'>My Orders</Link>
                {token
                  ? <button type='button' onClick={logout} className='text-left hover:text-black dark:hover:text-white'>Logout</button>
                  : <Link to='/login' className='hover:text-black dark:hover:text-white'>Sign in</Link>}
              </div>
            </div>
          </div>

          <Link to='/wishlist' className='wishlist-nav-link relative' aria-label={`Wishlist, ${wishlistItems.length} saved pieces`}>
            <svg viewBox='0 0 24 24' aria-hidden='true' fill='none' className='w-5 h-5 dark:stroke-white'>
              <path d='M20.8 8.7c0 5.2-8.8 11-8.8 11s-8.8-5.8-8.8-11A4.7 4.7 0 0 1 12 6.3a4.7 4.7 0 0 1 8.8 2.4Z' stroke='currentColor' strokeWidth='1.5' strokeLinejoin='round' />
            </svg>
            {wishlistItems.length > 0 && <span className='absolute -top-1 -right-2 text-[10px] bg-black dark:bg-white dark:text-black text-white px-1 rounded-full'>{wishlistItems.length}</span>}
          </Link>

          <Link to='/cart' className='relative'>
            <img src={assets.cart_icon} className='w-5 min-w-5 dark:invert' alt="Cart" />
            <p className='absolute right-[-5px] bottom-[-5px] w-4 text-center leading-4 bg-black dark:bg-white dark:text-black text-white aspect-square rounded-full text-[8px]'>{getCartCount()}</p>
          </Link>

          {/* Mobile Menu Icon */}
          <button className='mobile-menu-trigger sm:hidden' type='button' onClick={() => setVisible(true)} aria-label='Open navigation menu' aria-expanded={visible} aria-controls='mobile-navigation'>
            <img src={assets.menu_icon} className='w-5 cursor-pointer dark:invert' alt='' />
          </button>
        </div>

      </header>
      {createPortal(mobileMenu, document.body)}
    </>
  )
}

export default Navbar
import React, { useState, useEffect } from 'react'
import { Routes, Route } from 'react-router-dom'
import Home from './pages/Home'
import Collection from './pages/Collection'
import About from './pages/About'
import Contact from './pages/Contact'
import Product from './pages/Product'
import Cart from './pages/Cart'
import Login from './pages/Login'
import PlaceOrder from './pages/PlaceOrder'
import Orders from './pages/Orders'
import Verify from './pages/Verify'
import Wishlist from './pages/Wishlist'
import Profile from './pages/Profile'
import Navbar from './components/Navbar'
import Footer from './components/Footer'
import SearchBar from './components/SearchBar'
import { ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import Ai from './components/Ai'

const App = () => {
  const [darkMode, setDarkMode] = useState(() => {
    const savedTheme = localStorage.getItem('theme') === 'dark'
    document.documentElement.classList.toggle('dark', savedTheme)
    return savedTheme
  });

  useEffect(() => {
    if (darkMode) {
      document.documentElement.classList.add('dark');
      localStorage.setItem('theme', 'dark');
    } else {
      document.documentElement.classList.remove('dark');
      localStorage.setItem('theme', 'light');
    }
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', darkMode ? '#171815' : '#fffdfa')
  }, [darkMode]);

  return (
    <div className='px-4 sm:px-[5vw] md:px-[7vw] lg:px-[9vw] transition-colors duration-300'>
      <ToastContainer
        position='top-right'
        autoClose={4500}
        limit={3}
        newestOnTop
        closeOnClick={true}
        pauseOnHover
        pauseOnFocusLoss
        draggable={false}
        theme={darkMode ? 'dark' : 'light'}
        toastClassName='averon-toast'
      />
      
      {/* ওপরে কোনো আলাদা বাটন থাকবে না, নেভবারে পাস করা হবে */}
      <Navbar darkMode={darkMode} setDarkMode={setDarkMode} />
      <SearchBar/>
      <Routes>
        <Route path='/' element={<Home />} />
        <Route path='/collection' element={<Collection />} />
        <Route path='/about' element={<About />} />
        <Route path='/contact' element={<Contact />} />
        <Route path='/product/:productId' element={<Product />} />
        <Route path='/cart' element={<Cart />} />
        <Route path='/wishlist' element={<Wishlist />} />
        <Route path='/profile' element={<Profile />} />
        <Route path='/login' element={<Login />} />
        <Route path='/place-order' element={<PlaceOrder />} />
        <Route path='/orders' element={<Orders />} />
        <Route path='/verify' element={<Verify />} />
      </Routes>
      <Footer />
      <Ai />
    </div>
  )
}

export default App
import React, { lazy, Suspense, useState, useEffect } from 'react'
import { Routes, Route } from 'react-router-dom'
import Home from './pages/Home'
import Navbar from './components/Navbar'
import Footer from './components/Footer'
import SearchBar from './components/SearchBar'
import { ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import Ai from './components/Ai'

const Collection = lazy(() => import('./pages/Collection'))
const About = lazy(() => import('./pages/About'))
const Contact = lazy(() => import('./pages/Contact'))
const Product = lazy(() => import('./pages/Product'))
const Cart = lazy(() => import('./pages/Cart'))
const Login = lazy(() => import('./pages/Login'))
const PlaceOrder = lazy(() => import('./pages/PlaceOrder'))
const Orders = lazy(() => import('./pages/Orders'))
const Verify = lazy(() => import('./pages/Verify'))
const Wishlist = lazy(() => import('./pages/Wishlist'))
const Profile = lazy(() => import('./pages/Profile'))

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
      <Suspense fallback={<main className='collection-state' role='status'><p>Loading this page…</p></main>}>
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
      </Suspense>
      <Footer />
      <Ai />
    </div>
  )
}

export default App
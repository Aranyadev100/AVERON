import React, { useState, useEffect } from 'react'
import Navbar from './components/Navbar'
import Sidebar from './components/Sidebar'
import { Routes, Route, Navigate } from 'react-router-dom'
import Add from './pages/Add'
import List from './pages/List'
import Orders from './pages/Orders'
import Dashboard from './pages/Dashboard'
import Customers from './pages/Customers'
import Login from './components/Login'
import { ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';

const App = () => {
  const [token, setToken] = useState(() => localStorage.getItem('token') || '');
  const [darkMode, setDarkMode] = useState(() => localStorage.getItem('admin-theme') === 'dark');

  useEffect(() => {
    if (token) localStorage.setItem('token', token)
    else localStorage.removeItem('token')
  }, [token])

  useEffect(() => {
    document.documentElement.classList.toggle('admin-dark', darkMode)
    localStorage.setItem('admin-theme', darkMode ? 'dark' : 'light')
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', darkMode ? '#1a1c19' : '#f6f5f2')
  }, [darkMode])

  return (
    <div className='admin-shell'>
      <ToastContainer
        position='top-right'
        autoClose={4000}
        limit={3}
        newestOnTop
        closeOnClick
        pauseOnHover
        pauseOnFocusLoss
        draggable
        theme={darkMode ? 'dark' : 'light'}
        toastClassName='averon-toast'
      />
      {token === "" 
        ? <Login setToken={setToken} darkMode={darkMode} setDarkMode={setDarkMode} />
        : <>
            <Navbar setToken={setToken} darkMode={darkMode} setDarkMode={setDarkMode} />
            <div className='admin-workspace'>
              <Sidebar />
              <div className='admin-main'>
                <Routes>
                  <Route path='/' element={<Navigate to='/dashboard' replace />} />
                  <Route path='/dashboard' element={<Dashboard token={token} />} />
                  <Route path='/add' element={<Add token={token} />} />
                  <Route path='/edit/:productId' element={<Add token={token} />} />
                  <Route path='/list' element={<List token={token} />} />
                  <Route path='/orders' element={<Orders token={token} />} />
                  <Route path='/customers' element={<Customers token={token} />} />
                  <Route path='*' element={<Navigate to='/dashboard' replace />} />
                </Routes>
              </div>
            </div>
          </>
      }
    </div>
  )
}

export default App
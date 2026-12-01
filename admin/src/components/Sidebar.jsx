import React from 'react'
import { NavLink } from 'react-router-dom'
import { assets } from '../assets/assets.js'

const Sidebar = () => {
  return (
    <aside className='admin-sidebar' aria-label='Admin navigation'>
        <nav className='admin-sidebar-nav'>
            <NavLink className={({ isActive }) => `admin-sidebar-link${isActive ? ' is-active' : ''}`} to="/dashboard">
                <span className='admin-sidebar-icon' aria-hidden='true'><svg viewBox='0 0 24 24' fill='none'><path d='M3.75 10.25 12 3.75l8.25 6.5v9a1 1 0 0 1-1 1h-5.5v-6h-3.5v6h-5.5a1 1 0 0 1-1-1v-9Z' stroke='currentColor' strokeWidth='1.5' strokeLinejoin='round'/></svg></span><p>Overview</p>
            </NavLink>
            <NavLink className={({ isActive }) => `admin-sidebar-link${isActive ? ' is-active' : ''}`} to="/add">
                <img src={assets.add_icon} alt="" /><p>Add product</p>
            </NavLink>
            <NavLink className={({ isActive }) => `admin-sidebar-link${isActive ? ' is-active' : ''}`} to="/list">
                <span className='admin-sidebar-icon' aria-hidden='true'><svg viewBox='0 0 24 24' fill='none'><path d='M4 4.75h6.5v6.5H4zM13.5 4.75H20v6.5h-6.5zM4 14.25h6.5v6.5H4zM13.5 14.25H20v6.5h-6.5z' stroke='currentColor' strokeWidth='1.5' strokeLinejoin='round'/></svg></span><p>Products</p>
            </NavLink>
            <NavLink className={({ isActive }) => `admin-sidebar-link${isActive ? ' is-active' : ''}`} to="/orders">
                <img src={assets.order_icon} alt="" /><p>Orders</p>
            </NavLink>
            <NavLink className={({ isActive }) => `admin-sidebar-link${isActive ? ' is-active' : ''}`} to="/customers">
                <span className='admin-sidebar-icon' aria-hidden='true'><svg viewBox='0 0 24 24' fill='none'><circle cx='12' cy='8' r='3.25' stroke='currentColor' strokeWidth='1.5'/><path d='M5 20v-1.25a7 7 0 0 1 14 0V20H5Z' stroke='currentColor' strokeWidth='1.5' strokeLinejoin='round'/></svg></span><p>Customers</p>
            </NavLink>
        </nav>
    </aside>
  )
}

export default Sidebar
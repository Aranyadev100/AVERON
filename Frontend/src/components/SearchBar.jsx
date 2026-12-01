import React, { useContext } from 'react'
import { ShopContext } from '../context/shop-context'
import { assets } from '../assets/assets'
import { useLocation } from 'react-router-dom'

const SearchBar = () => {
    const { search, setSearch, showSearch, setShowSearch } = useContext(ShopContext);
    const location = useLocation();

    return showSearch && location.pathname.includes('collection') ? (
        <div className='search-panel'>
            <label className='search-input-wrap'>
                <input aria-label='Search products' value={search} onChange={(e) => setSearch(e.target.value)} type='search' placeholder='Search the collection…' />
                <img src={assets.search_icon} alt='' />
            </label>
            <button type='button' onClick={() => setShowSearch(false)} aria-label='Close search'>
                <img src={assets.cross_icon} alt='' />
            </button>
            <span className='sr-only'>Search by product name, description, category, or style.</span>
        </div>
    ) : null
}

export default SearchBar
import React, { useContext } from 'react'
import { ShopContext } from '../context/shop-context'
import Title from './Title';
import ProductItem from './ProductItem';

const LatestCollection = ({ products: latestProducts }) => {
    const { productsLoading } = useContext(ShopContext);

    return (
        <section className='my-10 home-product-section' aria-labelledby='latest-collections-title'>
            <div className='text-center py-8 text-3xl'>
                <Title id='latest-collections-title' text1={'LATEST'} text2={'COLLECTIONS'} />
                <p className='w-3/4 m-auto text-xs sm:text-sm md:text-base text-gray-600'>
                    Discover our newest arrivals. Stay ahead of the trend with our latest collection of premium fashion.
                </p>
            </div>

            {/* Rendering Products in a Grid */}
            <div className='home-products-grid'>
                {
                    productsLoading
                      ? Array.from({ length: 5 }, (_, index) => <div key={index} className='product-skeleton' />)
                      : latestProducts.map((item) => (
                        <ProductItem key={item._id} id={item._id} image={item.image} name={item.name} price={item.price} />
                    ))
                }
            </div>
        </section>
    )
}

export default LatestCollection
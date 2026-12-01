import React, { useContext } from 'react'
import { ShopContext } from '../context/shop-context'
import Title from './Title';
import ProductItem from './ProductItem';

const BestSeller = ({ products: bestSeller }) => {
    const { productsLoading } = useContext(ShopContext);

    if (!productsLoading && bestSeller.length === 0) return null;

    return (
        <section className='my-10 home-product-section' aria-labelledby='best-sellers-title'>
            <div className='text-center text-3xl py-8'>
                <Title id='best-sellers-title' text1={'BEST'} text2={'SELLERS'} />
                <p className='w-3/4 m-auto text-xs sm:text-sm md:text-base text-gray-600'>
                    Check out our most popular products, loved by our customers!
                </p>
            </div>

            <div className='home-products-grid'>
                {
                    productsLoading
                      ? Array.from({ length: 5 }, (_, index) => <div key={index} className='product-skeleton' />)
                      : bestSeller.map((item) => (
                        <ProductItem key={item._id} id={item._id} image={item.image} name={item.name} price={item.price} />
                    ))
                }
            </div>
        </section>
    )
}

export default BestSeller
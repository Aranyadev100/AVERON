import React, { useContext } from 'react'
import { ShopContext } from '../context/shop-context'
import Title from './Title';
import ProductItem from './ProductItem';

const RelatedProducts = ({ category, subCategory }) => {
    const { products } = useContext(ShopContext);
    const related = products
        .filter((item) =>
            String(category ?? '').trim().toLowerCase() === String(item.category ?? '').trim().toLowerCase() &&
            String(subCategory ?? '').trim().toLowerCase().replace(/[\s_-]+/g, '') ===
                String(item.subCategory ?? '').trim().toLowerCase().replace(/[\s_-]+/g, '')
        )
        .slice(0, 5);

    return (
        <div className='my-24'>
            <div className='text-center text-3xl py-2'>
                <Title text1={'RELATED'} text2={'PRODUCTS'} />
            </div>

            <div className='grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4 gap-y-6'>
                {
                    related.map((item) => (
                        <ProductItem key={item._id} id={item._id} name={item.name} price={item.price} image={item.image} />
                    ))
                }
            </div>
        </div>
    )
}

export default RelatedProducts
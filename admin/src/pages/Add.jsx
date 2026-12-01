import React, { useEffect, useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { assets } from '../assets/assets'
import catalogAssets from '../data/catalogAssets.json'
import axios from 'axios'
import { toast } from '../utils/notifications'
import { backendUrl, storeUrl } from '../config'

const Add = ({ token }) => {
  const { productId } = useParams()
  const isEditing = Boolean(productId)
  const navigate = useNavigate()
  const [image1, setImage1] = useState(false)
  const [image2, setImage2] = useState(false)
  const [image3, setImage3] = useState(false)
  const [image4, setImage4] = useState(false)
  const [imageUrls, setImageUrls] = useState(['', '', '', ''])
  const [existingImages, setExistingImages] = useState([])
  const [selectedCatalogImages, setSelectedCatalogImages] = useState([])
  const [selectedCatalogAsset, setSelectedCatalogAsset] = useState('')
  const [catalogId, setCatalogId] = useState('')
  const [loadingProduct, setLoadingProduct] = useState(isEditing)
  const [productLoadError, setProductLoadError] = useState('')
  const imageUrlRefs = useRef([])

  useEffect(() => () => {
    imageUrlRefs.current.forEach((url) => {
      if (url) URL.revokeObjectURL(url)
    })
  }, [])

  const handleImageChange = (event, index, setImage) => {
    const file = event.target.files?.[0]
    if (!file) return

    const selectedFiles = [image1, image2, image3, image4]
    if (existingImages.length + selectedCatalogImages.length + selectedFiles.filter(Boolean).length >= 4 && !selectedFiles[index]) {
      toast.error('A product can have up to four images')
      event.target.value = ''
      return
    }

    const previousUrl = imageUrlRefs.current[index]
    if (previousUrl) URL.revokeObjectURL(previousUrl)

    const previewUrl = URL.createObjectURL(file)
    imageUrlRefs.current[index] = previewUrl
    setImage(file)
    setImageUrls((current) =>
      current.map((url, currentIndex) => currentIndex === index ? previewUrl : url)
    )
    event.target.value = ''
  }

  const addCatalogImage = () => {
    const asset = catalogAssets.find((item) => item.filename === selectedCatalogAsset)
    if (!asset) return
    const selectedFiles = [image1, image2, image3, image4]
    if (existingImages.length + selectedCatalogImages.length + selectedFiles.filter(Boolean).length >= 4) {
      toast.error('A product can have up to four images')
      return
    }
    if (existingImages.includes(asset.image) || selectedCatalogImages.includes(asset.image)) {
      toast.error('This image is already selected')
      return
    }
    if (catalogId && catalogId !== asset.catalogId) {
      toast.error('Choose images from the same catalog product')
      return
    }
    setSelectedCatalogImages((current) => [...current, asset.image])
    if (!catalogId && selectedCatalogImages.length === 0) {
      setCatalogId(asset.catalogId)
      if (!isEditing) {
        setName(asset.name || '')
        setDescription(asset.description || '')
        setCategory(asset.category || '')
        setSubCategory(asset.subCategory || '')
      }
    }
    setSelectedCatalogAsset('')
  }

  const removeCatalogImage = (image) => {
    const remainingImages = selectedCatalogImages.filter((selectedImage) => selectedImage !== image)
    setSelectedCatalogImages(remainingImages)
    if (!isEditing) {
      const firstAsset = catalogAssets.find((asset) => asset.image === remainingImages[0])
      setCatalogId(firstAsset?.catalogId || '')
    }
  }

  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [color, setColor] = useState('')
  const [price, setPrice] = useState('')
  const [stock, setStock] = useState('')
  const [category, setCategory] = useState('')
  const [subCategory, setSubCategory] = useState('')
  const [bestseller, setBestseller] = useState(false)
  const [sizes, setSizes] = useState([])

  useEffect(() => {
    if (!productId) return

    const loadProduct = async () => {
      try {
        const response = await axios.post(`${backendUrl}/api/product/single`, { id: productId })
        if (!response.data.success) {
          const message = response.data.message || 'Unable to load product'
          setProductLoadError(message)
          toast.error(message)
          return
        }

        const product = response.data.product
        setName(product.name || '')
        setDescription(product.description || '')
        setColor(product.color || '')
        setPrice(String(product.price ?? ''))
        setStock(product.stock === undefined ? '' : String(product.stock))
        setCatalogId(product.catalogId || '')
        setCategory(product.category || '')
        setSubCategory(product.subCategory || '')
        setBestseller(Boolean(product.bestseller))
        setSizes(Array.isArray(product.sizes) ? product.sizes : [])
        setExistingImages(Array.isArray(product.image) ? product.image : product.image ? [product.image] : [])
      } catch (error) {
        const message = error.response?.data?.message || error.message
        setProductLoadError(message)
        toast.error(message)
      } finally {
        setLoadingProduct(false)
      }
    }

    loadProduct()
  }, [productId])

  const onSubmitHandler = async (e) => {
    e.preventDefault();
    try {
      const formData = new FormData()
      if (isEditing) {
        formData.append('id', productId)
        formData.append('existingImages', JSON.stringify(existingImages))
      }
      formData.append("name", name)
      formData.append("description", description)
      formData.append("color", color)
      formData.append("price", price)
      formData.append("stock", stock)
      formData.append("category", category)
      formData.append("subCategory", subCategory)
      formData.append("bestseller", bestseller)
      formData.append("sizes", JSON.stringify(sizes))
      formData.append("imageUrls", JSON.stringify(selectedCatalogImages))
      if (catalogId) formData.append("catalogId", catalogId)

      if (image1) formData.append("image1", image1)
      if (image2) formData.append("image2", image2)
      if (image3) formData.append("image3", image3)
      if (image4) formData.append("image4", image4)

      // ব্যাকএন্ডে প্রোডাক্ট অ্যাড করার API কল
      const endpoint = isEditing ? '/api/product/update' : '/api/product/add'
      const response = await axios.post(backendUrl + endpoint, formData, { headers: { token } })

      if (response.data.success) {
        toast.success(response.data.message)
        if (isEditing) {
          navigate('/list')
          return
        }
        setName('')
        setDescription('')
        setColor('')
        setPrice('')
        setStock('')
        setCategory('')
        setSubCategory('')
        setBestseller(false)
        setCatalogId('')
        setSelectedCatalogImages([])
        setImage1(false)
        setImage2(false)
        setImage3(false)
        setImage4(false)
        imageUrlRefs.current.forEach((url) => {
          if (url) URL.revokeObjectURL(url)
        })
        imageUrlRefs.current = []
        setImageUrls(['', '', '', ''])
        setSizes([])
      } else {
        toast.error(response.data.message)
      }
    } catch (error) {
      toast.error(error.response?.data?.message || error.message)
    }
  }

  return (
    <form onSubmit={onSubmitHandler} className='admin-product-form flex flex-col w-full items-start gap-3'>
      <header className='admin-product-form-heading'>
        <p className='admin-eyebrow'>CATALOGUE MANAGEMENT</p>
        <h1>{isEditing ? 'Edit product' : 'Add a new piece'}</h1>
        <p>Present every detail with care. Product updates are reflected in the live collection.</p>
      </header>

      {loadingProduct ? (
        <p role='status'>Loading product…</p>
      ) : productLoadError ? (
        <p role='alert'>{productLoadError}</p>
      ) : (
        <>
      
      {/* Image Upload Section */}
      <div className='admin-product-image-section'>
        <p className='mb-2'>Upload Image</p>
        {catalogAssets.length > 0 && (
          <div className='mb-3 flex flex-wrap items-end gap-2'>
            <label className='grid gap-1 text-xs'>
              Choose a product image from the local catalog
              <select
                value={selectedCatalogAsset}
                onChange={(event) => setSelectedCatalogAsset(event.target.value)}
                className='min-w-64 border px-3 py-2'
              >
                <option value=''>Select image…</option>
                {catalogAssets.map((asset) => (
                  <option key={asset.filename} value={asset.filename}>
                    {asset.name || asset.filename} — {asset.filename}
                  </option>
                ))}
              </select>
            </label>
            <button type='button' onClick={addCatalogImage} className='border px-3 py-2 text-xs'>
              Add local image
            </button>
          </div>
        )}
        {(existingImages.length > 0 || selectedCatalogImages.length > 0) && (
          <div className='mb-3 flex flex-wrap gap-2'>
            {existingImages.map((url, index) => (
              <div key={`${url}-${index}`} className='relative'>
                <img className='h-20 w-20 object-cover' src={url.startsWith('/products/') ? `${storeUrl}${url}` : url} alt={`Product image ${index + 1}`} />
                <button
                  type='button'
                  onClick={() => setExistingImages((current) => current.filter((_, currentIndex) => currentIndex !== index))}
                  className='absolute right-0 top-0 bg-black/75 px-1 text-white'
                  aria-label={`Remove product image ${index + 1}`}
                >
                  ×
                </button>
              </div>
            ))}
            {selectedCatalogImages.map((url, index) => (
              <div key={url} className='relative'>
                <img className='h-20 w-20 object-cover' src={`${storeUrl}${url}`} alt={`Selected catalog image ${index + 1}`} />
                <button
                  type='button'
                  onClick={() => removeCatalogImage(url)}
                  className='absolute right-0 top-0 bg-black/75 px-1 text-white'
                  aria-label={`Remove selected catalog image ${index + 1}`}
                >
                  ×
                </button>
              </div>
            ))}
          </div>
        )}
        <div className='admin-product-upload-slots flex flex-wrap gap-2'>
          <label htmlFor="image1">
            <img className='w-20 h-20 object-cover cursor-pointer' src={!image1 ? assets.upload_area : imageUrls[0]} alt="" />
            <input onChange={(event) => handleImageChange(event, 0, setImage1)} type="file" id="image1" accept="image/png,image/jpeg,image/webp" hidden />
          </label>
          <label htmlFor="image2">
            <img className='w-20 h-20 object-cover cursor-pointer' src={!image2 ? assets.upload_area : imageUrls[1]} alt="" />
            <input onChange={(event) => handleImageChange(event, 1, setImage2)} type="file" id="image2" accept="image/png,image/jpeg,image/webp" hidden />
          </label>
          <label htmlFor="image3">
            <img className='w-20 h-20 object-cover cursor-pointer' src={!image3 ? assets.upload_area : imageUrls[2]} alt="" />
            <input onChange={(event) => handleImageChange(event, 2, setImage3)} type="file" id="image3" accept="image/png,image/jpeg,image/webp" hidden />
          </label>
          <label htmlFor="image4">
            <img className='w-20 h-20 object-cover cursor-pointer' src={!image4 ? assets.upload_area : imageUrls[3]} alt="" />
            <input onChange={(event) => handleImageChange(event, 3, setImage4)} type="file" id="image4" accept="image/png,image/jpeg,image/webp" hidden />
          </label>
        </div>
      </div>

      {/* Product Name */}
      <div className='w-full admin-product-field'>
        <p className='mb-2'>Product name</p>
        <input onChange={(e) => setName(e.target.value)} value={name} className='w-full max-w-[500px] px-3 py-2 border' type="text" placeholder='Type here' required />
      </div>

      {/* Product Description */}
      <div className='w-full admin-product-field admin-product-description-field'>
        <p className='mb-2'>Product description</p>
        <textarea onChange={(e) => setDescription(e.target.value)} value={description} className='w-full max-w-[500px] px-3 py-2 border' placeholder='Write content here' required />
      </div>

      <div className='w-full admin-product-field'>
        <label className='admin-field-label' htmlFor='product-colour'>Colour</label>
        <input id='product-colour' onChange={(e) => setColor(e.target.value)} value={color} maxLength={50} className='w-full max-w-[500px] px-3 py-2 border' type='text' placeholder='e.g. Warm ivory' />
      </div>

      {/* Category, Sub-Category, Price */}
      <div className='admin-product-meta-fields flex flex-col sm:flex-row gap-2 w-full sm:gap-8'>
        <div>
          <p className='mb-2'>Product category</p>
          <select value={category} onChange={(e) => setCategory(e.target.value)} className='w-full px-3 py-2 border'>
            <option value=''>Choose category</option>
            <option value="Men">Men</option>
            <option value="Women">Women</option>
            <option value="Kids">Kids</option>
          </select>
        </div>
        <div>
          <p className='mb-2'>Sub category</p>
          <select value={subCategory} onChange={(e) => setSubCategory(e.target.value)} className='w-full px-3 py-2 border'>
            <option value=''>Choose type</option>
            <option value="Topwear">Topwear</option>
            <option value="Bottomwear">Bottomwear</option>
            <option value="Winterwear">Winterwear</option>
          </select>
        </div>
        <div>
          <p className='mb-2'>Product Price</p>
          <input onChange={(e) => setPrice(e.target.value)} value={price} className='w-full px-3 py-2 border sm:w-[120px]' type="number" min="0.01" step="0.01" placeholder='25' required />
        </div>
        <div>
          <p className='mb-2'>Stock quantity</p>
          <input onChange={(e) => setStock(e.target.value)} value={stock} className='w-full px-3 py-2 border sm:w-[120px]' type="number" min="0" step="1" placeholder={isEditing ? 'Not set' : '0'} required={!isEditing} />
        </div>
      </div>

      {/* Product Sizes */}
      <div className='admin-product-size-field'>
        <p className='mb-2'>Product Sizes</p>
        <div className='flex gap-3'>
          {['S', 'M', 'L', 'XL', 'XXL'].map((size) => (
            <button
              key={size}
              type='button'
              onClick={() => setSizes(prev => prev.includes(size) ? prev.filter(item => item !== size) : [...prev, size])}
              aria-pressed={sizes.includes(size)}
              className={`${sizes.includes(size) ? 'bg-pink-100' : 'bg-slate-200'} px-3 py-1 cursor-pointer`}
            >
              {size}
            </button>
          ))}
        </div>
      </div>

      {/* Bestseller Checkbox */}
      <div className='admin-product-feature-field flex gap-2 mt-2'>
        <input onChange={() => setBestseller(prev => !prev)} checked={bestseller} type="checkbox" id="bestseller" />
        <label className='cursor-pointer' htmlFor="bestseller">Add to bestseller</label>
      </div>

      {/* Submit Button */}
      <button type="submit" className='w-36 py-3 mt-4 bg-black text-white'>{isEditing ? 'SAVE CHANGES' : 'ADD'}</button>
      
        </>
      )}
    </form>
  )
}

export default Add
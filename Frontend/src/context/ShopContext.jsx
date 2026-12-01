import { useCallback, useEffect, useState } from "react";
import axios from "axios";
import { toast } from "../utils/notifications";
import { useNavigate } from "react-router-dom";
import { ShopContext } from "./shop-context";

const ShopContextProvider = ({ children }) => {
    const [search, setSearch] = useState("");
    const [showSearch, setShowSearch] = useState(false);
    const [cartItems, setCartItems] = useState(() => {
        if (localStorage.getItem("token")) return {};

        const storedCart = localStorage.getItem("guestCart");
        if (!storedCart) return {};

        try {
            const parsedCart = JSON.parse(storedCart);
            if (parsedCart && typeof parsedCart === "object" && !Array.isArray(parsedCart)) {
                return parsedCart;
            }
            console.warn("Ignoring invalid saved guest cart.");
        } catch (error) {
            console.warn("Unable to parse saved guest cart.", error);
        }

        localStorage.removeItem("guestCart");
        return {};
    });
    const [wishlistItems, setWishlistItems] = useState(() => {
        try {
            const storedWishlist = JSON.parse(localStorage.getItem("wishlistItems") || "[]");
            return Array.isArray(storedWishlist)
                ? [...new Set(storedWishlist.filter((itemId) => typeof itemId === "string"))]
                : [];
        } catch (error) {
            console.warn("Unable to parse saved wishlist.", error);
            localStorage.removeItem("wishlistItems");
            return [];
        }
    });
    const [products, setProducts] = useState([]);
    const [productsLoading, setProductsLoading] = useState(true);
    const [productsError, setProductsError] = useState("");
    const [token, setToken] = useState(() => localStorage.getItem("token") || "");
    const navigate = useNavigate();
    const currency = "₹";
    const delivery_fee = 10;
    const backendUrl = import.meta.env.VITE_BACKEND_URL || "http://localhost:4000";

    const getProductsData = useCallback(async () => {
        setProductsLoading(true);
        setProductsError("");
        try {
            const response = await axios.get(`${backendUrl}/api/product/list`);
            if (!response.data.success || !Array.isArray(response.data.products)) {
                throw new Error(response.data.message || "The product service returned an invalid response.");
            }
            setProducts(response.data.products);
        } catch (error) {
            const message = error.response?.data?.message || error.message || "Unable to load products.";
            setProductsError(message);
            toast.error(message);
        } finally {
            setProductsLoading(false);
        }
    }, [backendUrl]);

    const getUserCart = useCallback(async (userToken) => {
        try {
            const response = await axios.post(`${backendUrl}/api/cart/get`, {}, { headers: { token: userToken } });
            if (response.data.success) setCartItems(response.data.cartData);
            else toast.error(response.data.message);
        } catch (error) {
            toast.error(error.response?.data?.message || error.message);
        }
    }, [backendUrl]);

    const addToCart = async (itemId, size, quantity = 1) => {
        if (!size) {
            toast.error("Select Product Size");
            return false;
        }
        if (!Number.isSafeInteger(quantity) || quantity < 1 || quantity > 50) {
            toast.error("Choose a quantity between 1 and 50");
            return false;
        }

        const product = products.find((item) => item._id === itemId);
        if (!product) {
            toast.error("This product is no longer available");
            return false;
        }
        const currentProductQuantity = Object.values(cartItems[itemId] || {}).reduce(
            (total, currentQuantity) => total + (Number.isSafeInteger(currentQuantity) && currentQuantity > 0 ? currentQuantity : 0),
            0
        );
        if (Number.isSafeInteger(product.stock) && currentProductQuantity + quantity > product.stock) {
            toast.error("Requested quantity exceeds available stock");
            return false;
        }

        if (token) {
            try {
                const response = await axios.post(`${backendUrl}/api/cart/add`, { itemId, size, quantity }, { headers: { token } });
                if (!response.data.success) {
                    throw new Error(response.data.message || "Unable to add this piece to your cart");
                }
                setCartItems(response.data.cartData);
                toast.success("Added to your cart");
                return true;
            } catch (error) {
                toast.error(error.response?.data?.message || error.message);
                return false;
            }
        }

        if ((cartItems[itemId]?.[size] || 0) + quantity > 50) {
            toast.error("Maximum quantity reached");
            return false;
        }

        setCartItems((current) => {
            const cartData = structuredClone(current);
            cartData[itemId] ||= {};
            cartData[itemId][size] = (cartData[itemId][size] || 0) + quantity;
            return cartData;
        });
        toast.success("Added to your cart");
        return true;
    };

    const getCartCount = () => Object.values(cartItems).reduce(
        (total, sizes) => total + Object.values(sizes).reduce((count, quantity) => count + (quantity > 0 ? quantity : 0), 0),
        0
    );

    const updateQuantity = async (itemId, size, quantity) => {
        if (!Number.isSafeInteger(quantity) || quantity < 0 || quantity > 50) return false;
        const product = products.find((item) => item._id === itemId);
        const quantityForOtherSizes = Object.entries(cartItems[itemId] || {}).reduce(
            (total, [cartSize, currentQuantity]) =>
                total + (cartSize !== size && Number.isSafeInteger(currentQuantity) && currentQuantity > 0 ? currentQuantity : 0),
            0
        );
        if (quantity > 0 && Number.isSafeInteger(product?.stock) && quantityForOtherSizes + quantity > product.stock) {
            toast.error("Requested quantity exceeds available stock");
            return false;
        }

        if (token) {
            try {
                const response = await axios.post(`${backendUrl}/api/cart/update`, { itemId, size, quantity }, { headers: { token } });
                if (!response.data.success) {
                    toast.error(response.data.message);
                    return false;
                }
                setCartItems(response.data.cartData);
                toast.success(quantity === 0 ? "Removed from your cart" : "Cart quantity updated");
                return true;
            } catch (error) {
                toast.error(error.response?.data?.message || error.message);
                return false;
            }
        }

        setCartItems((current) => {
            const cartData = structuredClone(current);
            if (!cartData[itemId]) return current;
            if (quantity === 0) {
                delete cartData[itemId][size];
                if (Object.keys(cartData[itemId]).length === 0) delete cartData[itemId];
            } else {
                cartData[itemId][size] = quantity;
            }
            return cartData;
        });
        toast.success(quantity === 0 ? "Removed from your cart" : "Cart quantity updated");
        return true;
    };

    const toggleWishlist = (itemId) => {
        setWishlistItems((current) => {
            const isSaved = current.includes(itemId);
            if (isSaved) {
                toast.success("Removed from your wishlist");
                return current.filter((savedId) => savedId !== itemId);
            }
            toast.success("Saved to your wishlist");
            return [...current, itemId];
        });
    };

    const getCartAmount = () => Object.entries(cartItems).reduce((total, [itemId, sizes]) => {
        const product = products.find((item) => item._id === itemId);
        if (!product) return total;
        return total + Object.values(sizes).reduce((subtotal, quantity) => subtotal + product.price * quantity, 0);
    }, 0);

    useEffect(() => {
        getProductsData();
    }, [getProductsData]);

    useEffect(() => {
        if (!token) return;

        const guestCart = (() => {
            try {
                const parsedCart = JSON.parse(localStorage.getItem("guestCart") || "{}");
                return parsedCart && typeof parsedCart === "object" && !Array.isArray(parsedCart)
                    ? parsedCart
                    : null;
            } catch {
                localStorage.removeItem("guestCart");
                return null;
            }
        })();

        if (guestCart && Object.keys(guestCart).length > 0) {
            axios.post(`${backendUrl}/api/cart/merge`, { cartData: guestCart }, { headers: { token } })
                .then((response) => {
                    if (response.data.success) {
                        setCartItems(response.data.cartData);
                        localStorage.removeItem("guestCart");
                        return;
                    }
                    toast.error(response.data.message || "Unable to merge your cart");
                })
                .catch((error) => {
                    toast.error(error.response?.data?.message || "Unable to merge your saved guest cart");
                });
        } else {
            getUserCart(token);
        }
    }, [backendUrl, getUserCart, token]);

    useEffect(() => {
        if (!token && !localStorage.getItem("token")) {
            localStorage.setItem("guestCart", JSON.stringify(cartItems));
        }
    }, [cartItems, token]);

    useEffect(() => {
        localStorage.setItem("wishlistItems", JSON.stringify(wishlistItems));
    }, [wishlistItems]);

    const value = {
        products, productsLoading, productsError, getProductsData, currency, delivery_fee,
        search, setSearch, showSearch, setShowSearch,
        cartItems, setCartItems, addToCart, getCartCount,
        updateQuantity, getCartAmount, navigate, backendUrl, wishlistItems, toggleWishlist,
        token, setToken, getUserCart,
    };

    return <ShopContext.Provider value={value}>{children}</ShopContext.Provider>;
};

export default ShopContextProvider;

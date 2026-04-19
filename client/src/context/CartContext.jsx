import { createContext, useContext, useState, useCallback, useMemo } from 'react';

const CartContext = createContext(null);

export const CartProvider = ({ children }) => {
  const [cart, setCart] = useState([]);
  const [gstRate, setGstRate] = useState(18);

  // ── Discount state ───────────────────────────────────────
  // type: 'none' | 'fixed' | 'percent'
  const [discountType, setDiscountType]   = useState('none');
  const [discountValue, setDiscountValue] = useState(0);   // ₹ or %
  // Approved admin id (null until an admin approves for staff users)
  const [discountApprovedBy, setDiscountApprovedBy] = useState(null);

  const resetDiscount = useCallback(() => {
    setDiscountType('none');
    setDiscountValue(0);
    setDiscountApprovedBy(null);
  }, []);

  // ── Cart mutations ───────────────────────────────────────
  const addToCart = useCallback((product, quantity = 1) => {
    setCart((prev) => {
      const existing = prev.find((item) => item._id === product._id);
      if (existing) {
        const newQty = existing.quantity + quantity;
        if (newQty > product.stock) return prev;
        return prev.map((item) =>
          item._id === product._id ? { ...item, quantity: newQty } : item
        );
      }
      if (quantity > product.stock) return prev;
      return [...prev, { ...product, quantity }];
    });
  }, []);

  const updateQuantity = useCallback((productId, quantity) => {
    setCart((prev) =>
      prev.map((item) => (item._id === productId ? { ...item, quantity } : item))
    );
  }, []);

  const removeFromCart = useCallback((productId) => {
    setCart((prev) => prev.filter((item) => item._id !== productId));
  }, []);

  const clearCart = useCallback(() => {
    setCart([]);
    resetDiscount();
  }, [resetDiscount]);

  // ── Derived totals ───────────────────────────────────────
  const rawSubtotal = useMemo(
    () => cart.reduce((sum, item) => sum + item.mrp * item.quantity, 0),
    [cart]
  );

  const discountAmount = useMemo(() => {
    if (discountType === 'fixed') {
      return Math.min(parseFloat(discountValue) || 0, rawSubtotal);
    }
    if (discountType === 'percent') {
      const pct = Math.min(parseFloat(discountValue) || 0, 100);
      return parseFloat(((rawSubtotal * pct) / 100).toFixed(2));
    }
    return 0;
  }, [discountType, discountValue, rawSubtotal]);

  // subtotal = post-discount, pre-GST
  const subtotal    = parseFloat((rawSubtotal - discountAmount).toFixed(2));
  const gstAmount   = parseFloat(((subtotal * gstRate) / 100).toFixed(2));
  const totalAmount = parseFloat((subtotal + gstAmount).toFixed(2));

  return (
    <CartContext.Provider
      value={{
        cart,
        gstRate,        setGstRate,
        discountType,   setDiscountType,
        discountValue,  setDiscountValue,
        discountApprovedBy, setDiscountApprovedBy,
        resetDiscount,
        addToCart,
        updateQuantity,
        removeFromCart,
        clearCart,
        rawSubtotal,
        discountAmount,
        subtotal,
        gstAmount,
        totalAmount,
      }}
    >
      {children}
    </CartContext.Provider>
  );
};

export const useCart = () => {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used within CartProvider');
  return ctx;
};

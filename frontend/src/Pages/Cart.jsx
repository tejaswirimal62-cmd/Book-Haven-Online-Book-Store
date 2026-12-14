import Footer from "../components/Footer.jsx";

function Cart({ setPage, cart, setCart }) {
  const updateQty = (id, change) => {
    setCart((currentCart) =>
      currentCart
        .map((item) =>
          item.id === id ? { ...item, qty: item.qty + change } : item
        )
        .filter((item) => item.qty > 0)
    );
  };

  const removeItem = (id) => {
    setCart((currentCart) => currentCart.filter((item) => item.id !== id));
  };

  const total = cart.reduce((sum, item) => sum + Number(item.price) * item.qty, 0);
  const shipping = cart.length === 0 ? 0 : total >= 2000 ? 0 : 150;
  const grandTotal = total + shipping;

  const handleCheckout = () => {
    if (cart.length === 0) return;
    setPage("checkout");
  };

  return (
    <div className="cart-page">
      <section className="cart-section">
        <div className="cart-header">
          <span className="eyebrow">READY WHEN YOU ARE</span>
          <h1>Your Cart</h1>
          <p>{cart.length} {cart.length === 1 ? "item" : "items"} ready for checkout.</p>
        </div>

        {cart.length === 0 ? (
          <div className="cart-empty">
            <div className="cart-icon">🛒</div>
            <h2>Your Cart is Empty</h2>
            <p>Add a book from the shelves to see it here.</p>
            <button onClick={() => setPage("books")}>Browse the Shelves →</button>
          </div>
        ) : (
          <div className="cart-layout">
            <div className="cart-items">
              {cart.map((item) => (
                <div className="cart-item" key={item.id}>
                  <div className="cart-book">
                    {item.cover ? (
                      <img
                        className="cart-book-img"
                        src={item.cover}
                        alt={`${item.title} cover`}
                        onError={(e) => {
                          e.target.style.display = "none";
                          e.target.nextSibling.style.display = "block";
                        }}
                      />
                    ) : null}
                    <span className="cart-book-icon" style={item.cover ? { display: "none" } : {}}>📖</span>
                  </div>

                  <div className="cart-item-info">
                    <span className="book-genre">{item.genre}</span>
                    <h3>{item.title}</h3>
                    <p>{item.author}</p>
                    <div className="qty-control">
                      <button onClick={() => updateQty(item.id, -1)}>−</button>
                      <span>{item.qty}</span>
                      <button onClick={() => updateQty(item.id, 1)}>+</button>
                    </div>
                  </div>

                  <div className="cart-item-right">
                    <strong>Rs. {(Number(item.price) * item.qty).toLocaleString()}</strong>
                    <button className="remove-cart" onClick={() => removeItem(item.id)}>Remove</button>
                  </div>
                </div>
              ))}
            </div>

            <div className="summary-card">
              <h2>Order Summary</h2>
              <div className="summary-row"><span>Subtotal</span><strong>Rs. {total.toLocaleString()}</strong></div>
              <div className="summary-row"><span>Delivery</span><strong>{shipping === 0 ? "FREE" : `Rs. ${shipping}`}</strong></div>
              <p className="shipping-note">Free delivery on orders above Rs. 2,000.</p>
              <div className="summary-total"><strong>Total</strong><strong>Rs. {grandTotal.toLocaleString()}</strong></div>
              <button className="checkout-btn" onClick={handleCheckout}>Place Order</button>
            </div>
          </div>
        )}

        <div className="cart-back">
          <button onClick={() => setPage("home")}>← Back to Home</button>
        </div>
      </section>

      <Footer setPage={setPage} />
    </div>
  );
}

export default Cart;

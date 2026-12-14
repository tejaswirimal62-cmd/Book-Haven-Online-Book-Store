import { useEffect, useState } from "react";
import Footer from "../components/Footer.jsx";
import { api, goToGateway } from "../api.js";

const FREE_DELIVERY_ABOVE = 2000;
const DELIVERY_FEE = 150;

function Checkout({ setPage, cart, clearCart, user }) {
  const [methods, setMethods] = useState([]);
  const [method, setMethod] = useState("");
  const [form, setForm] = useState({
    fullName: user?.name || "",
    phone: "",
    city: "",
    address: ""
  });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  // Bank-transfer screen
  const [bank, setBank] = useState(null);
  const [codOrder, setCodOrder] = useState(null);
  const [reference, setReference] = useState("");
  const [bankDone, setBankDone] = useState(false);

  useEffect(() => {
    api
      .get("/payments/methods")
      .then((list) => {
        setMethods(list);
        const first = list.find((m) => m.enabled);
        if (first) setMethod(first.id);
      })
      .catch((err) => setError(err.message));
  }, []);

  const subtotal = cart.reduce((sum, item) => sum + Number(item.price) * item.qty, 0);
  const shipping = cart.length === 0 ? 0 : subtotal >= FREE_DELIVERY_ABOVE ? 0 : DELIVERY_FEE;
  const grandTotal = subtotal + shipping;

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (!method) {
      setError("Please choose a payment method.");
      return;
    }

    setBusy(true);
    try {
      const { order, payment } = await api.post("/orders", {
        items: cart.map((item) => ({ id: item.id, qty: item.qty })),
        shipping: form,
        paymentMethod: method
      });

      if (payment.type === "bank") {
        clearCart();
        setBank({ ...payment, orderNumber: order.orderNumber });
        setBusy(false);
        window.scrollTo(0, 0);
      } else if (payment.type === "cod") {
        clearCart();
        setCodOrder({ orderNumber: order.orderNumber, amount: payment.amount });
        setBusy(false);
        window.scrollTo(0, 0);
      } else {
        goToGateway(payment); // leaves the site for eSewa / Khalti / ConnectIPS
      }
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  };

  const submitReference = async (e) => {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      await api.post(`/orders/${bank.orderNumber}/bank-reference`, { reference });
      setBankDone(true);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  /* ───── bank transfer instructions ───── */
  if (bank) {
    return (
      <div className="cart-page">
        <section className="cart-empty cart-success checkout-bank">
          <div className="cart-icon">✓</div>
          <h2>Order Placed — Thank You!</h2>
          <p>
            Order <strong>{bank.orderNumber}</strong> is saved. Please transfer{" "}
            <strong>Rs. {Number(bank.amount).toLocaleString()}</strong> to the account below and
            use the order number as the remark.
          </p>

          <div className="bank-details">
            <div><span>Bank</span><strong>{bank.details.bankName}</strong></div>
            <div><span>Account name</span><strong>{bank.details.accountName}</strong></div>
            <div><span>Account number</span><strong>{bank.details.accountNumber}</strong></div>
            {bank.details.branch && <div><span>Branch</span><strong>{bank.details.branch}</strong></div>}
          </div>

          {bankDone ? (
            <div className="form-success">
              Thanks — we received your reference. We'll verify the transfer and message you once it's confirmed.
            </div>
          ) : (
            <form className="bank-reference-form" onSubmit={submitReference}>
              {error && <div className="form-error">{error}</div>}
              <div className="form-field">
                <label htmlFor="reference">Bank transaction / reference number</label>
                <input
                  id="reference"
                  type="text"
                  value={reference}
                  onChange={(e) => setReference(e.target.value)}
                  placeholder="From your bank's receipt"
                  required
                />
              </div>
              <button type="submit" className="checkout-btn" disabled={busy}>
                I've Made the Transfer
              </button>
            </form>
          )}

          <button onClick={() => setPage("orders")}>View My Orders →</button>
        </section>
      </div>
    );
  }

  if (codOrder) {
    return (
      <div className="cart-page">
        <section className="cart-empty cart-success checkout-bank">
          <div className="cart-icon">✓</div>
          <h2>Order Placed — Thank You!</h2>
          <p>
            Order <strong>{codOrder.orderNumber}</strong> is confirmed. Pay{" "}
            <strong>Rs. {Number(codOrder.amount).toLocaleString()}</strong> in cash when your order arrives.
          </p>
          <button onClick={() => setPage("orders")}>View My Orders →</button>
        </section>
      </div>
    );
  }

  if (cart.length === 0) {
    return (
      <div className="cart-page">
        <section className="cart-empty">
          <div className="cart-icon">🛒</div>
          <h2>Your Cart is Empty</h2>
          <p>Add a book from the shelves to see it here.</p>
          <button onClick={() => setPage("books")}>Browse the Shelves →</button>
        </section>
      </div>
    );
  }

  return (
    <div className="cart-page">
      <section className="cart-section">
        <div className="cart-header">
          <span className="eyebrow">ALMOST THERE</span>
          <h1>Checkout</h1>
          <p>Tell us where to deliver and how you'd like to pay.</p>
        </div>

        <form className="cart-layout" onSubmit={handleSubmit}>
          <div className="checkout-main">
            <div className="checkout-card">
              <h2>Delivery Details</h2>

              <div className="form-field">
                <label htmlFor="fullName">Full Name</label>
                <input id="fullName" name="fullName" type="text" required value={form.fullName}
                  onChange={handleChange} placeholder="Your name" />
              </div>

              <div className="form-field">
                <label htmlFor="phone">Mobile Number</label>
                <input id="phone" name="phone" type="tel" required value={form.phone}
                  onChange={handleChange} placeholder="98XXXXXXXX" inputMode="numeric" />
              </div>

              <div className="form-field">
                <label htmlFor="city">City</label>
                <input id="city" name="city" type="text" required value={form.city}
                  onChange={handleChange} placeholder="Dhangadhi" />
              </div>

              <div className="form-field">
                <label htmlFor="address">Delivery Address</label>
                <input id="address" name="address" type="text" required value={form.address}
                  onChange={handleChange} placeholder="Street, tole, landmark" />
              </div>
            </div>

            <div className="checkout-card">
              <h2>Payment Method</h2>

              <div className="pay-options">
                {methods.map((m) => (
                  <label
                    key={m.id}
                    className={
                      "pay-option" + (method === m.id ? " selected" : "") + (m.enabled ? "" : " disabled")
                    }
                  >
                    <input
                      type="radio"
                      name="paymentMethod"
                      value={m.id}
                      checked={method === m.id}
                      disabled={!m.enabled}
                      onChange={() => setMethod(m.id)}
                    />
                    <span className="pay-option-text">
                      <strong>{m.label}</strong>
                      <small>{m.enabled ? m.hint : "Not available yet"}</small>
                    </span>
                  </label>
                ))}
              </div>
            </div>
          </div>

          <div className="summary-card">
            <h2>Order Summary</h2>

            {cart.map((item) => (
              <div className="summary-row" key={item.id}>
                <span>{item.qty} × {item.title}</span>
                <strong>Rs. {(Number(item.price) * item.qty).toLocaleString()}</strong>
              </div>
            ))}

            <div className="summary-row"><span>Subtotal</span><strong>Rs. {subtotal.toLocaleString()}</strong></div>
            <div className="summary-row"><span>Delivery</span><strong>{shipping === 0 ? "FREE" : `Rs. ${shipping}`}</strong></div>
            <p className="shipping-note">Free delivery on orders above Rs. 2,000.</p>
            <div className="summary-total"><strong>Total</strong><strong>Rs. {grandTotal.toLocaleString()}</strong></div>

            {error && <div className="form-error checkout-error">{error}</div>}

            <button type="submit" className="checkout-btn" disabled={busy}>
              {busy ? "Please wait…" : method === "bank_transfer" ? "Place Order" : "Pay Now"}
            </button>
          </div>
        </form>

        <div className="cart-back">
          <button onClick={() => setPage("cart")}>← Back to Cart</button>
        </div>
      </section>

      <Footer setPage={setPage} />
    </div>
  );
}

export default Checkout;

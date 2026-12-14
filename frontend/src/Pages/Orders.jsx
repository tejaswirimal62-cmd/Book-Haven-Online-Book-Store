import { useEffect, useState } from "react";
import Footer from "../components/Footer.jsx";
import { api, goToGateway } from "../api.js";

const PAYMENT_LABEL = {
  paid: "Paid",
  pending: "Payment pending",
  awaiting_verification: "Awaiting bank verification",
  failed: "Payment failed"
};

const TRACKING_STEPS = [
  { status: "pending", label: "Order placed" },
  { status: "confirmed", label: "Preparing" },
  { status: "shipped", label: "Shipped" },
  { status: "delivered", label: "Delivered" },
];

function OrderTracking({ order }) {
  const currentStep = TRACKING_STEPS.findIndex((step) => step.status === order.orderStatus);

  return (
    <section className="order-tracking">
      <div className="tracking-heading">
        <strong>Delivery tracking</strong>
        <span className={`tracking-status ${order.orderStatus}`}>
          {order.orderStatus === "cancelled"
            ? "Cancelled"
            : TRACKING_STEPS[currentStep]?.label || "Order placed"}
        </span>
      </div>

      {order.orderStatus === "cancelled" ? (
        <p className="tracking-cancelled">This order was cancelled. Contact the store if you need help.</p>
      ) : (
        <div className="tracking-steps" role="list">
          {TRACKING_STEPS.map((step, index) => (
            <div
              key={step.status}
              className={index <= currentStep ? "tracking-step complete" : "tracking-step"}
              role="listitem"
            >
              <span className="tracking-step-marker">{index < currentStep ? "✓" : index + 1}</span>
              <span>{step.label}</span>
            </div>
          ))}
        </div>
      )}

      <div className="tracking-details">
        <div>
          <small>Estimated delivery</small>
          <strong>
            {order.estimatedDeliveryAt
              ? new Date(order.estimatedDeliveryAt).toLocaleDateString()
              : "Not updated yet"}
          </strong>
        </div>
        <div>
          <small>Current location</small>
          <strong>{order.trackingLocation || "Not updated yet"}</strong>
        </div>
      </div>
      {order.trackingNote && <p className="tracking-note">{order.trackingNote}</p>}
      {order.trackingUpdatedAt && (
        <small className="tracking-updated">
          Last updated {new Date(order.trackingUpdatedAt).toLocaleString()}
        </small>
      )}
    </section>
  );
}

function Orders({ setPage, authReady, user }) {
  const [orders, setOrders] = useState([]);
  const [methods, setMethods] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [choice, setChoice] = useState({});
  const [busy, setBusy] = useState("");
  const isLoading = !authReady || (!!user && loading);

  useEffect(() => {
    if (!authReady || !user) return;
    Promise.all([api.get("/orders/mine"), api.get("/payments/methods")])
      .then(([o, m]) => {
        setOrders(o);
        setMethods(        m.filter((x) => x.enabled && x.id !== "bank_transfer" && x.id !== "cash_on_delivery"));
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [authReady, user]);

  // Bank-transfer orders can be re-paid with a gateway; default to the first available one.
  const selectedMethod = (order) =>
    choice[order.orderNumber] || (order.paymentMethod !== "bank_transfer" ? order.paymentMethod : methods[0]?.id);

  const payAgain = async (order) => {
    setError("");
    setBusy(order.orderNumber);
    try {
      const { payment } = await api.post(`/orders/${order.orderNumber}/pay`, {
        paymentMethod: selectedMethod(order)
      });
      goToGateway(payment);
    } catch (err) {
      setError(err.message);
      setBusy("");
    }
  };

  return (
    <div className="cart-page">
      <section className="cart-section">
        <div className="cart-header">
          <span className="eyebrow">YOUR PURCHASES</span>
          <h1>My Orders</h1>
          <p>{orders.length} {orders.length === 1 ? "order" : "orders"} so far.</p>
        </div>

        {error && <div className="form-error">{error}</div>}

        {isLoading ? (
          <div className="cart-empty"><h2>Loading…</h2></div>
        ) : !user ? (
          <div className="cart-empty">
            <div className="cart-icon">🔐</div>
            <h2>Please log in</h2>
            <p>Log in to see your orders.</p>
            <button onClick={() => setPage("login")}>Login →</button>
          </div>
        ) : orders.length === 0 ? (
          <div className="cart-empty">
            <div className="cart-icon">📦</div>
            <h2>No orders yet</h2>
            <p>Your orders will show up here.</p>
            <button onClick={() => setPage("books")}>Browse the Shelves →</button>
          </div>
        ) : (
          orders.map((o) => (
            <div className="order-card" key={o.orderNumber}>
              <div className="order-head">
                <div>
                  <span className="book-genre">{o.orderNumber}</span>
                  <p>{new Date(o.createdAt).toLocaleDateString()}</p>
                </div>
                <span className={`order-badge ${o.paymentStatus}`}>{PAYMENT_LABEL[o.paymentStatus]}</span>
              </div>

              <OrderTracking order={o} />

              <ul className="order-items">
                {o.items.map((i) => (
                  <li key={i.bookId}>
                    <span>{i.qty} × {i.title}</span>
                    <span>Rs. {(i.price * i.qty).toLocaleString()}</span>
                  </li>
                ))}
              </ul>

              <div className="summary-total">
                <strong>Total</strong>
                <strong>Rs. {o.total.toLocaleString()}</strong>
              </div>

              {o.paymentMethod === "cash_on_delivery" && o.paymentStatus === "pending" ? (
                <p className="order-payment-note">Cash due on delivery</p>
              ) : null}

              {o.orderStatus !== "cancelled" &&
                (o.paymentStatus === "pending" || o.paymentStatus === "failed") &&
                o.paymentMethod !== "cash_on_delivery" && (
                <div className="order-actions">
                  <select
                    value={selectedMethod(o) || ""}
                    onChange={(e) => setChoice({ ...choice, [o.orderNumber]: e.target.value })}
                  >
                    {methods.map((m) => (
                      <option key={m.id} value={m.id}>{m.label}</option>
                    ))}
                  </select>
                  <button
                    className="checkout-btn"
                    disabled={busy === o.orderNumber || methods.length === 0}
                    onClick={() => payAgain(o)}
                  >
                    Pay Now
                  </button>
                </div>
              )}
            </div>
          ))
        )}

        <div className="cart-back">
          <button onClick={() => setPage("home")}>← Back to Home</button>
        </div>
      </section>

      <Footer setPage={setPage} />
    </div>
  );
}

export default Orders;

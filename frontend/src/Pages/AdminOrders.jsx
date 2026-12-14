import { useEffect, useState } from "react";
import Footer from "../components/Footer.jsx";
import { api } from "../api.js";

const ORDER_STATUSES = ["pending", "confirmed", "shipped", "delivered", "cancelled"];

const toDateInput = (date) => (date ? new Date(date).toISOString().slice(0, 10) : "");

function AdminOrders({ setPage }) {
  const [orders, setOrders] = useState([]);
  const [drafts, setDrafts] = useState({});
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => {
    api.get("/orders/admin/all")
      .then((data) => {
        setOrders(data);
        setDrafts(Object.fromEntries(data.map((order) => [
          order.orderNumber,
          {
            orderStatus: order.orderStatus || "pending",
            estimatedDeliveryAt: toDateInput(order.estimatedDeliveryAt),
            trackingLocation: order.trackingLocation || "",
            trackingNote: order.trackingNote || "",
          },
        ])));
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  const updateDraft = (orderNumber, field, value) => {
    setDrafts((current) => ({
      ...current,
      [orderNumber]: { ...current[orderNumber], [field]: value },
    }));
  };

  const saveTracking = async (orderNumber) => {
    setError("");
    setMessage("");
    setBusy(orderNumber);
    try {
      const updated = await api.patch(`/orders/${orderNumber}/tracking`, drafts[orderNumber]);
      setOrders((current) => current.map((order) =>
        order.orderNumber === orderNumber ? { ...order, ...updated } : order
      ));
      setMessage(`Tracking updated for ${orderNumber}.`);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy("");
    }
  };

  return (
    <div className="admin-orders-page">
      <section className="admin-orders-section">
        <div className="cart-header">
          <span className="eyebrow">STORE MANAGEMENT</span>
          <h1>Update Order Tracking</h1>
          <p>Set the order status, expected delivery date, and latest location update.</p>
        </div>

        {error && <div className="form-error">{error}</div>}
        {message && <div className="form-success">{message}</div>}

        {loading ? (
          <div className="cart-empty"><h2>Loading orders…</h2></div>
        ) : orders.length === 0 ? (
          <div className="cart-empty"><h2>No orders yet</h2></div>
        ) : (
          <div className="admin-order-list">
            {orders.map((order) => {
              const draft = drafts[order.orderNumber];
              return (
                <article className="admin-order-card" key={order.orderNumber}>
                  <div className="admin-order-summary">
                    <div>
                      <strong>{order.orderNumber}</strong>
                      <p>{order.user?.name || order.shipping?.fullName} · {order.createdAt && new Date(order.createdAt).toLocaleDateString()}</p>
                    </div>
                    <span className="order-badge">{order.payment?.status || "pending"}</span>
                  </div>

                  <div className="admin-tracking-fields">
                    <label>
                      Order status
                      <select
                        value={draft?.orderStatus || "pending"}
                        onChange={(event) => updateDraft(order.orderNumber, "orderStatus", event.target.value)}
                      >
                        {ORDER_STATUSES.map((status) => (
                          <option key={status} value={status}>{status.replace("_", " ")}</option>
                        ))}
                      </select>
                    </label>

                    <label>
                      Estimated delivery
                      <input
                        type="date"
                        value={draft?.estimatedDeliveryAt || ""}
                        onChange={(event) => updateDraft(order.orderNumber, "estimatedDeliveryAt", event.target.value)}
                      />
                    </label>

                    <label>
                      Current location
                      <input
                        value={draft?.trackingLocation || ""}
                        maxLength={120}
                        placeholder="e.g. Dhangadhi sorting center"
                        onChange={(event) => updateDraft(order.orderNumber, "trackingLocation", event.target.value)}
                      />
                    </label>

                    <label className="admin-tracking-note">
                      Update note
                      <textarea
                        value={draft?.trackingNote || ""}
                        maxLength={300}
                        rows={2}
                        placeholder="e.g. Parcel is out for delivery"
                        onChange={(event) => updateDraft(order.orderNumber, "trackingNote", event.target.value)}
                      />
                    </label>
                  </div>

                  <button
                    className="settings-save-btn"
                    disabled={busy === order.orderNumber}
                    onClick={() => saveTracking(order.orderNumber)}
                  >
                    {busy === order.orderNumber ? "Saving..." : "Save tracking update"}
                  </button>
                </article>
              );
            })}
          </div>
        )}

        <button className="settings-back-btn" onClick={() => setPage("dashboard")}>
          ← Back to dashboard
        </button>
      </section>
      <Footer setPage={setPage} />
    </div>
  );
}

export default AdminOrders;

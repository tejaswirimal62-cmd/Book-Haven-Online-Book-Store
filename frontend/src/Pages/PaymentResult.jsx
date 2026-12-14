import { useEffect, useRef, useState } from "react";
import { api } from "../api.js";

function PaymentResult({ setPage, result, clearCart, authReady, user }) {
  const [order, setOrder] = useState(null);
  const [status, setStatus] = useState(result?.status || "failed");
  const cleared = useRef(false);

  // The server is the source of truth, so confirm the real order state (needs the session to be restored first).
  useEffect(() => {
    if (!authReady || !user || !result?.order) return;
    let tries = 0;

    const check = () =>
      api
        .get(`/orders/${result.order}`)
        .then((o) => {
          setOrder(o);
          if (o.paymentStatus === "paid") setStatus("success");
          else if (o.paymentStatus === "failed") setStatus("failed");
          else {
            setStatus("pending"); // never show "success" unless the server says paid
            if (tries++ < 5) setTimeout(check, 3000);
          }
        })
        .catch(() => {});

    check();
  }, [authReady, user, result]);

  useEffect(() => {
    if (status === "success" && !cleared.current) {
      cleared.current = true;
      clearCart();
    }
  }, [status, clearCart]);

  return (
    <div className="cart-page">
      {status === "success" && (
        <section className="cart-empty cart-success">
          <div className="cart-icon">✓</div>
          <h2>Order Placed — Thank You!</h2>
          <p>
            Your payment was received and your order is confirmed.
            {order ? <> Order number: <strong>{order.orderNumber}</strong>.</> : null} We'll send you a message shortly.
          </p>
          <button onClick={() => setPage("books")}>Keep Browsing →</button>
        </section>
      )}

      {status === "pending" && (
        <section className="cart-empty">
          <div className="cart-icon">⏳</div>
          <h2>Confirming Your Payment…</h2>
          <p>
            We're waiting for the payment provider to confirm. This usually takes a moment — you can check
            "My Orders" in a minute.
          </p>
          <button onClick={() => setPage("orders")}>My Orders →</button>
        </section>
      )}

      {status !== "success" && status !== "pending" && (
        <section className="cart-empty">
          <div className="cart-icon">🛒</div>
          <h2>Payment Not Completed</h2>
          <p>
            Your payment didn't go through, and you haven't been charged for this attempt. Your cart is still saved —
            you can try again or pick another payment method.
          </p>
          <button onClick={() => setPage("checkout")}>Try Again →</button>
        </section>
      )}
    </div>
  );
}

export default PaymentResult;

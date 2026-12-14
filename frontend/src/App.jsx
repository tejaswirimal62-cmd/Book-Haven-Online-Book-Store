import { useState, useEffect, useCallback, useRef } from "react";

import Navbar from "./components/Navbar";

import Home from "./Pages/Home";
import About from "./Pages/About";
import Books from "./Pages/Books";
import BookDetails from "./Pages/BookDetails";
import Contact from "./Pages/Contact";
import Login from "./Pages/Login";
import Register from "./Pages/Register";
import Wishlist from "./Pages/Wishlist";
import Cart from "./Pages/Cart";
import Checkout from "./Pages/Checkout";
import Orders from "./Pages/Orders";
import PaymentResult from "./Pages/PaymentResult";
import Dashboard from "./Pages/Dashboard";
import AccountSettings from "./Pages/AccountSettings";
import AdminOrders from "./Pages/AdminOrders";

import { api, tokenStore } from "./api";

const load = (key, fallback) => {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
};

const save = (key, value) => {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* storage blocked – ignore */
  }
};

// The payment gateways send the customer back to /?page=payment-result&order=…&status=…
const returnParams = new URLSearchParams(window.location.search);
const cameBackFromGateway = returnParams.get("page") === "payment-result";

function App() {
  const [page, setPage] = useState(cameBackFromGateway ? "payment-result" : "home");
  const [paymentResult] = useState(
    cameBackFromGateway
      ? { order: returnParams.get("order") || "", status: returnParams.get("status") || "failed" }
      : null
  );
  const [cart, setCart] = useState(() => load("bh_cart", []));
  const [wishlist, setWishlist] = useState([]);
  const [user, setUser] = useState(null);
  const [authReady, setAuthReady] = useState(!tokenStore.get());
  const [afterLogin, setAfterLogin] = useState("dashboard");
  const [pendingBookAction, setPendingBookAction] = useState(null);
  const [selectedBook, setSelectedBook] = useState(null);
  const [authPrompt, setAuthPrompt] = useState("");
  const wishlistSession = useRef(0);

  useEffect(() => {
    if (cameBackFromGateway) window.history.replaceState({}, "", window.location.pathname);
  }, []);

  useEffect(() => save("bh_cart", cart), [cart]);
  const syncWishlist = useCallback(async (pendingAction = null, session = wishlistSession.current) => {
    let books = await api.get("/wishlist");
    if (session !== wishlistSession.current) return;

    if (pendingAction?.type === "wishlist") {
      const exists = books.some((book) => book.id === pendingAction.book.id);
      if ((pendingAction.operation === "add" && !exists) || (pendingAction.operation === "remove" && exists)) {
        books = await api.post(`/wishlist/${pendingAction.book.id}/toggle`);
        if (session !== wishlistSession.current) return;
      }
    }
    if (session === wishlistSession.current) setWishlist(books);
  }, []);

  const addBookToCart = (book) => {
    setCart((currentCart) => {
      const existingBook = currentCart.find((item) => item.id === book.id);

      if (existingBook) {
        return currentCart.map((item) =>
          item.id === book.id ? { ...item, qty: item.qty + 1 } : item
        );
      }

      return [...currentCart, { ...book, qty: 1 }];
    });
  };

  const toggleWishlistItem = (book) => {
    const session = wishlistSession.current;
    setWishlist((currentWishlist) => {
      const exists = currentWishlist.some((item) => item.id === book.id);
      return exists
        ? currentWishlist.filter((item) => item.id !== book.id)
        : [...currentWishlist, book];
    });
    api.post(`/wishlist/${book.id}/toggle`)
      .then((books) => {
        if (session === wishlistSession.current) setWishlist(books);
      })
      .catch((err) => {
        if (session !== wishlistSession.current) return;
        console.error("Wishlist update failed:", err);
        syncWishlist(null, session).catch((syncError) => console.error("Wishlist refresh failed:", syncError));
      });
  };

  // Restore session on page load.
  useEffect(() => {
    if (!tokenStore.get()) return;
    const session = ++wishlistSession.current;
    api
      .get("/auth/me")
      .then(({ user: u }) => {
        if (session !== wishlistSession.current) return;
        setUser(u);
        return syncWishlist(null, session);
      })
      .catch((err) => {
        if (session !== wishlistSession.current) return;
        if (err.status === 401) tokenStore.clear();
        else console.error("Account or wishlist restore failed:", err);
      })
      .finally(() => {
        if (session === wishlistSession.current) setAuthReady(true);
      });
  }, [syncWishlist]);

  const handleAuth = ({ token, user: u }) => {
    const session = ++wishlistSession.current;
    tokenStore.set(token);
    setUser(u);
    setWishlist([]);
    if (pendingBookAction?.type === "cart") {
      addBookToCart(pendingBookAction.book);
    }

    syncWishlist(pendingBookAction, session).catch((err) => console.error("Wishlist load failed:", err));
    setPendingBookAction(null);
    setAuthPrompt("");
  };

  const logout = () => {
    wishlistSession.current += 1;
    tokenStore.clear();
    setUser(null);
    setWishlist([]);
    setPage("home");
  };

  const goTo = (target) => {
    if (target !== "login" && target !== "register") {
      setPendingBookAction(null);
      setAuthPrompt("");
    }
    if (["books", "checkout", "orders", "dashboard", "settings", "admin-orders"].includes(target) && !user) {
      setAfterLogin(target === "dashboard" || target === "settings" ? "dashboard" : target);
      if (target === "books") {
        setAuthPrompt("Please log in or create an account to browse books.");
      }
      setPage("login");
      return;
    }
    setPage(target);
  };

  const addToCart = (book) => {
    if (!user) {
      setPendingBookAction({ type: "cart", book });
      setAuthPrompt("Please log in or create an account to add books to your cart.");
      setAfterLogin("cart");
      setPage("login");
      return;
    }
    addBookToCart(book);
    setPage("cart");
  };

  const addToWishlist = (book) => {
    if (!user) {
      const exists = wishlist.some((item) => item.id === book.id);
      setPendingBookAction({ type: "wishlist", book, operation: exists ? "remove" : "add" });
      setAuthPrompt("Please log in or create an account to save books to your wishlist.");
      setAfterLogin("wishlist");
      setPage("login");
      return;
    }
    toggleWishlistItem(book);
    setPage("wishlist");
  };

  const setAuthPage = (target) => {
    if (target !== "login" && target !== "register") {
      setPendingBookAction(null);
      setAuthPrompt("");
    }
    setPage(target);
  };

  return (
    <div className="app">
      <Navbar
        setPage={goTo}
        cartCount={cart.reduce((sum, item) => sum + item.qty, 0)}
        wishlistCount={wishlist.length}
        user={user}
        onLogout={logout}
      />

      {page === "home" && <Home setPage={goTo} />}

      {page === "about" && <About setPage={setPage} />}

      {page === "books" && (
        <Books
          setPage={setPage}
          addToCart={addToCart}
          addToWishlist={addToWishlist}
          onViewBook={(book) => {
            setSelectedBook(book);
            setPage("book-details");
          }}
          wishlist={wishlist}
        />
      )}

      {page === "wishlist" && (
        <Wishlist
          setPage={setPage}
          wishlist={wishlist}
          addToWishlist={addToWishlist}
          addToCart={addToCart}
          onViewBook={(book) => {
            setSelectedBook(book);
            setPage("book-details");
          }}
        />
      )}

      {page === "book-details" && selectedBook && (
        <BookDetails
          book={selectedBook}
          setPage={setPage}
          addToCart={addToCart}
          addToWishlist={addToWishlist}
          isWishlisted={wishlist.some((item) => item.id === selectedBook.id)}
        />
      )}

      {page === "cart" && (
        <Cart
          setPage={goTo}
          cart={cart}
          setCart={setCart}
        />
      )}

      {page === "checkout" && (
        <Checkout
          setPage={setPage}
          cart={cart}
          clearCart={() => setCart([])}
          user={user}
        />
      )}

      {page === "orders" && <Orders setPage={setPage} authReady={authReady} user={user} />}

      {page === "admin-orders" && user?.role === "admin" && (
        <AdminOrders setPage={goTo} />
      )}

      {page === "payment-result" && (
        <PaymentResult
          setPage={setPage}
          result={paymentResult}
          clearCart={() => setCart([])}
          authReady={authReady}
          user={user}
        />
      )}

      {page === "contact" && <Contact setPage={setPage} />}

      {page === "dashboard" && (
        <Dashboard
          setPage={goTo}
          user={user}
          wishlistCount={wishlist.length}
          onLogout={logout}
        />
      )}

      {page === "settings" && (
        <AccountSettings setPage={goTo} user={user} onUserUpdate={setUser} />
      )}

      {page === "login" && (
        <Login setPage={setAuthPage} onAuth={handleAuth} redirectTo={afterLogin} authPrompt={authPrompt} />
      )}

      {page === "register" && (
        <Register setPage={setAuthPage} onAuth={handleAuth} redirectTo={afterLogin} authPrompt={authPrompt} />
      )}
    </div>
  );
}

export default App;


import { useEffect, useRef, useState } from "react";

function Navbar({ setPage, cartCount = 0, wishlistCount = 0, user = null, onLogout }) {
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const accountMenuRef = useRef(null);

  useEffect(() => {
    if (!accountMenuOpen) return undefined;

    const closeOnOutsideClick = (event) => {
      if (!accountMenuRef.current?.contains(event.target)) setAccountMenuOpen(false);
    };
    const closeOnEscape = (event) => {
      if (event.key === "Escape") setAccountMenuOpen(false);
    };

    document.addEventListener("pointerdown", closeOnOutsideClick);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("pointerdown", closeOnOutsideClick);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [accountMenuOpen]);

  const navigateAccount = (target) => {
    setAccountMenuOpen(false);
    setPage(target);
  };

  const logout = () => {
    setAccountMenuOpen(false);
    onLogout();
  };

  return (
    <nav className="navbar">
      <button className="navbar-logo" onClick={() => setPage("home")}>
        📖 Book Haven
      </button>

      <div className="nav-links">
        <button onClick={() => setPage("home")}>Home</button>
        <button onClick={() => setPage("books")}>Books</button>
        <button onClick={() => setPage("about")}>About</button>
        <button className="nav-wishlist" onClick={() => setPage("wishlist")}>
          Wishlist
          {wishlistCount > 0 && <span className="nav-badge">{wishlistCount}</span>}
        </button>
        <button onClick={() => setPage("contact")}>Contact</button>
      </div>

      <div className="nav-actions">
        {user ? (
          <div className="account-menu" ref={accountMenuRef}>
            <button
              className="account-menu-trigger"
              aria-haspopup="menu"
              aria-expanded={accountMenuOpen}
              onClick={() => setAccountMenuOpen((open) => !open)}
            >
              {user.name || "Account"} <span aria-hidden="true">▾</span>
            </button>
            {accountMenuOpen && (
              <div className="account-menu-dropdown" role="menu">
                <button role="menuitem" onClick={() => navigateAccount("dashboard")}>Dashboard</button>
                <button role="menuitem" onClick={() => navigateAccount("orders")}>My Orders</button>
                <button role="menuitem" onClick={() => navigateAccount("wishlist")}>Wishlist</button>
                <button role="menuitem" onClick={() => navigateAccount("settings")}>Settings</button>
                {user.role === "admin" && (
                  <button role="menuitem" onClick={() => navigateAccount("admin-orders")}>Manage Orders</button>
                )}
                <button role="menuitem" className="account-menu-logout" onClick={logout}>Logout</button>
              </div>
            )}
          </div>
        ) : (
          <>
            <button className="login-nav" onClick={() => setPage("login")}>Login</button>
            <button className="register-nav" onClick={() => setPage("register")}>Join Us</button>
          </>
        )}
        <button className="cart-nav" onClick={() => setPage("cart")} aria-label="Open cart">
          🛒
          {cartCount > 0 && <span className="nav-badge cart-badge">{cartCount}</span>}
        </button>
      </div>
    </nav>
  );
}

export default Navbar;

import Footer from "../components/Footer.jsx";

function Dashboard({ setPage, user, wishlistCount, onLogout }) {
  return (
    <div className="dashboard-page">
      <section className="dashboard-section">
        <div className="dashboard-heading">
          <div>
            <span className="eyebrow">YOUR ACCOUNT</span>
            <h1>Welcome, {user?.name || "Reader"}!</h1>
            <p>{user?.email}</p>
          </div>
          <button className="dashboard-logout" onClick={onLogout}>
            Log out
          </button>
        </div>

        <div className="dashboard-grid">
          <button className="dashboard-card" onClick={() => setPage("orders")}>
            <span className="dashboard-card-icon">📦</span>
            <span>
              <strong>My Orders</strong>
              <small>View and track your purchases.</small>
            </span>
            <span className="dashboard-card-arrow" aria-hidden="true">→</span>
          </button>

          <button className="dashboard-card" onClick={() => setPage("wishlist")}>
            <span className="dashboard-card-icon">♡</span>
            <span>
              <strong>My Wishlist</strong>
              <small>{wishlistCount} saved {wishlistCount === 1 ? "book" : "books"}.</small>
            </span>
            <span className="dashboard-card-arrow" aria-hidden="true">→</span>
          </button>

          <button className="dashboard-card" onClick={() => setPage("books")}>
            <span className="dashboard-card-icon">📚</span>
            <span>
              <strong>Browse Books</strong>
              <small>Find your next favorite read.</small>
            </span>
            <span className="dashboard-card-arrow" aria-hidden="true">→</span>
          </button>

          <button className="dashboard-card" onClick={() => setPage("settings")}>
            <span className="dashboard-card-icon">⚙</span>
            <span>
              <strong>Settings</strong>
              <small>Manage your account preferences.</small>
            </span>
            <span className="dashboard-card-arrow" aria-hidden="true">→</span>
          </button>

          {user?.role === "admin" && (
            <button className="dashboard-card" onClick={() => setPage("admin-orders")}>
              <span className="dashboard-card-icon">🚚</span>
              <span>
                <strong>Manage Orders</strong>
                <small>Update delivery status and tracking.</small>
              </span>
              <span className="dashboard-card-arrow" aria-hidden="true">→</span>
            </button>
          )}
        </div>
      </section>

      <Footer setPage={setPage} />
    </div>
  );
}

export default Dashboard;

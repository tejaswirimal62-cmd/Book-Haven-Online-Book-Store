
function InstagramIcon() {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.8">
      <rect x="3" y="3" width="18" height="18" rx="5" />
      <circle cx="12" cy="12" r="4.2" />
      <circle cx="17.2" cy="6.8" r="1.1" fill="currentColor" stroke="none" />
    </svg>
  );
}

function TikTokIcon() {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor">
      <path d="M16.6 3c.3 1.9 1.5 3.4 3.4 3.7v2.6c-1.2 0-2.4-.4-3.4-1.1v6.1c0 3.1-2.5 5.5-5.6 5.5S5.4 17.4 5.4 14.3c0-3 2.4-5.5 5.4-5.5.3 0 .6 0 .9.07v2.7a2.9 2.9 0 0 0-.9-.14 2.9 2.9 0 1 0 0 5.8c1.6 0 2.95-1.2 2.95-2.9V3z" />
    </svg>
  );
}

function Footer({ setPage }) {
  return (
    <footer className="footer">
      <div className="footer-content">
        <div className="footer-brand">
          <h2>Book Haven</h2>
          <p>An independent shop for readers who like their shelves a little crowded.</p>

          <div className="footer-location">
            <span className="footer-location-icon">📍</span>
            <span>Dhangadhi, Kailali, Nepal</span>
          </div>

          <div className="footer-social">
            <a
              className="social-icon-btn"
              href="https://instagram.com/bookhaven"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Book Haven on Instagram"
              title="Follow us on Instagram"
            >
              <InstagramIcon />
            </a>

            <a
              className="social-icon-btn"
              href="https://tiktok.com/@bookhaven"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Book Haven on TikTok"
              title="Follow us on TikTok"
            >
              <TikTokIcon />
            </a>
          </div>
        </div>

        <div className="footer-column">
          <h3>Explore</h3>
          <button onClick={() => setPage("books")}>All books</button>
          <button onClick={() => setPage("wishlist")}>Wishlist</button>
          <button onClick={() => setPage("about")}>About us</button>
        </div>

        <div className="footer-column">
          <h3>Account</h3>
          <button onClick={() => setPage("login")}>Login</button>
          <button onClick={() => setPage("register")}>Register</button>
          <button onClick={() => setPage("contact")}>Contact</button>
        </div>
      </div>

      <div className="footer-bottom">
        <p>© 2026 Book Haven. Your next favorite story starts here. 📖</p>
      </div>
    </footer>
  );
}

export default Footer;

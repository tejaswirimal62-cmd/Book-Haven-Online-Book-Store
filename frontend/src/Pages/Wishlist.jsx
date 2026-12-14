import BookCard from "../components/BookCard.jsx";
import Footer from "../components/Footer.jsx";

function Wishlist({ setPage, wishlist, addToWishlist, addToCart, onViewBook }) {
  return (
    <div className="wishlist-page">
      <section className="wishlist-section">
        <div className="wishlist-header">
          <span className="eyebrow">SAVED FOR LATER</span>
          <h1>Your Wishlist</h1>
          <p>Save your favorite books and come back whenever you are ready to read.</p>
        </div>

        {wishlist.length === 0 ? (
          <div className="wishlist-empty">
            <div className="wishlist-empty-icon">♡</div>
            <h3>Your wishlist is empty</h3>
            <p>Tap the heart on any book to save it here for later.</p>
            <button onClick={() => setPage("books")}>Browse the Shelves →</button>
          </div>
        ) : (
          <>
            <div className="wishlist-title">
              <h2>Saved Books</h2>
              <span>{wishlist.length} {wishlist.length === 1 ? "Book" : "Books"}</span>
            </div>

            <div className="wishlist-grid">
              {wishlist.map((book) => (
                <div className="wishlist-card" key={book.id}>
                  <BookCard
                    book={book}
                    addToCart={addToCart}
                    addToWishlist={addToWishlist}
                    onViewDetails={onViewBook}
                    isWishlisted={true}
                  />
                </div>
              ))}
            </div>
          </>
        )}

        <div className="wishlist-back">
          <button onClick={() => setPage("home")}>← Back to Home</button>
        </div>
      </section>

      <Footer setPage={setPage} />
    </div>
  );
}

export default Wishlist;

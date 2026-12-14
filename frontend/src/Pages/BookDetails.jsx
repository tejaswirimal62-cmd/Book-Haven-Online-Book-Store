import { useState } from "react";
import Footer from "../components/Footer.jsx";

function BookDetails({ book, setPage, addToCart, addToWishlist, isWishlisted }) {
  const [coverFailed, setCoverFailed] = useState(false);

  return (
    <div className="books-page book-details-page">
      <section>
        <button className="book-details-back" onClick={() => setPage("books")}>
          ← Back to Books
        </button>

        <article className="book-detail-layout">
          <div className="book-detail-cover">
            {book.cover && !coverFailed ? (
              <img
                src={book.cover}
                alt={`${book.title} cover`}
                onError={() => setCoverFailed(true)}
              />
            ) : (
              <span aria-hidden="true">📖</span>
            )}
          </div>

          <div className="book-detail-info">
            <span className="eyebrow">{book.genre}</span>
            <h1>{book.title}</h1>
            <p className="book-detail-author">by {book.author}</p>
            <div className="book-detail-rating">⭐ {book.rating} / 5</div>
            <h2>About this book</h2>
            <p className="book-detail-description">
              {book.description || "A little more about this book will be available soon."}
            </p>
            <h2>Moral / Key Takeaway</h2>
            <p className="book-detail-moral">
              {book.moral || "The key takeaway for this book will be available soon."}
            </p>
            <div className="book-detail-purchase">
              <strong>Rs. {book.price}</strong>
              <button onClick={() => addToCart(book)}>Add to Cart</button>
              <button
                className="book-detail-wishlist"
                onClick={() => addToWishlist(book)}
              >
                {isWishlisted ? "♥ Saved to Wishlist" : "♡ Add to Wishlist"}
              </button>
            </div>
          </div>
        </article>
      </section>

      <Footer setPage={setPage} />
    </div>
  );
}

export default BookDetails;

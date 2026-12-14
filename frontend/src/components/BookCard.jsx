import { useState } from "react";

function BookCard({ book, addToCart, addToWishlist, onViewDetails, isWishlisted = false }) {
  const [coverFailed, setCoverFailed] = useState(false);
  const showCover = book.cover && !coverFailed;

  return (
    <div className="book-card">
      <div className="book-cover">
        {addToWishlist && (
          <button
            className={isWishlisted ? "wishlist-heart active" : "wishlist-heart"}
            onClick={() => addToWishlist(book)}
            title={isWishlisted ? "Remove from wishlist" : "Save to wishlist"}
            aria-label={isWishlisted ? "Remove from wishlist" : "Save to wishlist"}
          >
            {isWishlisted ? "♥" : "♡"}
          </button>
        )}

        {showCover ? (
          <img
            className="book-cover-img"
            src={book.cover}
            alt={`${book.title} cover`}
            loading="lazy"
            onError={() => setCoverFailed(true)}
          />
        ) : (
          <span className="book-icon">📖</span>
        )}
      </div>

      <div className="book-info">
        <h3>{book.title}</h3>
        <p>{book.author}</p>
        <span className="book-genre">{book.genre}</span>

        <div className="book-bottom">
          <strong>Rs. {book.price}</strong>
          <span>⭐ {book.rating}</span>
        </div>

        {onViewDetails && (
          <button className="book-details-btn" onClick={() => onViewDetails(book)}>
            View Details
          </button>
        )}

        {addToCart && (
          <button className="add-cart-btn" onClick={() => addToCart(book)}>
            Add to Cart
          </button>
        )}
      </div>
    </div>
  );
}

export default BookCard;

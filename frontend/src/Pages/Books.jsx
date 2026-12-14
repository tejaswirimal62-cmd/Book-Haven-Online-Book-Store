import { useEffect, useMemo, useState } from "react";
import { genres } from "../data/genres.js";
import { api } from "../api.js";
import BookCard from "../components/BookCard.jsx";
import Footer from "../components/Footer.jsx";

function Books({ setPage, addToCart, addToWishlist, onViewBook, wishlist = [] }) {
  const [genre, setGenre] = useState("All");
  const [query, setQuery] = useState("");
  const [books, setBooks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  useEffect(() => {
    api
      .get("/books")
      .then(setBooks)
      .catch((err) => setLoadError(err.message))
      .finally(() => setLoading(false));
  }, []);

  const filteredBooks = useMemo(() => {
    const searchText = query.trim().toLowerCase();

    return books.filter((book) => {
      const matchesGenre = genre === "All" || book.genre === genre;
      const matchesSearch =
        searchText === "" ||
        book.title.toLowerCase().includes(searchText) ||
        book.author.toLowerCase().includes(searchText);

      return matchesGenre && matchesSearch;
    });
  }, [books, genre, query]);

  return (
    <div className="books-page">
      <section>
        <div className="books-header">
          <div>
            <span className="eyebrow">THE FULL CATALOG</span>
            <h1>
              {filteredBooks.length} {filteredBooks.length === 1 ? "Book" : "Books"} on the Shelf
            </h1>
            <p>Discover inspiring stories, timeless classics, exciting adventures and more.</p>
          </div>

          <input
            className="search-input"
            type="text"
            placeholder="Search by title or author..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>

        <div className="filters">
          {genres.map((g) => (
            <button
              key={g}
              className={genre === g ? "filter-chip active" : "filter-chip"}
              onClick={() => setGenre(g)}
            >
              {g}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="empty-state">
            <div className="empty-icon">📚</div>
            <h3>Loading the shelves…</h3>
          </div>
        ) : loadError ? (
          <div className="empty-state">
            <div className="empty-icon">📚</div>
            <h3>We couldn't load the books</h3>
            <p>{loadError}</p>
          </div>
        ) : filteredBooks.length === 0 ? (
          <div className="empty-state">
            <div className="empty-icon">📚</div>
            <h3>No books match your search</h3>
            <p>Try a different title, author or genre.</p>
          </div>
        ) : (
          <div className="book-grid">
            {filteredBooks.map((book) => (
              <BookCard
                key={book.id}
                book={book}
                addToCart={addToCart}
                addToWishlist={addToWishlist}
                onViewDetails={onViewBook}
                isWishlisted={wishlist.some((item) => item.id === book.id)}
              />
            ))}
          </div>
        )}

        <div className="books-back">
          <button onClick={() => setPage("home")}>← Back to Home</button>
        </div>
      </section>

      <Footer setPage={setPage} />
    </div>
  );
}

export default Books;

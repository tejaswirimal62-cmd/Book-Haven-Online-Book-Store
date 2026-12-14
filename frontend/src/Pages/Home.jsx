import Footer from "../components/Footer.jsx";

function Home({ setPage }) {
  return (
    <div className="home-page">

      <section className="hero">

        <div className="hero-content">

          <span className="hero-tag">
            ✦ WELCOME TO BOOKHAVEN
          </span>

          <h1>
            Discover Your
            <br />
            <span>Next Favorite Book</span>
          </h1>

          <p>
            Explore inspiring stories, timeless classics and exciting
            adventures. Find a book that feels perfect for you.
          </p>


       
          <div className="hero-buttons">

      
            <button
              className="primary-btn"
              onClick={() => setPage("books")}
            >
              Browse Books →
            </button>


            <button
              className="secondary-btn"
              onClick={() => setPage("register")}
            >
              Join Us
            </button>

          </div>


          <div className="hero-info">

            <div>
              <strong>100+</strong>
              <span>Books</span>
            </div>

            <div>
              <strong>50+</strong>
              <span>Categories</span>
            </div>

            <div>
              <strong>4.8★</strong>
              <span>Rating</span>
            </div>

          </div>

        </div>


        <div className="hero-image-area">

          <div className="image-circle"></div>


          <div className="image-card">

            <img
              src="/image.png"
              alt="Book Haven"
            />

          </div>


         

        </div>

      </section>


      <section className="why-section">


        <div className="section-heading">

          <span>
            WHY BOOKHAVEN?
          </span>

          <h2>
            More Than Just
            <br />
            <b>A Bookstore</b>
          </h2>

          <p>
            Everything you need to discover, save and enjoy
            your favorite books in one place.
          </p>

        </div>


        <div className="feature-grid">


  
          <div className="feature-card">

            <div className="feature-icon">
              📚
            </div>

            <h3>
              Huge Book Collection
            </h3>

            <p>
              Explore a wide collection of fiction, fantasy,
              adventure, classics and self-help books.
            </p>


            <button
              onClick={() => setPage("books")}
            >
              Explore Books →
            </button>

          </div>

          <div className="feature-card">

            <div className="feature-icon">
              ⭐
            </div>

            <h3>
              Carefully Selected
            </h3>

            <p>
              Discover popular and highly-rated books selected
              for an enjoyable reading experience.
            </p>

            <div className="feature-link">
              Quality First ✦
            </div>

          </div>


          <div className="feature-card">

            <div className="feature-icon">
              ❤️
            </div>

            <h3>
              Made for Book Lovers
            </h3>

            <p>
              Save your favorite books, manage your wishlist
              and easily add books to your cart.
            </p>

     
            <button
              onClick={() => setPage("register")}
            >
              Join Our Community →
            </button>

          </div>

        </div>

      </section>

      <Footer setPage={setPage} />

    </div>
  );
}

export default Home;
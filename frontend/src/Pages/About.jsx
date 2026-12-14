import Footer from "../components/Footer.jsx";

function About({ setPage }) {
  return (
    <div className="about-page">

      <section className="about-hero">

        {/* LEFT CONTENT */}
        <div className="about-content">

          <span className="eyebrow">
            SINCE THE FIRST SHELF
          </span>

          <h1>
            We started BookHaven because
            our own shelves ran out of room.
          </h1>

          <p>
            BookHaven began as a stack of paperbacks traded between
            three friends who couldn't stop buying books faster than
            they could read them.
          </p>

          <p>
            What started as a shared list of recommendations grew into
            a bookstore and eventually into this online book community.
          </p>

          <p>
            We still choose books carefully. No complicated algorithms,
            no unnecessary recommendations — just books we believe
            are worth reading and sharing.
          </p>

        </div>


     
        <div className="about-image">

          <img
            src="https://commons.wikimedia.org/wiki/Special:FilePath/Interior%20of%20Daunt%20Books.jpg"
            alt="Inside the Book Haven shop"
          />

        </div>

      </section>


     
      <section className="about-values">

        <div className="section-heading">

          <span>
            WHAT WE STAND FOR
          </span>

          <h2>
            Three Things That
            <br />
            <b>Haven't Changed</b>
          </h2>

          <p>
            Our goal is simple: make discovering good books
            enjoyable, personal and meaningful.
          </p>

        </div>


        <div className="value-grid">

      
          <div className="value-card">

            <div className="value-icon">
              📚
            </div>

            <h3>
              Hand-Picked, Always
            </h3>

            <p>
              Every book is carefully selected so readers can
              discover stories that are truly worth their time.
            </p>

          </div>


          <div className="value-card">

            <div className="value-icon">
              🌿
            </div>

            <h3>
              Independent, On Purpose
            </h3>

            <p>
              Our recommendations are made with readers in mind,
              helping you find books without unnecessary distractions.
            </p>

          </div>


        
          <div className="value-card">

            <div className="value-icon">
              ❤️
            </div>

            <h3>
              Built for Re-Reading
            </h3>

            <p>
              We love books that stay with you long after the final
              page and deserve another read.
            </p>

          </div>

        </div>


        
        <div className="about-button">

          <button
            onClick={() => setPage("home")}
          >
            ← Back to Home
          </button>

        </div>

      </section>


      <Footer setPage={setPage} />

    </div>
  );
}

export default About;

import { useState } from "react";
import { api } from "../api.js";

function Contact({ setPage }) {

  const [form, setForm] = useState({
    name: "",
    email: "",
    message: ""
  });

  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");


  const handleChange = (e) => {
    setForm({
      ...form,
      [e.target.name]: e.target.value
    });

    setSent(false);
  };


  const handleSubmit = async (e) => {

    e.preventDefault();

    setError("");

    try {
      await api.post("/contact", form);

      setSent(true);

      setForm({
        name: "",
        email: "",
        message: ""
      });
    } catch (err) {
      setError(err.message);
    }

  };


  return (

    <div className="contact-page">


      <section className="contact-section">


        <div className="contact-heading">

          <span className="eyebrow">
            WE READ EVERYTHING
          </span>

          <h1>
            Get in Touch
          </h1>

          <p>
            Have a question, suggestion, or just want to
            talk about books? We'd love to hear from you.
          </p>

        </div>


        <div className="contact-layout">

          <div className="contact-info">

            <div className="info-row">

              <div className="contact-icon">
                📍
              </div>

              <div>

                <h3>
                  Visit the shop
                </h3>

                <p>
                  Dhangadhi, Kailali, Nepal
                </p>

              </div>

            </div>


            <div className="info-row">

              <div className="contact-icon">
                ✉️
              </div>

              <div>

                <h3>
                  Email us
                </h3>

                <p>
                  hello@bookhaven.com
                </p>

              </div>

            </div>




            <div className="info-row">

              <div className="contact-icon">
                📞
              </div>

              <div>

                <h3>
                  Call the counter
                </h3>

                <p>
                  9848XXXXXX
                </p>

                <small>
                  10am – 7pm daily
                </small>

              </div>

            </div>


          </div>


  
          <div className="contact-form-card">


    {error && (

              <div className="form-error">

                {error}

              </div>

            )}

    {sent && (

              <div className="form-success">

                Thanks — your message has been sent.
                We'll write back soon.

              </div>

            )}


            <form onSubmit={handleSubmit}>


        
              <div className="form-field">

                <label htmlFor="name">
                  Name
                </label>

                <input
                  id="name"
                  name="name"
                  type="text"
                  required
                  value={form.name}
                  onChange={handleChange}
                  placeholder="Your name"
                />

              </div>


   

              <div className="form-field">

                <label htmlFor="email">
                  Email
                </label>

                <input
                  id="email"
                  name="email"
                  type="email"
                  required
                  value={form.email}
                  onChange={handleChange}
                  placeholder="you@example.com"
                />

              </div>


      

              <div className="form-field">

                <label htmlFor="message">
                  Message
                </label>

                <textarea
                  id="message"
                  name="message"
                  rows="5"
                  required
                  value={form.message}
                  onChange={handleChange}
                  placeholder="What's on your mind?"
                />

              </div>


  

              <button
                type="submit"
                className="contact-submit"
              >
                Send Message →
              </button>

            </form>

          </div>

        </div>



        <div className="contact-map">


          <div className="map-heading">

            <span className="eyebrow">
              FIND US
            </span>

            <h2>
              Visit Book Haven
            </h2>

            <p>
              Dhangadhi, Kailali, Nepal
            </p>

          </div>


          <iframe
            title="Book Haven Location"
            src="https://www.google.com/maps?q=Dhangadhi,Kailali,Nepal&output=embed"
            width="100%"
            height="400"
            style={{
              border: 0,
              borderRadius: "14px"
            }}
            loading="lazy"
            allowFullScreen
          ></iframe>

        </div>


   

        <div className="contact-back">

          <button
            onClick={() => setPage("home")}
          >
            ← Back to Home
          </button>

        </div>


      </section>

    </div>

  );
}


export default Contact;
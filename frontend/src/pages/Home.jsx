import "../App.css";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

function App() {
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    const closeOnEscape = (event) => {
      if (event.key === "Escape") setMenuOpen(false);
    };

    const closeOnDesktop = () => {
      if (window.innerWidth > 900) setMenuOpen(false);
    };

    window.addEventListener("keydown", closeOnEscape);
    window.addEventListener("resize", closeOnDesktop);

    return () => {
      window.removeEventListener("keydown", closeOnEscape);
      window.removeEventListener("resize", closeOnDesktop);
    };
  }, []);

  const closeMenu = () => setMenuOpen(false);

  return (
    <div className="app">
      {/* Navigation */}
      <nav className="navbar">
        <h2 className="logo">
          ELEVANTA<span>.</span>
        </h2>

        <div className="nav-links">
          <a href="#home">Home</a>
          <a href="#about">About</a>
          <a href="#features">Features</a>
          <a href="#companies">Companies</a>
          <a href="#contact">Contact</a>
        </div>

        <div className="nav-buttons">
          <Link to="/student-login" className="login-btn">
            Student Login
          </Link>
          <Link to="/company-login" className="primary-btn">
            Company Login
          </Link>
        </div>

        <button
          type="button"
          className={`hamburger${menuOpen ? " is-open" : ""}`}
          aria-label={menuOpen ? "Close navigation menu" : "Open navigation menu"}
          aria-expanded={menuOpen}
          aria-controls="mobile-navigation"
          onClick={() => setMenuOpen((open) => !open)}
        >
          <span aria-hidden="true">☰</span>
        </button>

        <div
          id="mobile-navigation"
          className={`mobile-dropdown${menuOpen ? " is-open" : ""}`}
          aria-hidden={!menuOpen}
        >
          <div className="mobile-dropdown-inner">
            <nav className="mobile-nav-links" aria-label="Mobile navigation">
              <a href="#home" onClick={closeMenu}>Home</a>
              <a href="#about" onClick={closeMenu}>About</a>
              <a href="#features" onClick={closeMenu}>Features</a>
              <a href="#companies" onClick={closeMenu}>Companies</a>
              <a href="#contact" onClick={closeMenu}>Contact</a>
            </nav>

            <div className="mobile-nav-buttons">
              <Link to="/student-login" className="mobile-login-btn" onClick={closeMenu}>
                Student Login
              </Link>
              <Link to="/company-login" className="mobile-company-btn" onClick={closeMenu}>
                Company Login
              </Link>
            </div>
          </div>
        </div>
      </nav>

      {/* Hero */}
      <section className="hero" id="home">
        <div className="hero-content">
          <span className="tag">YOUR CAREER, REIMAGINED</span>

          <h1>
            Elevate Your Career.
            <span> Unlock Your Potential.</span>
          </h1>

          <p>
            Discover opportunities, track your career progress, improve your
            resume and connect with companies through one intelligent platform.
          </p>

          <div className="hero-buttons">
            <Link to="/student-register" className="primary-btn">
              Get Started →
            </Link>
            <a href="#about" className="secondary-btn">
              Explore Elevanta
            </a>
          </div>
        </div>

        <div className="hero-card">
          <div className="card-top">
            <span>Career Overview</span>
            <span>✦</span>
          </div>

          <div className="stat-box">
            <h2>Resume Analysis</h2>
            <p>Section & keyword checks</p>
          </div>

          <div className="stat-box">
            <h2>Job Matching</h2>
            <p>Career Opportunities</p>
          </div>

          <div className="stat-box">
            <h2>One Platform</h2>
            <p>Your Career Journey</p>
          </div>
        </div>
      </section>

      {/* About */}
      <section className="section" id="about">
        <span className="tag">ABOUT ELEVANTA</span>
        <h2>Everything You Need to Grow Your Career</h2>
        <p>
          Elevanta connects job seekers and companies through intelligent
          recruitment, resume analysis and career development tools.
        </p>
      </section>

      {/* Features */}
      <section className="features section" id="features">
        <span className="tag">OUR FEATURES</span>
        <h2>Built for Your Career Growth</h2>

        <div className="feature-grid">
          <div className="feature-card">
            <h3>ATS Resume Tracker</h3>
            <p>Check resume sections and compare keywords with a job description.</p>
          </div>

          <div className="feature-card">
            <h3>Job Matching</h3>
            <p>Find opportunities matching your qualifications.</p>
          </div>

          <div className="feature-card">
            <h3>Career Dashboard</h3>
            <p>Track applications and recruitment progress.</p>
          </div>

          <div className="feature-card">
            <h3>Application Tracking</h3>
            <p>Keep application status and progress organized in one place.</p>
          </div>
        </div>
      </section>

      {/* Companies */}
      <section className="section companies" id="companies">
        <span className="tag">OUR NETWORK</span>
        <h2>Explore Popular Technology Companies</h2>
        <p>External company links shown for demonstration — Elevanta has no live partnership data.</p>

        <div className="company-grid">
          <a
            href="https://www.google.com"
            target="_blank"
            rel="noreferrer"
            className="company-card"
          >
            <img src="https://cdn.simpleicons.org/google/4285F4" alt="Google" />
            <h3>Google</h3>
            <span>Visit Official Website ↗</span>
          </a>

          <a
            href="https://www.microsoft.com"
            target="_blank"
            rel="noreferrer"
            className="company-card"
          >
            <img
              src="https://cdn.jsdelivr.net/npm/simple-icons@v15/icons/microsoft.svg"
              alt="Microsoft"
              onError={(e) => {
                e.currentTarget.src =
                  "https://upload.wikimedia.org/wikipedia/commons/4/44/Microsoft_logo.svg";
              }}
            />
            <h3>Microsoft</h3>
            <span>Visit Official Website ↗</span>
          </a>

          <a
            href="https://www.infosys.com"
            target="_blank"
            rel="noreferrer"
            className="company-card"
          >
            <img
              src="https://cdn.simpleicons.org/infosys/007CC3"
              alt="Infosys"
            />
            <h3>Infosys</h3>
            <span>Visit Official Website ↗</span>
          </a>

          <a
            href="https://www.tcs.com"
            target="_blank"
            rel="noreferrer"
            className="company-card"
          >
            <img src="https://cdn.simpleicons.org/tata/486AAE" alt="TCS" />
            <h3>TCS</h3>
            <span>Visit Official Website ↗</span>
          </a>
        </div>
      </section>

      {/* CTA */}
      <section className="cta" id="contact">
        <h2>Your Next Opportunity Starts Here.</h2>
        <p>Take the next step towards your career goals.</p>
        <Link to="/student-register" className="primary-btn">
          Join Elevanta →
        </Link>
      </section>

      {/* Footer */}
      <footer className="footer">
        <h2 className="logo">
          ELEVANTA<span>.</span>
        </h2>
        <p>Elevate Your Career. Unlock Your Potential.</p>

        <div className="footer-links">
          <a href="#about">About</a>
          <a href="#features">Features</a>
          <a href="#companies">Companies</a>
          <a href="#contact">Contact</a>
        </div>

        <div className="copyright">
          © {new Date().getFullYear()} Elevanta. All rights reserved.
        </div>
      </footer>
    </div>
  );
}

export default App;

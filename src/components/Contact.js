import React from 'react';

function Contact() {
  return (
    <section className="Contact">
      <div className="section-container">
        <h2>Contact</h2>
        
        <div className="section-intro">
          <p>
            Feel free to reach out with questions about my research, teaching interests, or other professional inquiries.
          </p>
        </div>

        <div className="contact-methods">
          <div className="contact-card">
            <h3>📧 Email</h3>
            <p>
              <a href="mailto:perdomojonathan5@gmail.com">perdomojonathan5@gmail.com</a>
            </p>
          </div>

          <div className="contact-card">
            <h3>🔗 LinkedIn</h3>
            <p>
              <a href="https://www.linkedin.com/in/jonperdomo/" target="_blank" rel="noopener noreferrer">
                linkedin.com/in/jonperdomo/
              </a>
            </p>
          </div>

          <div className="contact-card">
            <h3>💻 GitHub</h3>
            <p>
              <a href="https://github.com/jonperdomo" target="_blank" rel="noopener noreferrer">
                github.com/jonperdomo
              </a>
            </p>
          </div>

          <div className="contact-card">
            <h3>🎓 Google Scholar</h3>
            <p>
              <a href="https://scholar.google.com/citations?view_op=list_works&hl=en&user=CJ1ahuoAAAAJ" target="_blank" rel="noopener noreferrer">
                Google Scholar Profile
              </a>
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}

export default Contact;

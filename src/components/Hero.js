import React from 'react';

function Hero({ onNavigate }) {
  return (
    <section className="Hero">
      <div className="hero-container">
        <div className="hero-content">
          <div className="hero-text">
            <h2>Jonathan E. Perdomo, Ph.D.</h2>
            <p className="hero-tagline">
              Computational Biologist | Structural Variant Detection | Cancer Transcriptomics
            </p>
            <p className="hero-bio">
              Postdoctoral researcher at University of Pittsburgh specializing in structural variant detection, long-read sequencing analysis, and cancer transcriptomics. PhD from Drexel University with NIH F31 fellowship funding. Experience with bioinformatics tool development, grant writing, and research mentorship.
            </p>

            <div className="hero-awards">
              <h4>Honors & Recognition</h4>
              <ul>
                <li>Ruth L. Kirschstein Pre-Doctoral National Research Service Award (F31) — NIH/NHGRI (2023–2026)</li>
                <li>Young Scientist Award — NEBEC (2023)</li>
                <li>Invited Panelist, Fellowship-Writing Strategy — NHGRI (2024)</li>
                <li>IDEA Undergraduate Research Program — NSF (2013–2014)</li>
              </ul>
            </div>
            
            <div className="hero-links">
              <p>
                <a href="https://github.com/jonperdomo" target="_blank" rel="noopener noreferrer">
                  GitHub
                </a>
                {' | '}
                <a href="https://scholar.google.com/citations?view_op=list_works&hl=en&user=CJ1ahuoAAAAJ" target="_blank" rel="noopener noreferrer">
                  Google Scholar
                </a>
                {' | '}
                <a href="https://www.linkedin.com/in/jonperdomo/" target="_blank" rel="noopener noreferrer">
                  LinkedIn
                </a>
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export default Hero;

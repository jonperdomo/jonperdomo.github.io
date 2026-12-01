import React from 'react';

function GrantWriting() {
  return (
    <section className="GrantWriting">
      <div className="section-container">
        <h2>Grant Writing & Funding</h2>
        
        <div className="section-intro">
          <p>
            I have direct experience writing and securing federal funding for bioinformatics research. My background includes successful NIH fellowship funding combined with expertise in scientific writing, grant strategy, and mentoring others through the fellowship process.
          </p>
        </div>

        <div className="experience-cards">
          <div className="experience-card">
            <h3>Funded Research</h3>
            <ul className="experience-list">
              <li><strong>Ruth L. Kirschstein Pre-Doctoral National Research Service Award (F31 Diversity)</strong> — National Human Genome Research Institute, NIH (2023–2026). Funded research on improved structural variant detection and prioritization methods from long-read sequencing data. <a href="https://reporter.nih.gov/project-details/11184451" target="_blank" rel="noopener noreferrer">View award details on NIH RePORTER</a>.</li>
              <li><strong>IDEA Undergraduate Research Program</strong> — National Science Foundation (2013–2014)</li>
            </ul>
          </div>

          <div className="experience-card">
            <h3>Grant Writing & Fellowship Expertise</h3>
            <ul className="experience-list">
              <li><strong>Invited Panelist, Fellowship-Writing Strategy</strong> — NHGRI Research Training and Career Development Annual Meeting (2024). Shared experiences and strategies for successfully writing NIH fellowship applications.</li>
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}

export default GrantWriting;

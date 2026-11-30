import React from 'react';

function Experience() {
  return (
    <section className="Experience">
      <div className="section-container">
        <h2>Research Experience</h2>
        
        <div className="experience-card">
          <div className="experience-header">
            <h3>Postdoctoral Associate</h3>
            <span className="position-date">2025–Present</span>
          </div>
          
          <p className="position-details">
            <strong>University of Pittsburgh, Department of Biomedical Informatics</strong>
            <br />
            Advisor: Dr. Hatice Osmanbeyoglu
          </p>

          <div className="position-responsibilities">
            <h4>Key Responsibility:</h4>
            <ul>
              <li>
                Lead transcriptomics analysis for the multi-institutional ARPA-H POSEIDON program (Pitt, Carnegie Mellon, Ginkgo Bioworks) developing an at-home urine test to detect 30+ Stage I solid tumors — <a href="https://arpa-h.gov/explore-funding/programs/poseidon" target="_blank" rel="noopener noreferrer">arpa-h.gov/explore-funding/programs/poseidon</a>
              </li>
            </ul>
          </div>
        </div>

        <div className="experience-card">
          <div className="experience-header">
            <h3>Ph.D. Candidate</h3>
            <span className="position-date">2022–2025</span>
          </div>
          
          <p className="position-details">
            <strong>Children's Hospital of Philadelphia / Drexel University</strong>
            <br />
            Advisor: Dr. Kai Wang
          </p>

          <div className="position-responsibilities">
            <h4>Key Achievements:</h4>
            <ul>
              <li>
                Secured NIH F31 fellowship (NHGRI, 2023–2026) to develop methods for structural variant detection in long-read sequencing
              </li>
              <li>
                Developed and published ContextSV, a tool for detecting large structural variants in long-read sequencing data (NAR Genomics & Bioinformatics)
              </li>
              <li>
                Published LongReadSum, a quality control tool for long-read sequencing workflows (Computational and Structural Biotechnology Journal)
              </li>
              <li>
                Co-authored publications in Cell Stem Cell and Nature Methods
              </li>
            </ul>
          </div>
        </div>

        <div className="education-section">
          <h2>Education</h2>
          
          <div className="experience-card">
            <div className="experience-header">
              <h3>Ph.D. in Biomedical Science</h3>
              <span className="position-date">2019–2025</span>
            </div>
            
            <p className="position-details">
              <strong>Drexel University</strong>, Philadelphia, PA
            </p>

            <div className="dissertation">
              <p>
                <strong>Dissertation:</strong> <a href="https://doi.org/10.17918/00011173" target="_blank" rel="noopener noreferrer">Improved Methods for Detection and Prioritization of Structural Variants from Long-Read Sequencing Data</a>
              </p>
            </div>
          </div>

          <div className="experience-card">
            <div className="experience-header">
              <h3>B.A. in Biology</h3>
            </div>
            
            <p className="position-details">
              <strong>University of North Carolina at Chapel Hill</strong>
              <br />
              Minor: Computer Science
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}

export default Experience;

import React from 'react';

function Education() {
  return (
    <section className="Education">
      <div className="section-container">
        <h2>Education</h2>
        
        <div className="education-card">
          <div className="education-header">
            <h3>Ph.D. in Biomedical Science</h3>
            <span className="education-date">2019–2025</span>
          </div>
          
          <p className="education-details">
            <strong>Drexel University</strong>, Philadelphia, PA
          </p>

          <div className="dissertation">
            <p>
              <strong>Dissertation:</strong> Improved Methods for Detection and Prioritization of Structural Variants from Long-Read Sequencing Data
            </p>
          </div>
        </div>

        <div className="education-card">
          <div className="education-header">
            <h3>B.A. in Biology</h3>
            <span className="education-date">Graduate Date</span>
          </div>
          
          <p className="education-details">
            <strong>University of North Carolina at Chapel Hill</strong>
            <br />
            Minor: Computer Science
          </p>
        </div>
      </div>
    </section>
  );
}

export default Education;

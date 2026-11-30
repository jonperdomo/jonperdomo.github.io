import React from 'react';

function Teaching() {
  return (
    <section className="Teaching">
      <div className="section-container">
        <h2>Teaching & Mentoring</h2>
        
        <div className="section-intro">
          <p>
            I am passionate about science education and mentoring researchers. My teaching focuses on making complex bioinformatics concepts accessible and practical, with hands-on experience using real genomic data and tools.
          </p>
        </div>

        <div className="teaching-areas">
          <div className="teaching-card">
            <h3>Course Instruction</h3>
            <p>
              <strong>Bioinformatics Bootcamp (BMES T580) — Drexel University</strong> (Summer 2026)
            </p>
            <p>
              Designed and taught a five-week intensive bootcamp for biomedical engineering graduate students covering computational genomic analysis. Students gained hands-on experience with command-line tools, R programming, and modern sequencing technologies.
            </p>
            <div className="course-topics">
              <h4>Bootcamp Topics Covered:</h4>
              <ul>
                <li>Command-line tools and Linux environment</li>
                <li>R programming for genomic data analysis</li>
                <li>Single-cell RNA-seq analysis</li>
                <li>Long-read whole genome sequencing (WGS)</li>
                <li>Variant interpretation using IGV and UCSC Genome Browser</li>
                <li>Snakemake workflows for reproducible bioinformatics pipelines</li>
              </ul>
            </div>
          </div>

          <div className="teaching-card">
            <h3>Mentoring & Supervision</h3>
            <p>
              I mentor graduate students and postdoctoral researchers, providing guidance on research projects, career development, and scientific communication.
            </p>
            <div className="mentoring-areas">
              <h4>Mentoring Areas:</h4>
              <ul>
                <li>Research project design and execution</li>
                <li>Bioinformatics pipeline development</li>
                <li>Data analysis and interpretation</li>
                <li>Scientific writing and manuscript preparation</li>
                <li>Career development and professional networking</li>
                <li>Presentation skills and scientific communication</li>
              </ul>
            </div>
          </div>

          <div className="teaching-card">
            <h3>Workshop Development</h3>
            <p>
              I create targeted workshops on specific bioinformatics topics and methodologies, designed to quickly build practical skills in focused areas.
            </p>
            <div className="workshop-examples">
              <h4>Workshop Topics:</h4>
              <ul>
                <li>Practical Structural Variant Analysis Workshop</li>
                <li>Introduction to Long-Read Sequencing Analysis</li>
                <li>Copy Number Variation Detection & Interpretation</li>
                <li>Building Reproducible Bioinformatics Pipelines</li>
                <li>Genomic Data Visualization Best Practices</li>
                <li>Clinical Variant Interpretation</li>
              </ul>
            </div>
          </div>
        </div>

        <div className="teaching-philosophy">
          <h3>Teaching Approach</h3>
          <div className="philosophy-box">
            <p>
              <strong>Practical Learning:</strong> I believe students learn bioinformatics best by doing. My courses emphasize hands-on experience with real tools, data, and analysis workflows, bridging theory and practice.
            </p>
            <p>
              <strong>Reproducibility & Best Practices:</strong> I emphasize reproducible research practices, documentation, and version control as fundamental to good bioinformatics work.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}

export default Teaching;

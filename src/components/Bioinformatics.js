import React from 'react';
import { bioinformaticsProjects, bioinformaticsSkills } from '../data/projects';

function Bioinformatics() {
  return (
    <section className="Bioinformatics">
      <div className="section-container">
        <h2>Bioinformatics Expertise</h2>
        
        <div className="section-intro">
          <p>
            Expertise in structural variant (SV) detection and quality control in long-read sequencing data, cancer transcriptomics analysis, and reproducible bioinformatics pipeline development. Previous industry experience at a biomedical imaging start-up company.
          </p>
        </div>

        <div className="projects-grid">
          {bioinformaticsProjects.map(project => (
            <div key={project.id} className="project-card">
              <h3>{project.title}</h3>
              <p className="project-description">{project.description}</p>
              
              <div className="project-highlights">
                <h4>Key Highlights:</h4>
                <ul>
                  {project.highlights.map((highlight, idx) => (
                    <li key={idx}>{highlight}</li>
                  ))}
                </ul>
              </div>

              <div className="project-technologies">
                <h4>Technologies & Methods:</h4>
                <div className="tech-tags">
                  {project.technologies.map((tech, idx) => (
                    <span key={idx} className="tech-tag">{tech}</span>
                  ))}
                </div>
              </div>

              {project.links && (
                <div className="project-links">
                  <h4>Resources:</h4>
                  <div className="links-container">
                    {project.links.paper && (
                      <a href={project.links.paper} target="_blank" rel="noopener noreferrer" className="project-link">
                        📄 Paper (DOI)
                      </a>
                    )}
                    {project.links.website && (
                      <a href={project.links.website} target="_blank" rel="noopener noreferrer" className="project-link">
                        🔗 Program Website
                      </a>
                    )}
                    {project.links.github && (
                      <a href={project.links.github} target="_blank" rel="noopener noreferrer" className="project-link">
                        💻 GitHub
                      </a>
                    )}
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>

        <div className="skills-section">
          <h3>Technical Skills</h3>
          
          <div className="skills-grid">
            <div className="skill-category">
              <h4>Programming Languages</h4>
              <div className="skill-items">
                {bioinformaticsSkills.languages.map((skill, idx) => (
                  <span key={idx} className="skill-badge">{skill}</span>
                ))}
              </div>
            </div>

            <div className="skill-category">
              <h4>Bioinformatics Tools</h4>
              <div className="skill-items">
                {bioinformaticsSkills.tools.map((skill, idx) => (
                  <span key={idx} className="skill-badge">{skill}</span>
                ))}
              </div>
            </div>

            <div className="skill-category">
              <h4>Workflow Frameworks</h4>
              <div className="skill-items">
                {bioinformaticsSkills.pipelines.map((skill, idx) => (
                  <span key={idx} className="skill-badge">{skill}</span>
                ))}
              </div>
            </div>

            <div className="skill-category">
              <h4>Databases & Resources</h4>
              <div className="skill-items">
                {bioinformaticsSkills.databases.map((skill, idx) => (
                  <span key={idx} className="skill-badge">{skill}</span>
                ))}
              </div>
            </div>

            <div className="skill-category">
              <h4>Analysis Methods</h4>
              <div className="skill-items">
                {bioinformaticsSkills.analysis.map((skill, idx) => (
                  <span key={idx} className="skill-badge">{skill}</span>
                ))}
              </div>
            </div>

            <div className="skill-category">
              <h4>Visualization</h4>
              <div className="skill-items">
                {bioinformaticsSkills.visualization.map((skill, idx) => (
                  <span key={idx} className="skill-badge">{skill}</span>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export default Bioinformatics;

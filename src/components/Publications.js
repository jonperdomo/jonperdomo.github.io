import React, { useState } from 'react';
import { publications } from '../data/publications';

function Publications() {
  const [selectedKeyword, setSelectedKeyword] = useState(null);

  const allKeywords = [...new Set(publications.flatMap(p => p.keywords))];
  
  const filteredPublications = selectedKeyword
    ? publications.filter(p => p.keywords.includes(selectedKeyword))
    : publications;

  return (
    <section className="Publications">
      <div className="section-container">
        <h2>Publications & Research</h2>
        
        <div className="section-intro">
          <p>
            My research focuses on method development, spanning quality control (QC) and structural variant detection (SV) in long-read sequencing data, cancer genomics, and biomedical imaging.
          </p>
        </div>

        <div className="filter-section">
          <h3>Filter by Topic:</h3>
          <div className="keyword-filters">
            <button
              className={`filter-btn ${!selectedKeyword ? 'active' : ''}`}
              onClick={() => setSelectedKeyword(null)}
            >
              All Publications
            </button>
            {allKeywords.map(keyword => (
              <button
                key={keyword}
                className={`filter-btn ${selectedKeyword === keyword ? 'active' : ''}`}
                onClick={() => setSelectedKeyword(keyword)}
              >
                {keyword}
              </button>
            ))}
          </div>
        </div>

        <div className="publications-list">
          <p className="results-count">
            Showing {filteredPublications.length} of {publications.length} publications
          </p>
          
          {filteredPublications.map(publication => (
            <div key={publication.id} className="publication-item">
              <div className="pub-header">
                <h3>{publication.title}</h3>
                <span className="pub-year">{publication.year}</span>
              </div>
              
              <p className="pub-authors">{publication.authors}</p>
              <p className="pub-journal"><em>{publication.journal}</em></p>
              <p className="pub-doi">
                <a href={`https://doi.org/${publication.doi}`} target="_blank" rel="noopener noreferrer">
                  DOI: {publication.doi}
                </a>
              </p>
              <p className="pub-impact">
                <strong className="impact-badge">{publication.impact}</strong>
              </p>
              
              <p className="pub-description">{publication.description}</p>
              
              <div className="pub-keywords">
                {publication.keywords.map(keyword => (
                  <button
                    key={keyword}
                    className="keyword-tag"
                    onClick={() => setSelectedKeyword(keyword)}
                  >
                    {keyword}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>

        <div className="publication-summary">
          <h3>Publication Summary</h3>
          <div className="summary-stats">
            <div className="stat-item">
              <h4>Total Publications</h4>
              <p className="stat-number">{publications.length}</p>
            </div>
            <div className="stat-item">
              <h4>High-Impact Journals</h4>
              <p className="stat-number">
                {publications.filter(p => p.journal.includes('Nature') || p.journal.includes('Cell')).length}
              </p>
            </div>
            <div className="stat-item">
              <h4>Key Research Areas</h4>
              <p className="stat-list">
                Structural variants, copy number analysis, long-read sequencing, genomic interpretation
              </p>
            </div>
          </div>
        </div>

        <div className="publication-links">
          <h3>Full Publication List</h3>
          <p>
            For the complete list of publications with links to full text and supplementary materials, please visit:
          </p>
          <ul>
            <li>
              <a href="https://scholar.google.com/citations?view_op=list_works&hl=en&user=CJ1ahuoAAAAJ" target="_blank" rel="noopener noreferrer">
                Google Scholar Profile
              </a>
            </li>
            <li>
              <a href="https://www.ncbi.nlm.nih.gov/pubmed" target="_blank" rel="noopener noreferrer">
                PubMed
              </a>
            </li>
            <li>
              <a href="https://github.com/jonperdomo" target="_blank" rel="noopener noreferrer">
                GitHub (Code & Data)
              </a>
            </li>
          </ul>
        </div>
      </div>
    </section>
  );
}

export default Publications;

import React, { useState } from 'react';

function Navigation({ activeSection, onNavigate, logo }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const navItems = [
    { id: 'home', label: 'Home' },
    { id: 'experience', label: 'Experience' },
    { id: 'bioinformatics', label: 'Bioinformatics' },
    { id: 'grantwriting', label: 'Grant Writing' },
    { id: 'teaching', label: 'Teaching' },
    { id: 'publications', label: 'Publications' },
    { id: 'campus', label: 'Games' },
    { id: 'contact', label: 'Contact' }
  ];

  return (
    <nav className="Navigation">
      <div className="nav-container">
        <div className="nav-brand">
          {logo && <img src={logo} alt="Jonathan Perdomo" className="nav-avatar" />}
          <h1>Jonathan E. Perdomo, Ph.D.</h1>
          <button
            type="button"
            className="nav-toggle"
            aria-expanded={menuOpen}
            aria-controls="navigation-items"
            onClick={() => setMenuOpen(!menuOpen)}
          >
            {menuOpen ? 'Close' : 'Menu'}
          </button>
        </div>
        <ul id="navigation-items" className={`nav-items${menuOpen ? ' nav-items-open' : ''}`}>
          {navItems.map(item => (
            <li key={item.id}>
              <button
                className={`nav-link ${activeSection === item.id ? 'active' : ''}`}
                onClick={() => {
                  setMenuOpen(false);
                  onNavigate(item.id);
                }}
              >
                {item.label}
              </button>
            </li>
          ))}
        </ul>
      </div>
    </nav>
  );
}

export default Navigation;

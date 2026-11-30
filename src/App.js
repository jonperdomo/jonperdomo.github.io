import React, { useState } from 'react';
import logo from './main.jpg';
import './App.css';
import Navigation from './components/Navigation';
import Hero from './components/Hero';
import Experience from './components/Experience';
import Bioinformatics from './components/Bioinformatics';
import GrantWriting from './components/GrantWriting';
import Teaching from './components/Teaching';
import Publications from './components/Publications';
import Contact from './components/Contact';

function App() {
  const [activeSection, setActiveSection] = useState('home');

  const renderSection = () => {
    switch (activeSection) {
      case 'home':
        return <Hero onNavigate={setActiveSection} />;
      case 'experience':
        return <Experience />;
      case 'bioinformatics':
        return <Bioinformatics />;
      case 'grantwriting':
        return <GrantWriting />;
      case 'teaching':
        return <Teaching />;
      case 'publications':
        return <Publications />;
      case 'contact':
        return <Contact />;
      default:
        return <Hero onNavigate={setActiveSection} />;
    }
  };

  return (
    <div className="App">
      <Navigation activeSection={activeSection} onNavigate={setActiveSection} logo={logo} />
      <main className="App-main">
        {renderSection()}
      </main>
      <footer className="App-footer">
        <p>&copy; 2026 Jonathan Elliot Perdomo. All rights reserved.</p>
      </footer>
    </div>
  );
}

export default App;

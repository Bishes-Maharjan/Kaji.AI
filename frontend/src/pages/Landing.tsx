import { Link } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { ArrowRight } from 'lucide-react';

const SERVICES = [
  'Digitalising invoices',
  'Generating ledgers',
  'Automatic form filling',
  'Purchase & sales ledger generation',
  'Photo-to-text invoice decoder',
  'PAN number validator',
];

function useTypewriter(words: string[], speed = 80, pause = 1200) {
  const [index, setIndex] = useState(0);
  const [display, setDisplay] = useState('');
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    const word = words[index % words.length];
    let timer: any;

    if (!deleting) {
      if (display === word) {
        // Pause at full word
        timer = setTimeout(() => {
          setDeleting(true);
        }, pause);
      } else {
        // Type next letter
        timer = setTimeout(() => {
          setDisplay(word.slice(0, display.length + 1));
        }, speed);
      }
    } else {
      if (display === '') {
        // Switch to next word
        setDeleting(false);
        setIndex((i) => i + 1);
      } else {
        // Delete next letter
        timer = setTimeout(() => {
          setDisplay(word.slice(0, display.length - 1));
        }, speed / 2);
      }
    }

    return () => clearTimeout(timer);
  }, [display, deleting, index, words, speed, pause]);

  return display;
}

export default function Landing() {
  const typed = useTypewriter(SERVICES, 80, 1200);

  return (
    <div className="landing-root">
      <div className="landing-overlay">
        


        {/* Hero Section */}
        <main className="landing-hero">
          <div className="landing-copy">
            
            <h1 className="landing-title">
              Meet <span className="title-gradient">Kaji.ai</span>
            </h1>
            
            <div className="landing-sub">
              <span className="sub-prefix">Automate </span>
              <span className="type">{typed}</span>
              <span className="cursor">|</span>
            </div>

            <p className="landing-desc">
              Unleash AI-powered accounting tailored for Nepalese businesses. Decode invoices, generate ledgers, and file VAT returns instantly.
            </p>

            <div className="landing-cta">
              <Link className="btn btn--primary btn--hero" to="/assign">
                <span>Assign Kaji</span>
                <ArrowRight size={18} />
              </Link>

            </div>
          </div>
        </main>


      </div>
    </div>
  );
}


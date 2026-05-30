/**
 * DiceDisplay — shows two dice.
 * When `rolling` is true, plays a CSS cycling animation (fast-random faces).
 * When `rolling` is false, shows the actual result (or placeholder if no roll yet).
 */

import { useEffect, useState } from 'react';
import { t } from '../i18n/index.js';

const FACES = ['', '⚀', '⚁', '⚂', '⚃', '⚄', '⚅'];

function randFace() {
  return Math.floor(Math.random() * 6) + 1;
}

export default function DiceDisplay({ dice, rolling }) {
  // Animated faces — rapidly cycle while rolling.
  const [animFaces, setAnimFaces] = useState([1, 1]);

  useEffect(() => {
    if (!rolling) return;
    const id = setInterval(() => {
      setAnimFaces([randFace(), randFace()]);
    }, 90);
    return () => clearInterval(id);
  }, [rolling]);

  if (rolling) {
    return (
      <div className="dice dice-rolling">
        <span className="die die-anim">{FACES[animFaces[0]]}</span>
        <span className="die die-anim">{FACES[animFaces[1]]}</span>
        <span className="die-sum">{t('dice.rolling')}</span>
      </div>
    );
  }

  if (!dice?.last) {
    return <div className="dice dice-empty">🎲</div>;
  }

  const [a, b] = dice.last;
  return (
    <div className={`dice${dice.isDouble() ? ' dice-double' : ''}`}>
      <span className="die">{FACES[a]}</span>
      <span className="die">{FACES[b]}</span>
      <span className="die-sum">= {a + b}</span>
      {dice.isDouble() && <div className="dice-banner">{t('dice.doubles')}</div>}
    </div>
  );
}

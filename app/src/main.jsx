import React, { useMemo, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Plus, Settings, Shuffle, RotateCcw, Check, Wine, ChevronRight } from 'lucide-react';
import './styles.css';

const truthCards = [
  'What’s the biggest risk you’ve taken for a crush?',
  'Which harmless lie do you still tell everyone?',
  'What’s a secret talent you’ve never shown this room?',
  'Who here would be most likely to start a wild story?',
  'What is the most embarrassing thing in your camera roll?',
  'What compliment would you secretly love to receive?',
  'What is one dealbreaker you rarely admit?',
  'When did you most recently change your mind about someone?',
  'What would you do with an anonymous 24 hours?',
  'What’s the last thing that made you laugh too hard?'
];

const dareCards = [
  'Give a dramatic toast to the person on your right.',
  'Let the group choose a silly nickname for you for the next round.',
  'Text a friend one emoji with no explanation.',
  'Recreate your best first-date entrance.',
  'Say a tongue twister twice — then let everyone judge.',
  'Hold a straight face while the next player tries to make you laugh.',
  'Swap seats with someone and explain the “plot twist.”',
  'Speak in a movie-trailer voice until your next turn.',
  'Let the group pose you for a ridiculous invisible magazine cover.',
  'Invent a 15-second jingle about the host.'
];

const categories = ['Mix it up', 'Flirty', 'Secrets', 'Bold'];

function App() {
  const [players, setPlayers] = useState(['Alex', 'Jamie', 'Taylor']);
  const [newPlayer, setNewPlayer] = useState('');
  const [started, setStarted] = useState(false);
  const [category, setCategory] = useState('Mix it up');
  const [turn, setTurn] = useState(0);
  const [mode, setMode] = useState(null);
  const [cardIndex, setCardIndex] = useState(0);
  const [completed, setCompleted] = useState(0);
  const [passed, setPassed] = useState(0);

  const card = useMemo(() => {
    const deck = mode === 'truth' ? truthCards : dareCards;
    return deck[cardIndex % deck.length];
  }, [mode, cardIndex]);

  const addPlayer = () => {
    const name = newPlayer.trim();
    if (name && !players.includes(name)) setPlayers([...players, name]);
    setNewPlayer('');
  };

  const nextCard = (choice) => {
    setMode(choice);
    setCardIndex(Math.floor(Math.random() * 10));
  };

  const finish = (didComplete) => {
    if (didComplete) setCompleted(c => c + 1);
    else setPassed(p => p + 1);
    setMode(null);
    setTurn(t => (t + 1) % players.length);
  };

  const reset = () => {
    setStarted(false); setMode(null); setTurn(0); setCompleted(0); setPassed(0);
  };

  if (!started) {
    return (
      <main className="setup-screen">
        <header className="setup-header">
          <div className="brand"><span className="brand-mark"><Wine size={18}/></span><span>AFTER DARK</span></div>
          <button className="icon-button" aria-label="Settings"><Settings size={19}/></button>
        </header>

        <section className="setup-wrap">
          <div className="eyebrow">TONIGHT'S LINEUP</div>
          <h1>Who’s playing?</h1>
          <p className="subtitle">Add 2–8 players for the best night in.</p>

          <div className="player-card">
            {players.map((player, i) => (
              <div className="player-row" key={player}>
                <div className="avatar" style={{ '--hue': i * 37 }}>{player.charAt(0).toUpperCase()}</div>
                <span>{player}</span>
                <button onClick={() => setPlayers(players.filter(p => p !== player))} aria-label={`Remove ${player}`}>×</button>
              </div>
            ))}
            {players.length < 8 && (
              <div className="add-row">
                <div className="avatar add-avatar"><Plus size={16}/></div>
                <input value={newPlayer} onChange={e => setNewPlayer(e.target.value)} onKeyDown={e => e.key === 'Enter' && addPlayer()} placeholder="Add a player" />
                <button className="add-button" onClick={addPlayer} disabled={!newPlayer.trim()}><ChevronRight size={18}/></button>
              </div>
            )}
          </div>

          <div className="category-label">Choose a mood</div>
          <div className="category-grid">
            {categories.map((item, i) => (
              <button key={item} className={category === item ? 'category active' : 'category'} onClick={() => setCategory(item)}>
                <span className={`category-icon cat-${i}`}>{['✦','♡','◆','!'][i]}</span>
                <span>{item}</span>
              </button>
            ))}
          </div>

          <button className="start-button" disabled={players.length < 2} onClick={() => setStarted(true)}>
            Start the night <ChevronRight size={18}/>
          </button>
        </section>
      </main>
    );
  }

  return (
    <main className="game-screen">
      <header className="game-header">
        <div className="brand"><span className="brand-mark"><Wine size={18}/></span><span>AFTER DARK</span></div>
        <button className="icon-button" onClick={reset} aria-label="Reset game"><RotateCcw size={18}/></button>
      </header>

      <section className="game-wrap">
        <div className="turn-line">
          <div className="turn-avatar">{players[turn].charAt(0).toUpperCase()}</div>
          <div><span className="turn-label">CURRENT TURN</span><strong>{players[turn]}</strong></div>
        </div>

        <div className="progress"><span style={{ width: `${Math.min(100, ((completed + passed) / 10) * 100)}%` }}/></div>

        {!mode ? (
          <>
            <div className="prompt-title"><span>Pick your challenge</span><small>{category}</small></div>
            <div className="choice-grid">
              <button className="choice-card truth" onClick={() => nextCard('truth')}>
                <span className="choice-orb">T</span>
                <span className="choice-name">Truth</span>
                <span className="choice-copy">Answer honestly</span>
              </button>
              <button className="choice-card dare" onClick={() => nextCard('dare')}>
                <span className="choice-orb">D</span>
                <span className="choice-name">Dare</span>
                <span className="choice-copy">Take the risk</span>
              </button>
            </div>
            <button className="random-button" onClick={() => nextCard(Math.random() > .5 ? 'truth' : 'dare')}><Shuffle size={16}/> Surprise me</button>
          </>
        ) : (
          <div className={`active-card ${mode}`}>
            <div className="card-type"><span>{mode === 'truth' ? 'T' : 'D'}</span>{mode}</div>
            <h2>{card}</h2>
            <div className="card-actions">
              <button className="pass-button" onClick={() => finish(false)}>Pass</button>
              <button className="done-button" onClick={() => finish(true)}><Check size={18}/> Done</button>
            </div>
          </div>
        )}

        <footer className="score-row">
          <div><span>Completed</span><strong>{completed}</strong></div>
          <div className="score-divider"/>
          <div><span>Passed</span><strong>{passed}</strong></div>
        </footer>
      </section>
    </main>
  );
}

createRoot(document.getElementById('root')).render(<App />);

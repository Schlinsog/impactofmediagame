import { useState } from 'react'
import { REWARD, formatPass, passFor, verifyCode, cleanPass, nameKey } from './show'

/**
 * Teacher tools for Static Falls LIVE! Opened by adding #teacher to the game's address.
 * Not linked anywhere students can see. Everything runs in this browser.
 */
export function TeacherTools({ onExit }: { onExit: () => void }) {
  return (
    <div className="teacher">
      <header className="teacher__head">
        <div>
          <p className="panel__kicker">Static Falls LIVE! · for teachers</p>
          <h1 className="show-logo">
            TEACHER <span>TOOLS</span>
          </h1>
        </div>
        <button className="px-btn" onClick={onExit}>
          ← Back to the game
        </button>
      </header>
      <p className="teacher__note">
        Keep this page’s address to yourself. Passes and codes are checked in the browser, so they work as a classroom
        checkpoint, not a lock.
      </p>
      <PassMaker />
      <ScoreCheck />
      <TicketMaker />
    </div>
  )
}

function PassMaker() {
  const [names, setNames] = useState('')
  const list = names
    .split('\n')
    .map((n) => n.trim())
    .filter((n) => nameKey(n))
  const rows = list.map((n) => ({ name: n, pass: formatPass(passFor(n)) }))

  const printSlips = () => {
    const w = window.open('', '_blank')
    if (!w) return
    const d = w.document
    d.title = 'Static Falls LIVE! Show Passes'
    const style = d.createElement('style')
    style.textContent = `
      body { font-family: Georgia, serif; margin: 1rem; }
      .grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 0.6rem; }
      .slip { border: 2px dashed #333; padding: 0.7rem 0.9rem; break-inside: avoid; }
      .slip h2 { margin: 0 0 0.2rem; font-size: 1rem; letter-spacing: 0.08em; }
      .slip .code { font: bold 1.8rem/1.2 monospace; letter-spacing: 0.15em; }
      .slip p { margin: 0.2rem 0; font-size: 0.85rem; }`
    d.head.appendChild(style)
    const grid = d.createElement('div')
    grid.className = 'grid'
    for (const r of rows) {
      const slip = d.createElement('div')
      slip.className = 'slip'
      const h = d.createElement('h2')
      h.textContent = '📺 STATIC FALLS LIVE! SHOW PASS'
      const who = d.createElement('p')
      who.textContent = `For: ${r.name}`
      const c = d.createElement('div')
      c.className = 'code'
      c.textContent = r.pass
      const how = d.createElement('p')
      how.textContent = 'Open your game, go to the Broadcast Tower console (or choose “Static Falls LIVE!” on the title screen), and type this pass. It only works for your name.'
      slip.append(h, who, c, how)
      grid.appendChild(slip)
    }
    d.body.appendChild(grid)
    w.print()
  }

  return (
    <section className="teacher__card" aria-labelledby="t-pass">
      <h2 id="t-pass">1. Make Show Passes</h2>
      <p>
        After you read a student’s Field Notes, type their name exactly as it appears at the top of the notes
        (“Student: …”). Capitals, spaces and punctuation don’t matter. One name per line.
      </p>
      <label className="teacher__label" htmlFor="t-names">
        Student names
      </label>
      <textarea id="t-names" rows={5} value={names} onChange={(e) => setNames(e.target.value)} placeholder={'Jordan Rivera\nPriya Shah'} />
      {rows.length > 0 && (
        <>
          <table className="show-table teacher__table">
            <thead>
              <tr>
                <th scope="col">Student</th>
                <th scope="col">Show Pass</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r, i) => (
                <tr key={`${r.name}-${i}`}>
                  <th scope="row">{r.name}</th>
                  <td className="teacher__code">{r.pass}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="btn-row">
            <button className="px-btn px-btn--go" onClick={printSlips}>
              ⎙ Print pass slips
            </button>
            <button
              className="px-btn"
              onClick={() => navigator.clipboard?.writeText(rows.map((r) => `${r.name}\t${r.pass}`).join('\n')).catch(() => {})}
            >
              ⧉ Copy list
            </button>
          </div>
        </>
      )}
    </section>
  )
}

function ScoreCheck() {
  const [name, setName] = useState('')
  const [score, setScore] = useState('')
  const [acc, setAcc] = useState('')
  const [code, setCode] = useState('')
  const ready = nameKey(name) && score !== '' && acc !== '' && cleanPass(code).length === 6
  const ok = ready && cleanPass(code) === verifyCode(name, Number(score), Number(acc))
  return (
    <section className="teacher__card" aria-labelledby="t-check">
      <h2 id="t-check">2. Check a scorecard</h2>
      <p>Copy the name, show score, accuracy and verification code from a student’s scorecard to check that nothing was edited.</p>
      <div className="teacher__grid">
        <label>
          <span className="teacher__label">Student name</span>
          <input value={name} onChange={(e) => setName(e.target.value)} />
        </label>
        <label>
          <span className="teacher__label">Show score</span>
          <input inputMode="numeric" value={score} onChange={(e) => setScore(e.target.value.replace(/\D/g, ''))} />
        </label>
        <label>
          <span className="teacher__label">Accuracy %</span>
          <input inputMode="numeric" value={acc} onChange={(e) => setAcc(e.target.value.replace(/\D/g, ''))} />
        </label>
        <label>
          <span className="teacher__label">Verification code</span>
          <input className="code-input" value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} maxLength={8} />
        </label>
      </div>
      <p className={`teacher__result ${ready ? (ok ? 'is-ok' : 'is-bad') : ''}`} role="status">
        {!ready ? 'Fill in all four boxes.' : ok ? '✔ Matches. This scorecard looks genuine.' : '✘ Doesn’t match. Check for typos, or the scorecard may have been edited.'}
      </p>
    </section>
  )
}

function TicketMaker() {
  const [name, setName] = useState('')
  const [score, setScore] = useState('')
  const [group, setGroup] = useState('')

  const print = () => {
    const w = window.open('', '_blank')
    if (!w) return
    const d = w.document
    d.title = `Golden Ticket: ${name}`
    const font = d.createElement('link')
    font.rel = 'stylesheet'
    font.href = 'https://fonts.googleapis.com/css2?family=Pixelify+Sans:wght@400;700&family=VT323&display=swap'
    d.head.appendChild(font)
    const style = d.createElement('style')
    style.textContent = `
      @page { size: landscape; margin: 1cm; }
      body { margin: 0; display: grid; place-items: center; min-height: 95vh; font-family: 'VT323', monospace; }
      .ticket { width: 9in; padding: 0.35in; background: #ffe25a; border: 6px solid #1a0b25; box-shadow: inset 0 0 0 6px #b8860b, inset 0 0 0 12px #ffe25a, inset 0 0 0 15px #1a0b25; text-align: center; color: #1a0b25; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
      .bulbs { display: flex; justify-content: space-between; margin: 0 0.2in; }
      .bulbs span { width: 14px; height: 14px; background: #fff7c2; border: 3px solid #1a0b25; }
      h1 { font-family: 'Pixelify Sans', monospace; font-size: 44px; margin: 0.12in 0 0; letter-spacing: 4px; }
      .show { font-family: 'Pixelify Sans', monospace; font-size: 18px; letter-spacing: 3px; margin: 0; }
      .who { font-size: 40px; margin: 0.15in 0 0; border-bottom: 3px solid #1a0b25; display: inline-block; padding: 0 0.3in; }
      .prize { font-family: 'Pixelify Sans', monospace; font-size: 34px; margin: 0.15in 0 0.05in; background: #1a0b25; color: #ffe25a; display: inline-block; padding: 4px 18px; }
      .fine { font-size: 20px; margin: 0.08in 0; }
      .meta { font-size: 20px; display: flex; justify-content: space-between; margin: 0.12in 0.3in 0.05in; }`
    d.head.appendChild(style)
    const t = d.createElement('div')
    t.className = 'ticket'
    const bulbs = () => {
      const b = d.createElement('div')
      b.className = 'bulbs'
      for (let i = 0; i < 16; i++) b.appendChild(d.createElement('span'))
      return b
    }
    const el = (tag: string, cls: string, text: string) => {
      const x = d.createElement(tag)
      x.className = cls
      x.textContent = text
      return x
    }
    const meta = d.createElement('div')
    meta.className = 'meta'
    meta.append(
      el('span', '', `Score: ${score || '—'}`),
      el('span', '', group ? `Class: ${group}` : ''),
      el('span', '', new Date().toLocaleDateString()),
    )
    t.append(
      bulbs(),
      el('p', 'show', '📺 STATIC FALLS LIVE! 📺'),
      el('h1', '', `★ ${REWARD.title} ★`),
      el('p', 'fine', 'This certifies that'),
      el('p', 'who', name || '________________'),
      el('p', 'fine', 'earned the top score and is awarded'),
      el('p', 'prize', REWARD.prize),
      el('p', 'fine', REWARD.fine),
      meta,
      bulbs(),
    )
    d.body.appendChild(t)
    w.setTimeout(() => w.print(), 600)
  }

  return (
    <section className="teacher__card" aria-labelledby="t-ticket">
      <h2 id="t-ticket">3. Print the Golden Ticket</h2>
      <p>For the top score in each class. Ties: fewer lifelines used wins, then the stronger Final Broadcast.</p>
      <div className="teacher__grid">
        <label>
          <span className="teacher__label">Winner’s name</span>
          <input value={name} onChange={(e) => setName(e.target.value)} />
        </label>
        <label>
          <span className="teacher__label">Show score</span>
          <input inputMode="numeric" value={score} onChange={(e) => setScore(e.target.value.replace(/\D/g, ''))} />
        </label>
        <label>
          <span className="teacher__label">Class or period (optional)</span>
          <input value={group} onChange={(e) => setGroup(e.target.value)} />
        </label>
      </div>
      <button className="px-btn px-btn--go" disabled={!name.trim()} onClick={print}>
        🎟 Print Golden Ticket
      </button>
    </section>
  )
}

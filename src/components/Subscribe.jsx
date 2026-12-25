import { useState } from 'react'

// Placeholder: no email provider is connected yet, so nothing is sent or saved.
export default function Subscribe() {
  const [done, setDone] = useState(false)
  return (
    <div className="sub glass">
      <div>
        <h2 className="h2">One issue, every Sunday</h2>
        <p className="mute" style={{ margin: '10px 0 0', maxWidth: '46ch' }}>The week in markets, one company valued and a forecast that gets scored next week. About seven minutes to read.</p>
      </div>
      <div>
        <form onSubmit={e => { e.preventDefault(); setDone(true) }}>
          <label className="sr" htmlFor="sub-email">Email address</label>
          <input id="sub-email" className="field" type="email" required placeholder="you@example.com" autoComplete="email" />
          <button className="btn" type="submit">Subscribe</button>
        </form>
        <small>{done ? 'Thanks. Sign-ups open with the first public issue, so nothing was sent or saved yet.' : 'Sign-ups are not open yet. This box is a placeholder until an email service is chosen.'}</small>
      </div>
    </div>
  )
}

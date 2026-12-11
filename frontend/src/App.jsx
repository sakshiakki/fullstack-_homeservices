import { useEffect, useState } from 'react';

const info = {
  Plumbing: ['🚰', 'Pipes, tape, wrench', ['Astral', 'Supreme']],
  Electrician: ['💡', 'Wires, switches, tester', ['Havells', 'Anchor']],
  Cleaning: ['🧹', 'Vacuum, mop, cleaning liquids', []],
  'AC Repair': ['❄️', 'Gauges, filters, coil cleaner', []],
  Painting: ['🎨', 'Paint, primer, rollers', ['Asian Paints', 'Berger']],
  Carpentry: ['🪚', 'Wood, drill, saw', ['Greenply', 'CenturyPly']]
};

async function api(path, method = 'GET', body) {
  const res = await fetch('http://localhost:8000/api' + path, {
    method,
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${localStorage.getItem('token')}` },
    body: body && JSON.stringify(body)
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error);
  return data;
}
const values = (e) => { e.preventDefault(); return Object.fromEntries(new FormData(e.target)); };

export default function App() {
  const [page, setPage] = useState('Home');
  const [role, setRole] = useState(localStorage.getItem('token') && localStorage.getItem('role'));
  const [services, setServices] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [picked, setPicked] = useState(null);
  const [search, setSearch] = useState('');
  const [isNew, setIsNew] = useState(false);
  const [message, setMessage] = useState('');
  const admin = role === 'admin';

  async function load() {
    try {
      setServices(await api('/services'));
      setReviews(await api('/reviews'));
      if (localStorage.getItem('token')) setBookings(await api('/bookings'));
    } catch (e) { setMessage(e.message); }
  }
  useEffect(() => { load(); }, [role]);

  async function run(action, success) {
    try { await action(); await load(); setMessage(success); }
    catch (e) { setMessage(e.message); }
  }
  const update = (id, body) => run(() => api(`/bookings/${id}`, 'PATCH', body), 'Booking updated');
  const go = (p) => { setPage(p); setMessage(''); };

  function login(e) {
    const form = values(e);
    run(async () => {
      const data = await api(isNew ? '/signup' : '/login', 'POST', form);
      localStorage.setItem('token', data.token);
      localStorage.setItem('role', data.role);
      setRole(data.role);
    }, 'You are logged in');
  }

  function book(e) {
    const form = values(e);
    run(async () => {
      await api('/bookings', 'POST', { ...form, service: picked._id, date: new Date(form.date).toISOString() });
      setPicked(null);
      setPage('Bookings');
    }, 'Booking sent');
  }

  function logout() { localStorage.clear(); setRole(null); setBookings([]); go('Home'); }

  const count = (s) => bookings.filter(b => b.status === s).length;

  return (
    <>
      <div className="menu">
        <strong>FixNest</strong>
        {['Home', 'Bookings', 'Reviews'].map(p => <button key={p} className={page === p ? 'on' : ''} onClick={() => go(p)}>{p}</button>)}
        {role && <button onClick={logout}>Log out</button>}
      </div>

      {page === 'Home' && <header><h1>Home repairs, booked in a minute.</h1><p>Pick a service and track it until the job is done.</p></header>}

      <main>
        {message && <p className="message">{message}</p>}

        {page === 'Home' && <>
          <input placeholder="Search services" value={search} onChange={e => setSearch(e.target.value)} />
          <div className="services">
            {services.filter(s => s.name.toLowerCase().includes(search.toLowerCase())).map(s => (
              <button key={s._id} className="service" onClick={() => { setPicked(s); go('Book'); }}>
                <i>{info[s.name]?.[0]}</i><span>{s.name}</span>
                <p>We use: {info[s.name]?.[1]}</p>
                <b>from ₹{s.price}</b> <small>({s.count} booked)</small>
              </button>
            ))}
          </div>
        </>}

        {(page === 'Book' || page === 'Bookings') && !role && (
          <form onSubmit={login}>
            <h2>{isNew ? 'Create account' : 'Log in'}</h2>
            {isNew && <input name="name" placeholder="Your name" required />}
            <input name="email" type="email" placeholder="Email" required />
            <input name="password" type="password" placeholder="Password" minLength="8" required />
            <button className="primary">{isNew ? 'Create account' : 'Log in'}</button>
            <button type="button" className="link" onClick={() => setIsNew(!isNew)}>{isNew ? 'I have an account' : 'I am new here'}</button>
          </form>
        )}

        {page === 'Book' && role && picked && (
          <form onSubmit={book}>
            <h2>Book {picked.name}</h2>
            <p>Service charge from ₹{picked.price}. Materials are extra.</p>
            <input name="date" type="datetime-local" required />
            <input name="phone" placeholder="10-digit phone" pattern="[0-9]{10}" required />
            <textarea name="address" placeholder="Full address" required />
            <select name="brand">{['Any good brand', ...(info[picked.name]?.[2] || [])].map(b => <option key={b}>{b}</option>)}</select>
            <button className="primary">Book visit</button>
          </form>
        )}

        {page === 'Bookings' && role && <>
          <h2>{admin ? 'Dashboard' : 'Your bookings'}</h2>
          {admin && <div className="stats">{['pending', 'confirmed', 'completed', 'cancelled'].map(s => <div key={s}><b>{count(s)}</b>{s}</div>)}</div>}
          {!bookings.length && <p>No bookings yet. Pick a service on Home.</p>}
          {bookings.map(b => (
            <article key={b._id} className="card">
              <h3>{b.service?.name} <span className="stub">{b.status}</span></h3>
              <p>{new Date(b.date).toLocaleString('en-IN')}, {b.address}</p>
              <p>{admin && b.user?.name} {b.phone} {b.brand}</p>
              <p>Worker: {b.worker || 'Not assigned yet'}</p>
              {!admin && b.code && ['pending', 'confirmed'].includes(b.status) && <p>Completion code (share after the work): <b>{b.code}</b></p>}
              {admin && ['pending', 'confirmed'].includes(b.status) && <p>
                <select value={b.worker || ''} onChange={e => update(b._id, { worker: e.target.value })}>
                  <option value="" disabled>Assign worker</option>
                  {['Ravi', 'Manju', 'Asha'].map(w => <option key={w}>{w}</option>)}
                </select>{' '}
                <select value={b.status} onChange={e => update(b._id, { status: e.target.value, code: e.target.value === 'completed' ? window.prompt('Customer code') : undefined })}>
                  {['pending', 'confirmed', 'completed', 'cancelled'].map(s => <option key={s}>{s}</option>)}
                </select>
              </p>}
              {!admin && b.status === 'pending' && <button className="link" onClick={() => update(b._id, { status: 'cancelled' })}>Cancel booking</button>}
              {!admin && b.status === 'completed' && !b.rating && (
                <form onSubmit={e => update(b._id, values(e))}>
                  <select name="rating">{[5, 4, 3, 2, 1].map(n => <option key={n} value={n}>{n} stars</option>)}</select>
                  <input name="review" placeholder="How was the work?" required />
                  <button className="primary">Post review</button>
                </form>
              )}
            </article>
          ))}
        </>}

        {page === 'Reviews' && <>
          <h2>Customer reviews</h2>
          {!reviews.length && <p>No reviews yet. They appear after completed jobs.</p>}
          {reviews.map(r => <article key={r._id} className="card"><b className="stars">{'★'.repeat(r.rating)}</b><p>{r.text}</p><small>{r.name}, {r.service}</small></article>)}
        </>}
      </main>
    </>
  );
}
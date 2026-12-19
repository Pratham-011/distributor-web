import { useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useAuth, can, ROLE_INFO } from '../auth.jsx';
import { Icon } from './Icons.jsx';
import { Notice } from './ui.jsx';
import { date } from '../format.js';
import { hasPage, BRANDS, setBrand, useBrand } from '../company.js';

const NAV = [
  { group: null, items: [
    { to: '/', label: 'Home', icon: Icon.home, end: true },
    { to: '/upload', label: 'Upload files', icon: Icon.upload, min: 'writer' },
  ] },
  { group: 'Reports', items: [
    { to: '/sales', label: 'Sales', icon: Icon.sales },
    { to: '/collections', label: 'Money received', icon: Icon.money },
    { to: '/outstanding', label: 'Money to collect', icon: Icon.clock },
    { to: '/stock', label: 'Stock', icon: Icon.box },
    { to: '/gst', label: 'GST', icon: Icon.gst },
    { to: '/returns', label: 'Returns', icon: Icon.returns },
    { to: '/purchases', label: 'Purchases', icon: Icon.purchase },
  ] },
  { group: 'Settings', items: [
    { to: '/history', label: 'Past uploads', icon: Icon.history },
    { to: '/formats', label: 'Saved file formats', icon: Icon.formats, min: 'writer' },
    { to: '/team', label: 'Team & access', icon: Icon.team, min: 'admin' },
    { to: '/activity', label: 'Activity log', icon: Icon.activity, min: 'admin' },
    { to: '/support', label: 'Help & support', icon: Icon.help },
  ] },
];

/** Only shown when this login belongs to more than one business: choosing one signs you in there (one device at a time still applies). */
function BusinessSwitcher() {
  const { user, switchTo } = useAuth();
  const nav = useNavigate();
  const [err, setErr] = useState('');
  const list = user.businesses || [];
  if (list.length < 2) return null;
  async function change(e) {
    setErr('');
    try { await switchTo(e.target.value); nav('/'); } catch (x) { setErr(x.message); }
  }
  return (
    <div className="switcher">
      <label className="field"><span>Business</span>
        <select value={list.find(b => b.org_id === user.org_id)?.user_id || ''} onChange={change} aria-label="Switch business">
          {list.map(b => <option key={b.user_id} value={b.user_id}>{b.name}</option>)}
        </select></label>
      {err && <small className="switcher-err">{err}</small>}
    </div>
  );
}

/** A business with Cadbury and Britannia goods: which company's data the whole app shows. */
function BrandSwitch() {
  const brand = useBrand();
  if (!brand) return null;
  return (
    <div className={'brand-switch ' + brand} role="group" aria-label="Whose data to show">
      <span className="hide-sm">Showing</span>
      {BRANDS.map(([k, l]) => <button key={k} className={brand === k ? 'on' : ''} aria-pressed={brand === k} onClick={() => setBrand(k)}>{l}</button>)}
    </div>
  );
}

export default function Layout() {
  const { user, signOut } = useAuth();
  const brand = useBrand();
  const [open, setOpen] = useState(false);
  const loc = useLocation();
  const close = () => setOpen(false);
  return (
    <div className="app">
      <aside className={'side' + (open ? ' open' : '')} aria-label="Main menu">
        <div className="brand"><span className="logo">{Icon.logo}</span><div><b>{user.org_name}</b><small>Reportly</small></div></div>
        <BusinessSwitcher />

        {NAV.map((g, i) => (
          <nav className="nav" key={i}>
            {g.group && <div className="nav-group">{g.group}</div>}
            {g.items.filter(it => (!it.min || can(user, it.min)) && hasPage(user, it.to)).map(it => (
              <NavLink key={it.to} to={it.to} end={it.end} onClick={close}>{it.icon}{it.label}</NavLink>
            ))}
          </nav>
        ))}
      </aside>
      {open && <div className="scrim" onClick={close} />}
      <div className="main">
        <header className="topbar">
          <button className="btn small menu-btn" onClick={() => setOpen(true)} aria-label="Open menu">{Icon.menu}</button>
          <BrandSwitch />
          <div className="spacer" />
          <div className="who"><b>{user.name}</b><small>{ROLE_INFO[user.role].label} · {user.email}</small></div>
          <button className="btn small" onClick={signOut} title="Log out">{Icon.logout}<span className="hide-sm">Log out</span></button>
        </header>
        {/* a new company means every number on the page changes: start the page afresh */}
        <main className="content" key={loc.pathname + (brand || '')}>
          {user.subscription && ['owner', 'admin'].includes(user.role) && user.subscription.days_left <= 7 && (
            <Notice tone="warn">{user.subscription.days_left < 0
              ? <>Your subscription ended on <b>{date(user.subscription.paid_until)}</b>. Please renew to keep using the portal.</>
              : <>{user.subscription.trial ? 'Your free trial ends' : 'Your subscription ends'} on <b>{date(user.subscription.paid_until)}</b> ({user.subscription.days_left === 0 ? 'today' : `in ${user.subscription.days_left} day${user.subscription.days_left === 1 ? '' : 's'}`}). Please renew so your team can keep using the portal.</>}</Notice>
          )}
          {!user.state_code && user.role === 'owner' && loc.pathname !== '/team' && (
            <Notice tone="warn">Please choose the state your business is GST-registered in, so out-of-state bills are checked correctly. <Link to="/team">Set it in Team &amp; access</Link></Notice>
          )}
          <Outlet />
        </main>
      </div>
    </div>
  );
}

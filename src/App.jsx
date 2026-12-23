import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { getShipments, getMarketplaceLoads, publishMarketplaceLoad, bookMarketplaceLoad, getMyMarketplaceActivity } from './api';
import Auth from './components/Auth';
import Shipments from './components/Shipments';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid, PieChart, Pie, Cell } from 'recharts';
import './App.css';

const navItems = [
  { id: 'overview', icon: '◫', label: 'Overview' },
  { id: 'shipments', icon: '▣', label: 'Shipments' },
  { id: 'marketplace', icon: '⇄', label: 'Marketplace' },
  { id: 'forecast', icon: '⌁', label: 'AI Forecast' },
];
const STATUSES = ['Draft', 'Booked', 'In Transit', 'Delayed', 'Delivered', 'Cancelled'];
const COLORS = ['#4ca7ff', '#a987ff', '#40d993', '#ffad52', '#fb7185', '#8795a8'];
const money = (value) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(value);

function Overview({ shipments, onOpenShipments, onRefresh, loading }) {
  const total = shipments.length;
  const transit = shipments.filter((s) => s.status === 'In Transit').length;
  const delivered = shipments.filter((s) => s.status === 'Delivered').length;
  const attention = shipments.filter((s) => s.status === 'Delayed').length;
  const totalWeight = shipments.reduce((sum, s) => sum + (Number(s.weightTons) || 0), 0);
  const activeShipments = shipments.filter(
  s => ['Booked', 'In Transit', 'Delayed'].includes(s.status)
);

const cargoMoved = shipments
  .filter(s => ['In Transit', 'Delivered'].includes(s.status))
  .reduce((sum, s) => sum + (Number(s.weightTons) || 0), 0);

const activeRoutes = new Set(
  activeShipments.map(s => `${s.origin}|${s.destination}`)
).size;
  const statusData = STATUSES.map((name) => ({ name, value: shipments.filter((s) => s.status === name).length })).filter((s) => s.value > 0);
  const routeData = Object.entries(shipments.reduce((acc, s) => { const route = `${s.origin || '?'} → ${s.destination || '?'}`; acc[route] = (acc[route] || 0) + 1; return acc; }, {})).map(([route, count]) => ({ route, count })).sort((a, b) => b.count - a.count).slice(0, 5);
  const recent = [...shipments].sort((a, b) => String(b.createdAt || '').localeCompare(String(a.createdAt || ''))).slice(0, 5);
  return <>
    <div className="welcome-banner"><div><p className="eyebrow">OPERATIONS SNAPSHOT</p><h2>Move freight with more clarity.</h2><p>Track your loads, spot delays, and keep every shipment moving from one workspace.</p></div><button className="primary-btn" onClick={onOpenShipments}>+ Create shipment</button></div>
    <div className="kpi-grid">
      <Kpi label="Total shipments" value={total} icon="▣" tone="blue" foot="Across your workspace" />
      <Kpi label="In transit" value={transit} icon="↗" tone="purple" foot={`${total ? Math.round(transit / total * 100) : 0}% of all shipments`} />
      <Kpi label="Delivered" value={delivered} icon="✓" tone="green" foot="Successfully completed" />
      <Kpi label="Needs attention" value={attention} icon="!" tone="orange" foot="Delayed shipments" />
    </div>
    <div className="kpi-grid secondary-kpis">
      <Kpi
  label="Cargo moved"
  value={`${cargoMoved.toLocaleString(undefined, { maximumFractionDigits: 1 })} t`}
  icon="⚖"
  tone="blue"
  foot="In-transit and delivered cargo"
/>

<Kpi
  label="On-time performance"
  value="N/A"
  icon="◷"
  tone="green"
  foot="Requires actual delivery performance data"
/>

<Kpi
  label="Active routes"
  value={activeRoutes}
  icon="⇄"
  tone="purple"
  foot="Routes with active shipments"
/>
      <div className="kpi-card sync-card"><div className="kpi-top">Data connection <span className="kpi-icon green">●</span></div><h2 className="sync-value">{loading ? 'Syncing…' : 'Ready'}</h2><button className="text-btn" onClick={onRefresh}>Refresh data ↻</button></div>
    </div>
    <div className="dashboard-grid">
      <section className="panel chart-panel"><div className="panel-header"><div><h3>Shipment status</h3><p>Current operational mix</p></div><span className="chart-label">LIVE DATA</span></div>
        {statusData.length ? <div className="chart-wrap"><ResponsiveContainer width="100%" height={240}><PieChart><Pie data={statusData} dataKey="value" nameKey="name" innerRadius={62} outerRadius={88} paddingAngle={3}>{statusData.map((entry) => <Cell key={entry.name} fill={COLORS[STATUSES.indexOf(entry.name)]} />)}</Pie><Tooltip contentStyle={{ background: '#111c29', border: '1px solid #263548', borderRadius: 8, color: '#f4f7fb' }} /></PieChart></ResponsiveContainer><div className="chart-legend">{statusData.map((s) => <span key={s.name}><i style={{ background: COLORS[STATUSES.indexOf(s.name)] }} />{s.name}<strong>{s.value}</strong></span>)}</div></div> : <EmptyChart text="Create shipments to see status analytics." />}
      </section>
      <section className="panel chart-panel"><div className="panel-header"><div><h3>Top routes</h3><p>Shipment count by route</p></div></div>
        {routeData.length ? <ResponsiveContainer width="100%" height={260}><BarChart data={routeData} layout="vertical" margin={{ left: 0, right: 16 }}><CartesianGrid stroke="#223044" horizontal={false} /><XAxis type="number" allowDecimals={false} stroke="#718096" fontSize={11} /><YAxis type="category" dataKey="route" width={130} stroke="#a5b2c5" fontSize={10} /><Tooltip contentStyle={{ background: '#111c29', border: '1px solid #263548', borderRadius: 8, color: '#f4f7fb' }} /><Bar dataKey="count" name="Shipments" fill="#4ca7ff" radius={[0, 5, 5, 0]} /></BarChart></ResponsiveContainer> : <EmptyChart text="Route analytics appear when shipments are added." />}
      </section>
    </div>
    <section className="panel recent-panel"><div className="panel-header"><div><h3>Recent shipments</h3><p>Your latest shipment records</p></div><button className="outline-btn" onClick={onOpenShipments}>View all</button></div>
      {recent.length ? <div className="table-scroll"><table className="shipment-table"><thead><tr><th>Reference / Cargo</th><th>Route</th><th>Weight</th><th>Status</th></tr></thead><tbody>{recent.map(s => <tr key={s.id}><td><strong>{s.reference || 'Unreferenced'}</strong><small>{s.cargo}</small></td><td>{s.origin} <span className="route-arrow">→</span> {s.destination}</td><td>{Number(s.weightTons || 0).toLocaleString()} t</td><td><span className={`status-pill status-${String(s.status || 'Draft').toLowerCase().replaceAll(' ', '-')}`}>{s.status || 'Draft'}</span></td></tr>)}</tbody></table></div> : <div className="empty-state"><h3>No shipments yet</h3><p>Create your first shipment to populate your operations dashboard.</p><button className="primary-btn" onClick={onOpenShipments}>Create shipment</button></div>}
    </section>
  </>;
}
function Kpi({ label, value, icon, tone, foot }) { return <article className="kpi-card"><div className="kpi-top">{label}<span className={`kpi-icon ${tone}`}>{icon}</span></div><h2>{value}</h2><p className="kpi-foot">{foot}</p></article>; }
function EmptyChart({ text }) { return <div className="empty-chart"><span>▥</span><p>{text}</p></div>; }

function Marketplace({ shipments, onOpenShipments, user }) {
  const [loads, setLoads] = useState([]);
  const [activity, setActivity] = useState([]);
  const [shipmentId, setShipmentId] = useState('');
  const [askingRate, setAskingRate] = useState('');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState('');
  const [publishing, setPublishing] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const isShipper = user?.role === 'shipper';
  const isCarrier = user?.role === 'carrier';

  const refresh = useCallback(async () => {
    setLoading(true); setError('');
    try {
      const [available, mine] = await Promise.all([getMarketplaceLoads({ search }), getMyMarketplaceActivity()]);
      setLoads(Array.isArray(available.data) ? available.data : []);
      setActivity(Array.isArray(mine.data) ? mine.data : []);
    } catch (err) {
      setError(err.response?.data?.detail || 'Could not load marketplace. Check your backend connection.');
    } finally { setLoading(false); }
  }, [search]);

  useEffect(() => { refresh(); }, [refresh]);
const publish = async (event) => {
  event.preventDefault();
  setError('');
  setNotice('');

  if (!shipmentId) {
    setError('Please select a shipment.');
    return;
  }

  if (
    askingRate.trim() &&
    (!Number.isFinite(Number(askingRate)) || Number(askingRate) <= 0)
  ) {
    setError('Asking rate must be greater than zero.');
    return;
  }

  setPublishing(true);

  try {
    await publishMarketplaceLoad(
      shipmentId,
      askingRate.trim() ? Number(askingRate) : null
    );

    setShipmentId('');
    setAskingRate('');
    setNotice('Your shipment is now published to the freight marketplace.');
    await refresh();
  } catch (err) {
    setError(err.response?.data?.detail || 'Could not publish this shipment.');
  } finally {
    setPublishing(false);
  }
};

 const book = async (load) => {
  const confirmed = window.confirm(
    `Are you sure you want to book ${load.reference}?\n\nRoute: ${load.origin} to ${load.destination}\nCargo: ${load.cargo}`
  );

  if (!confirmed) return;

  setBusyId(load.id);
  setError('');
  setNotice('');

  try {
    await bookMarketplaceLoad(load.id);
    setNotice(`You successfully booked ${load.reference}.`);
    await refresh();
  } catch (err) {
    setError(err.response?.data?.detail || 'Could not book this load.');
  } finally {
    setBusyId('');
  }
};

  return <>
    <div className="welcome-banner"><div><p className="eyebrow">FREIGHT MARKETPLACE</p><h2>Find capacity. Move freight.</h2><p>Publish shipper loads and let registered carriers book available work. Listings are shared between accounts in this workspace.</p></div><span className="feature-badge">LIVE LOAD BOARD</span></div>
    {error && <div className="alert error-alert" role="alert">{error}</div>}
    {notice && <div className="alert success-alert" role="status">{notice}</div>}
    {isShipper && <section className="panel form-panel"><div className="panel-header"><div><h3>Publish a shipment</h3><p>Choose one of your eligible shipments to make it visible to carriers.</p></div></div>
      <form className="shipment-form compact-form" onSubmit={publish}><div className="shipment-form-grid">
        <label className="full-field">Shipment *<select required value={shipmentId} onChange={e => setShipmentId(e.target.value)}><option value="">Select a shipment</option>{shipments.filter(s => !['Delivered','Cancelled'].includes(s.status)).map(s => <option key={s.id} value={s.id}>{s.reference} · {s.origin} → {s.destination} · {s.status}</option>)}</select></label>
        <label>Asking rate (INR, optional)<input type="number" min="1" step="1" value={askingRate} onChange={e => setAskingRate(e.target.value)} placeholder="e.g. 25000" /></label>
      </div>
      <button
  className="primary-btn form-submit"
  type="submit"
  disabled={!shipmentId || publishing}
>
  {publishing ? 'Publishing…' : 'Publish load'}
</button></form>
    </section>}
    {isCarrier && <div className="alert success-alert">You are signed in as a carrier. Browse open shipper loads and book work directly.</div>}
    <section className="panel recent-panel"><div className="panel-header"><div><h3>Available loads</h3><p>Open listings published by other shipper accounts</p></div><span className="chart-label">{loads.length} AVAILABLE</span></div>
      <div className="filters"><input aria-label="Search marketplace" value={search} onChange={e => setSearch(e.target.value)} placeholder="Search cargo, reference or route…" /><button className="outline-btn refresh-btn" type="button" onClick={refresh}>Refresh</button></div>
      {loading ? <p className="empty-state">Loading available loads…</p> : loads.length ? <div className="route-cards">{loads.map(load => <article className="route-card marketplace-load" key={load.id}><span className="route-card-icon">⇄</span><strong>{load.origin} → {load.destination}</strong><span>{load.cargo} · {load.weightTons} t</span><small>{load.reference} · {load.ownerCompany || 'Shipper'}</small><small>Pickup {load.pickupDate} · Delivery {load.deliveryDate}</small><strong>{load.askingRate ? money(load.askingRate) : 'Rate negotiable'}</strong>{isCarrier && <button className="primary-btn" type="button" disabled={busyId === load.id} onClick={() => book(load)}>{busyId === load.id ? 'Booking…' : 'Book this load'}</button>}</article>)}</div> : <EmptyChart text={isShipper ? "No other open loads yet. Publish one of your shipments to start the load board." : "No open loads are available right now. Check back later."} />}
    </section>
    <section className="panel recent-panel"><div className="panel-header"><div><h3>My marketplace activity</h3><p>Your published loads and carrier bookings</p></div><span className="chart-label">{activity.length} RECORDS</span></div>
      {activity.length ? <div className="table-scroll"><table className="shipment-table"><thead><tr><th>Reference</th><th>Route</th><th>Company</th><th>Role</th><th>Status</th></tr></thead><tbody>{activity.map(item => <tr key={item.id}><td><strong>{item.reference}</strong><small>{item.cargo}</small></td><td>{item.origin} → {item.destination}</td><td>{item.carrierEmail ? (item.carrierCompany || 'Carrier') : (item.ownerCompany || 'Your company')}</td><td>{item.ownerEmail === user?.email ? 'Published' : 'Booked by you'}</td><td><span className={`status-pill status-${String(item.status).toLowerCase()}`}>{item.status}</span></td></tr>)}</tbody></table></div> : <EmptyChart text="Your published loads and bookings will appear here." />}
    </section>
    <button className="outline-btn" onClick={onOpenShipments}>Open shipment register</button>
  </>;
}


function Forecast({ shipments, onOpenShipments }) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const activeShipments = shipments.filter(
    s => !['Delivered', 'Cancelled'].includes(s.status)
  );

  const analyzed = activeShipments.map(s => {
    const delivery = s.deliveryDate
      ? new Date(s.deliveryDate)
      : null;

    if (delivery) delivery.setHours(0, 0, 0, 0);

    const daysLeft = delivery
      ? Math.ceil((delivery - today) / 86400000)
      : null;

    let score = 10;
    let reasons = [];

    if (s.status === 'Delayed') {
      score += 65;
      reasons.push('Shipment marked delayed');
    }

    if (daysLeft !== null && daysLeft < 0) {
      score += 35;
      reasons.push('Delivery date has passed');
    } else if (daysLeft !== null && daysLeft <= 2) {
      score += 20;
      reasons.push('Delivery due within 2 days');
    }

    if (!s.deliveryDate) {
      score += 10;
      reasons.push('Delivery date missing');
    }

    score = Math.min(score, 100);

    return {
      ...s,
      riskScore: score,
      riskLevel: score >= 60 ? 'High' : score >= 30 ? 'Medium' : 'Low',
      daysLeft,
      reasons
    };
  });

  const highRisk = analyzed.filter(s => s.riskLevel === 'High');
  const mediumRisk = analyzed.filter(s => s.riskLevel === 'Medium');
  const lowRisk = analyzed.filter(s => s.riskLevel === 'Low');

  const overdue = analyzed.filter(
    s => s.daysLeft !== null && s.daysLeft < 0
  );

  const upcoming = analyzed.filter(
    s => s.daysLeft !== null && s.daysLeft >= 0 && s.daysLeft <= 7
  );

  const riskData = [
    { name: 'High Risk', value: highRisk.length },
    { name: 'Medium Risk', value: mediumRisk.length },
    { name: 'Low Risk', value: lowRisk.length }
  ];

  const recommendations = [];

  if (highRisk.length) {
    recommendations.push({
      tone: 'warning',
      title: 'High-risk shipments detected',
      detail: `${highRisk.length} shipment(s) need immediate attention. Contact carriers and confirm delivery status.`
    });
  }

  if (overdue.length) {
    recommendations.push({
      tone: 'warning',
      title: 'Overdue deliveries',
      detail: `${overdue.length} shipment(s) have passed their expected delivery date. Investigate delays immediately.`
    });
  }

  if (upcoming.length) {
    recommendations.push({
      tone: 'info',
      title: 'Prepare upcoming deliveries',
      detail: `${upcoming.length} shipment(s) are due within the next 7 days. Coordinate with receiving teams.`
    });
  }

  if (!activeShipments.length) {
    recommendations.push({
      tone: 'info',
      title: 'No active shipments',
      detail: 'Create or book shipments to start generating delivery risk insights.'
    });
  }

  if (activeShipments.length && !highRisk.length && !mediumRisk.length) {
    recommendations.push({
      tone: 'good',
      title: 'Operations looking healthy',
      detail: 'No significant delivery risks detected in the current shipment records.'
    });
  }

  const averageRisk = analyzed.length
    ? Math.round(
        analyzed.reduce((sum, s) => sum + s.riskScore, 0) /
        analyzed.length
      )
    : 0;

  return (
    <>
      <div className="welcome-banner">
        <div>
          <p className="eyebrow">OPERATIONS INTELLIGENCE</p>
          <h2>Predict risks before they become problems.</h2>
          <p>
            Analyze shipment schedules, delivery dates and status
            to identify potential operational risks.
          </p>
        </div>
        <span className="feature-badge">DELIVERY RISK ANALYSIS</span>
      </div>

      <div className="kpi-grid">
        <Kpi
          label="High risk"
          value={highRisk.length}
          icon="!"
          tone="orange"
          foot="Require immediate attention"
        />
        <Kpi
          label="Medium risk"
          value={mediumRisk.length}
          icon="◷"
          tone="purple"
          foot="Need monitoring"
        />
        <Kpi
          label="Low risk"
          value={lowRisk.length}
          icon="✓"
          tone="green"
          foot="Currently lower risk"
        />
        <Kpi
          label="Average risk score"
          value={`${averageRisk}/100`}
          icon="⌁"
          tone="blue"
          foot="Across active shipments"
        />
      </div>

      <div className="dashboard-grid">
        <section className="panel chart-panel">
          <div className="panel-header">
            <div>
              <h3>Shipment risk distribution</h3>
              <p>Risk classification across active shipments</p>
            </div>
          </div>

          {analyzed.length ? (
            <ResponsiveContainer width="100%" height={260}>
              <PieChart>
                <Pie
                  data={riskData}
                  dataKey="value"
                  nameKey="name"
                  innerRadius={65}
                  outerRadius={95}
                  paddingAngle={4}
                >
                  <Cell fill="#fb7185" />
                  <Cell fill="#ffad52" />
                  <Cell fill="#40d993" />
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          ) : (
            <EmptyChart text="Add shipments to generate risk analytics." />
          )}
        </section>

        <section className="panel recommendations">
          <div className="panel-header">
            <div>
              <h3>Smart recommendations</h3>
              <p>Suggested operational actions</p>
            </div>
          </div>

          {recommendations.map((r, i) => (
            <article
              className={`recommendation ${r.tone}`}
              key={i}
            >
              <span>
                {r.tone === 'warning' ? '!' :
                 r.tone === 'good' ? '✓' : '↗'}
              </span>
              <div>
                <strong>{r.title}</strong>
                <p>{r.detail}</p>
              </div>
            </article>
          ))}
        </section>
      </div>

      <section className="panel recent-panel">
        <div className="panel-header">
          <div>
            <h3>Shipment risk analysis</h3>
            <p>Individual shipment risk assessment</p>
          </div>
          <span className="chart-label">
            {analyzed.length} ANALYZED
          </span>
        </div>

        {analyzed.length ? (
          <div className="table-scroll">
            <table className="shipment-table">
              <thead>
                <tr>
                  <th>Reference</th>
                  <th>Route</th>
                  <th>Delivery</th>
                  <th>Risk score</th>
                  <th>Risk level</th>
                  <th>Reason</th>
                </tr>
              </thead>
              <tbody>
                {analyzed.map(s => (
                  <tr key={s.id}>
                    <td>
                      <strong>{s.reference}</strong>
                      <small>{s.cargo}</small>
                    </td>
                    <td>{s.origin} → {s.destination}</td>
                    <td>
                      {s.deliveryDate || 'Not specified'}
                    </td>
                    <td>
                      <strong>{s.riskScore}/100</strong>
                    </td>
                    <td>
                      <span className={`status-pill status-${
                        s.riskLevel.toLowerCase()
                      }`}>
                        {s.riskLevel}
                      </span>
                    </td>
                    <td>
                      {s.reasons.length
                        ? s.reasons.join(', ')
                        : 'No major risk signals'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <EmptyChart text="No active shipments available for analysis." />
        )}
      </section>

      <section className="kpi-grid">
        <Kpi
          label="Overdue shipments"
          value={overdue.length}
          icon="!"
          tone="orange"
          foot="Past expected delivery date"
        />
        <Kpi
          label="Upcoming deliveries"
          value={upcoming.length}
          icon="◷"
          tone="blue"
          foot="Due within 7 days"
        />
      </section>

      <p className="disclaimer">
        Forecast scores are rule-based estimates using shipment
        status and delivery dates. They are not trained AI predictions
        or guaranteed delivery outcomes.
      </p>

      <button
        className="outline-btn"
        onClick={onOpenShipments}
      >
        Review shipment register
      </button>
    </>
  );
}

export default function App() {
  const [user, setUser] = useState(null); const [page, setPage] = useState('overview');
  const [shipments, setShipments] = useState([]); const [loadingData, setLoadingData] = useState(false); const [dataError, setDataError] = useState('');
  useEffect(() => { try { const savedUser = localStorage.getItem('user'); const token = localStorage.getItem('token'); if (savedUser && token) setUser(JSON.parse(savedUser)); else { localStorage.removeItem('user'); localStorage.removeItem('token'); } } catch { localStorage.removeItem('user'); localStorage.removeItem('token'); } }, []);
  const refreshShipments = useCallback(async () => { if (!localStorage.getItem('token')) return; setLoadingData(true); setDataError(''); try { const response = await getShipments(); setShipments(Array.isArray(response.data) ? response.data : []); } catch (err) { setDataError(err.response?.status === 401 ? 'Session expired. Please log out and sign in again.' : (err.response?.data?.detail || 'Could not refresh shipment analytics. Check the backend connection.')); } finally { setLoadingData(false); } }, []);
  useEffect(() => { if (user) refreshShipments(); }, [user, refreshShipments]);
  const handleLogout = () => { localStorage.removeItem('token'); localStorage.removeItem('user'); setUser(null); setShipments([]); setPage('overview'); };
  if (!user) return <Auth onLoginSuccess={setUser} />;
  return <div className="app"><aside className="sidebar"><div className="brand"><div className="brand-icon">↗</div><div><h2>Freight-AI</h2><span>LOGISTICS INTELLIGENCE</span></div></div><nav aria-label="Main navigation">{navItems.map(item => <button key={item.id} type="button" className={`nav-item ${page === item.id ? 'active' : ''}`} onClick={() => setPage(item.id)}><span>{item.icon}</span>{item.label}</button>)}</nav><div className="sidebar-bottom"><span className="status-dot"/><div><strong>Demo workspace</strong><small>Connected session</small></div></div></aside>
    <main className="main"><header className="topbar"><div><p className="eyebrow">FREIGHT OPERATIONS</p><h1>{navItems.find(item => item.id === page)?.label || 'Overview'}</h1><p className="subtitle">Manage freight operations from one workspace.</p></div><div className="profile"><div className="avatar">{(user.name || 'U').slice(0, 1).toUpperCase()}</div><div className="profile-copy"><strong>{user.name}</strong><span>{user.companyName} · {user.role || 'shipper'}</span></div><button type="button" className="outline-btn logout-btn" onClick={handleLogout}>Log out</button></div></header>
    {dataError && <div className="alert error-alert" role="alert">{dataError}</div>}
    {page === 'overview' ? <Overview shipments={shipments} onOpenShipments={() => setPage('shipments')} onRefresh={refreshShipments} loading={loadingData} /> : page === 'shipments' ? <Shipments /> : page === 'marketplace' ? <Marketplace shipments={shipments} onOpenShipments={() => setPage('shipments')} user={user} /> : <Forecast shipments={shipments} onOpenShipments={() => setPage('shipments')} />}
    <footer className="app-footer">Freight-AI · Demo analytics use your saved shipment records. Rate estimates and operational insights are indicative only.</footer></main></div>;
}

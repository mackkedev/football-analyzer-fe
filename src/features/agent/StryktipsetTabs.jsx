import { NavLink, Outlet } from 'react-router-dom';
import '../shared/matchiq.css';
import './agent.css';
import { productText } from './agentFormat';

/**
 * /stryktipset and /europatipset: the agent (default tab) next to the existing coupon and row tools, the history
 * and the lessons.
 */
export default function StryktipsetTabs({ product = 'stryktipset' }) {
  const { base, name } = productText(product);
  const tabs = [
    { to: base, label: 'Agent', end: true },
    { to: `${base}/kupong`, label: 'Kupong & rader' },
    { to: `${base}/agent-historik`, label: 'Historik' },
    { to: `${base}/lardomar`, label: 'Lärdomar' },
  ];
  return (
    <>
      <div className="mq-page">
        <div className="mq-main">
          <nav className="ag-tabs" aria-label={name}>
            {tabs.map((t) => (
              <NavLink key={t.to} to={t.to} end={t.end} className={({ isActive }) => `ag-tab ${isActive ? 'is-active' : ''}`}>
                {t.label}
              </NavLink>
            ))}
          </nav>
        </div>
      </div>
      <Outlet />
    </>
  );
}

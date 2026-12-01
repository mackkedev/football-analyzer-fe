import { Outlet, NavLink, useLocation } from 'react-router-dom';
import { BarChart3, Target, Settings, Zap, Ticket, Globe, ListOrdered, Sparkles } from 'lucide-react';
import './Layout.css';

export default function Layout() {
  const { pathname } = useLocation();
  // The AI-analys tab covers both the analysis and picking its matches
  const aiTabActive = pathname.startsWith('/analys') || pathname.startsWith('/matcher');

  return (
    <div className="layout">
      <header className="header">
        <div className="container header-inner">
          <NavLink to="/" className="logo">
            <div className="logo-mark">
              <Zap size={20} />
            </div>
            <div className="logo-text">
              <span className="logo-name">MatchIQ</span>
              <span className="logo-tagline">AI Match Analyzer</span>
            </div>
          </NavLink>

          <nav className="nav">
            <NavLink to="/" end className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
              <BarChart3 size={16} />
              <span>Weekend</span>
            </NavLink>
            <NavLink to="/analys" className={`nav-link ${aiTabActive ? 'active' : ''}`}>
              <Sparkles size={16} />
              <span>AI-analys</span>
            </NavLink>
            <NavLink to="/tables" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
              <ListOrdered size={16} />
              <span>Tables</span>
            </NavLink>
            <NavLink to="/accuracy" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
              <Target size={16} />
              <span>Accuracy</span>
            </NavLink>
            <NavLink to="/stryktipset" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
              <Ticket size={16} />
              <span>Stryktipset</span>
            </NavLink>
            <NavLink to="/europatipset" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
              <Globe size={16} />
              <span>Europatipset</span>
            </NavLink>
            <NavLink to="/admin" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
              <Settings size={16} />
              <span>Admin</span>
            </NavLink>
          </nav>
        </div>
      </header>

      <main className="main-content">
        <Outlet />
      </main>

      <footer className="footer">
        <div className="container">
          <p>MatchIQ — AI-powered football analysis • Premier League • Serie A • Bundesliga • La Liga • Championship</p>
        </div>
      </footer>
    </div>
  );
}

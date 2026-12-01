import { BrowserRouter, Routes, Route, Outlet } from 'react-router-dom';
import Layout from './components/Layout';
import Dashboard from './pages/Dashboard';
import MatchDetail from './pages/MatchDetail';
import Accuracy from './pages/Accuracy';
import Tables from './pages/Tables';
import Admin from './pages/Admin';
import Stryktipset from './pages/Stryktipset';
import StryktipsetDraw from './pages/StryktipsetDraw';
import StryktipsetHistory from './pages/StryktipsetHistory';
import AnalysisPage from './features/analysis/AnalysisPage';
import MatchesPage from './features/matches/MatchesPage';
import { SelectionProvider } from './features/shared/SelectionContext';
import StryktipsetTabs from './features/agent/StryktipsetTabs';
import AgentPage from './features/agent/AgentPage';
import AgentHistoryPage from './features/agent/AgentHistoryPage';
import AgentRunLogPage from './features/agent/AgentRunLogPage';
import AgentLessonsPage from './features/agent/AgentLessonsPage';

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Layout />}>
          <Route index element={<Dashboard />} />
          {/* AI-analys tab: picking matches and analysing them share the selection and the coupon */}
          <Route element={<SelectionProvider><Outlet /></SelectionProvider>}>
            <Route path="analys" element={<AnalysisPage />} />
            <Route path="matcher" element={<MatchesPage />} />
          </Route>
          <Route path="match/:matchId" element={<MatchDetail />} />
          <Route path="tables" element={<Tables />} />
          <Route path="accuracy" element={<Accuracy />} />
          <Route path="admin" element={<Admin />} />
          {/* Svenska Spel pools share the same pages, keyed by product */}
          {/* Stryktipset: the agent (default tab) next to the existing coupon and row tools */}
          <Route path="stryktipset" element={<StryktipsetTabs key="stryktipset" product="stryktipset" />}>
            <Route index element={<AgentPage key="stryktipset" product="stryktipset" />} />
            <Route path="kupong" element={<Stryktipset key="stryktipset" product="stryktipset" />} />
            <Route path="agent-historik" element={<AgentHistoryPage key="stryktipset" product="stryktipset" />} />
            <Route path="lardomar" element={<AgentLessonsPage key="stryktipset" product="stryktipset" />} />
          </Route>
          <Route path="stryktipset/korlogg/:runId" element={<AgentRunLogPage product="stryktipset" />} />
          <Route path="stryktipset/history" element={<StryktipsetHistory key="stryktipset" product="stryktipset" />} />
          <Route path="stryktipset/draw/:drawNumber" element={<StryktipsetDraw key="stryktipset" product="stryktipset" />} />
          {/* Europatipset: the same agent pages for the weekend round, next to the existing coupon and row tools */}
          <Route path="europatipset" element={<StryktipsetTabs key="europatipset" product="europatipset" />}>
            <Route index element={<AgentPage key="europatipset" product="europatipset" />} />
            <Route path="kupong" element={<Stryktipset key="europatipset" product="europatipset" />} />
            <Route path="agent-historik" element={<AgentHistoryPage key="europatipset" product="europatipset" />} />
            <Route path="lardomar" element={<AgentLessonsPage key="europatipset" product="europatipset" />} />
          </Route>
          <Route path="europatipset/korlogg/:runId" element={<AgentRunLogPage product="europatipset" />} />
          <Route path="europatipset/history" element={<StryktipsetHistory key="europatipset" product="europatipset" />} />
          <Route path="europatipset/draw/:drawNumber" element={<StryktipsetDraw key="europatipset" product="europatipset" />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}

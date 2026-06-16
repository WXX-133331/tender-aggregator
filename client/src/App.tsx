import { Routes, Route } from 'react-router-dom';
import { Sidebar } from './components/Sidebar';
import Home from './pages/Home';
import Tenders from './pages/Tenders';
import TenderDetail from './pages/TenderDetail';
import Sync from './pages/Sync';
import Keywords from './pages/Keywords';

export default function App() {
  return (
    <div className="min-h-screen flex">
      <Sidebar />
      <main className="flex-1 min-w-0 relative z-0">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/tenders" element={<Tenders />} />
          <Route path="/tenders/:id" element={<TenderDetail />} />
          <Route path="/sync" element={<Sync />} />
          <Route path="/keywords" element={<Keywords />} />
        </Routes>
      </main>
    </div>
  );
}

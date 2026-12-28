import React, { useEffect, useState } from 'react';
import { Navigate, NavLink, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import { Compass, Home as HomeIcon, MessageSquareText } from 'lucide-react';
import { useStore } from './store';
import Sidebar from './components/Sidebar';
import TopBar from './components/TopBar';
import PlayerBar from './components/PlayerBar';
import Toasts from './components/Toasts';
import { DemoGuideModal, FeedbackModal } from './components/Modals';
import Home from './pages/Home';
import PlaylistPage from './pages/Playlist';

function MobileNav({ onOpenGuide, onOpenFeedback }) {
  return (
    <nav className="mobile-nav" aria-label="Mobile navigation">
      <NavLink to="/" end className={({ isActive }) => `mobile-nav-item ${isActive ? 'is-active' : ''}`}>
        <HomeIcon size={19} />
        <span>Home</span>
      </NavLink>
      <button type="button" className="mobile-nav-item" onClick={onOpenGuide}>
        <Compass size={19} />
        <span>Demo</span>
      </button>
      <button type="button" className="mobile-nav-item" onClick={onOpenFeedback}>
        <MessageSquareText size={19} />
        <span>Feedback</span>
      </button>
    </nav>
  );
}

function Shell() {
  const { dispatch, pushToast } = useStore();
  const navigate = useNavigate();
  const location = useLocation();
  const [guideOpen, setGuideOpen] = useState(false);
  const [feedbackOpen, setFeedbackOpen] = useState(false);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [location.pathname]);

  const openGuide = () => setGuideOpen(true);
  const openFeedback = () => setFeedbackOpen(true);

  const startFromGuide = (role) => {
    const userId = role === 'owner' ? 'aisha' : 'mohit';
    setGuideOpen(false);
    dispatch({ type: 'SWITCH_USER', userId });
    navigate(
      role === 'owner' ? '/playlist/flat-4?tab=queue' : '/playlist/flat-4?tab=suggestions'
    );
    pushToast({
      tone: 'info',
      title: role === 'owner' ? 'Viewing as Aisha · owner' : 'Viewing as Mohit · contributor',
      body:
        role === 'owner'
          ? 'Flat 4 → Review queue is open. Preview, approve, decline or undo.'
          : 'Flat 4 → Your suggestions is open. Try suggesting or withdrawing a song.',
      duration: 4200,
    });
  };

  return (
    <div className="app-shell">
      <Sidebar onOpenGuide={openGuide} onOpenFeedback={openFeedback} />
      <div className="main-area">
        <TopBar onOpenGuide={openGuide} onOpenFeedback={openFeedback} />
        <main className="main-content">
          <Routes>
            <Route path="/" element={<Home onOpenGuide={openGuide} onOpenFeedback={openFeedback} />} />
            <Route path="/playlist/:id" element={<PlaylistPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </main>
      </div>
      <PlayerBar />
      <Toasts />
      <MobileNav onOpenGuide={openGuide} onOpenFeedback={openFeedback} />
      {guideOpen && (
        <DemoGuideModal
          onClose={() => setGuideOpen(false)}
          onStartAs={startFromGuide}
        />
      )}
      {feedbackOpen && (
        <FeedbackModal
          onClose={() => setFeedbackOpen(false)}
        />
      )}
    </div>
  );
}

export default function App() {
  return <Shell />;
}

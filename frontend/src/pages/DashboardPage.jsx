import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import DynamicBirdTable from '../components/DynamicBirdTable';

const DashboardPage = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const getInitials = (username) =>
    username ? username.slice(0, 2).toUpperCase() : '??';

  return (
    <div className="dashboard-page">
      {/* ── Top Navbar ── */}
      <nav className="dashboard-nav">
        <div className="nav-brand">
          <span className="logo-icon">✦</span>
          <span className="logo-text">Project Icarus</span>
        </div>
        <div className="nav-actions">
          <div className="user-badge">
            <div className="user-avatar">{getInitials(user?.username)}</div>
            <span className="user-name">{user?.username}</span>
          </div>
          <button id="logout-btn" className="btn btn-outline" onClick={handleLogout}>
            Sign Out
          </button>
        </div>
      </nav>

      {/* ── Main Content ── */}
      <main className="dashboard-main">
        {/* Welcome section */}
        <div className="dashboard-hero">
          <div className="hero-badge">🚀 Dashboard</div>
          <h1 className="hero-title">
            Welcome,{' '}
            <span className="hero-name">{user?.username}</span>
          </h1>
          <p className="hero-subtitle">
            Manage rescued bird records below. Columns are fully configurable — add or remove them on the fly.
          </p>
        </div>

        {/* ── Dynamic Bird Table ── */}
        <DynamicBirdTable />
      </main>
    </div>
  );
};

export default DashboardPage;

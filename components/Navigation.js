'use client';

export default function Navigation({ currentView, onNavigate, onOpenSettings }) {
  return (
    <nav className="sidebar-nav">
      <div className="nav-header">
        <h1 className="nav-logo">Channels Analytics</h1>
      </div>
      <div className="nav-items">
        <button 
          className={`nav-item ${currentView === 'dashboard' ? 'active' : ''}`}
          onClick={() => onNavigate('dashboard')}
        >
          <i className="fa-solid fa-house"></i>
          <span>Home</span>
        </button>
        <button 
          className={`nav-item ${currentView === 'channels' ? 'active' : ''}`}
          onClick={() => onNavigate('channels')}
        >
          <i className="fa-solid fa-user-group"></i>
          <span>Channels</span>
        </button>
        <button 
          className={`nav-item ${currentView === 'videos' ? 'active' : ''}`}
          onClick={() => onNavigate('videos')}
        >
          <i className="fa-solid fa-video"></i>
          <span>Videos</span>
        </button>
        <button 
          className={`nav-item ${currentView === 'outliers' ? 'active' : ''}`}
          onClick={() => onNavigate('outliers')}
        >
          <i className="fa-solid fa-chart-line"></i>
          <span>Outliers</span>
        </button>
      </div>
      <div className="nav-footer">
        <button className="nav-item" onClick={onOpenSettings}>
          <i className="fa-solid fa-gear"></i>
          <span>Settings</span>
        </button>
      </div>
    </nav>
  );
}


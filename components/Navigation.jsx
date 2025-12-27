'use client';
import { usePathname, useRouter } from 'next/navigation';

export default function Navigation({ currentView, onNavigate, onOpenSettings, isCollapsed, onToggle }) {
  const router = useRouter();
  const pathname = usePathname();

  const handleNavigation = (view) => {
    if (view === 'scripts') {
      router.push('/screens');
      return;
    }

    if (view === 'watchlist') {
      router.push('/watchlist');
      return;
    }
    if (view === 'my-social') {
      router.push('/my-social');
      return;
    }
    if (view === 'my-style') {
      router.push('/my-style');
      return;
    }
    if (view === 'calendar') {
      router.push('/calendar');
      return;
    }
    if (view === 'predict') {
      router.push('/predict');
      return;
    }
    if (view === 'drafts') {
      router.push('/drafts');
      return;
    }
    if (view === 'feeds') {
      router.push('/feeds');
      return;
    }
    if (view === 'brand-kit') {
      router.push('/brand-kit');
      return;
    }
    if (view === 'trend-radar') {
      // Direct dashboard view
      if (pathname !== '/') {
        router.push('/?view=trend-radar');
        return;
      }
    }

    // If we are on a different page (like /screens) and trying to navigate to a dashboard view
    if (pathname !== '/') {
      router.push(`/?view=${view}`);
      return;
    }

    // Otherwise, standard onNavigate behavior if it exists
    if (onNavigate) {
      onNavigate(view);
    }
  };

  const isActive = (view) => {
    if (view === 'scripts') return pathname === '/screens';

    if (view === 'watchlist') return pathname === '/watchlist';
    if (view === 'my-social') return pathname === '/my-social';
    if (view === 'my-style') return pathname === '/my-style';
    if (view === 'calendar') return pathname === '/calendar';
    if (view === 'predict') return pathname === '/predict';
    if (view === 'drafts') return pathname === '/drafts';
    if (view === 'feeds') return pathname === '/feeds';
    if (view === 'brand-kit') return pathname === '/brand-kit';
    if (view === 'trend-radar') return pathname === '/' && currentView === 'trend-radar';

    // Default dashboard views
    if (pathname === '/') return currentView === view;

    return false;
  };

  return (
    <nav className={`sidebar-nav ${isCollapsed ? 'collapsed' : ''}`}>
      <div className="nav-header">
        <h1 className="nav-logo">Channels Analytics</h1>
        <button
          className="nav-toggle-btn"
          onClick={onToggle}
          aria-label={isCollapsed ? "Expand sidebar" : "Collapse sidebar"}
          title={isCollapsed ? "Expand sidebar" : "Collapse sidebar"}
        >
          <i className="fa-solid fa-chevron-left"></i>
        </button>
      </div>
      <div className="nav-items">
        <button
          className={`nav-item ${isActive('dashboard') ? 'active' : ''}`}
          onClick={() => handleNavigation('dashboard')}
          title={isCollapsed ? "Home" : ""}
        >
          <i className="fa-solid fa-house"></i>
          <span>Home</span>
        </button>
        <button
          className={`nav-item ${isActive('channels') ? 'active' : ''}`}
          onClick={() => handleNavigation('channels')}
          title={isCollapsed ? "Channels" : ""}
        >
          <i className="fa-solid fa-user-group"></i>
          <span>Channels</span>
        </button>
        <button
          className={`nav-item ${isActive('watchlist') ? 'active' : ''}`}
          onClick={() => handleNavigation('watchlist')}
          title={isCollapsed ? "Watchlist" : ""}
        >
          <i className="fa-solid fa-binoculars"></i>
          <span>Watchlist</span>
        </button>
        <button
          className={`nav-item ${isActive('my-social') ? 'active' : ''}`}
          onClick={() => handleNavigation('my-social')}
          title={isCollapsed ? "My Social" : ""}
        >
          <i className="fa-solid fa-link"></i>
          <span>My Social</span>
        </button>
        <button
          className={`nav-item ${isActive('my-style') ? 'active' : ''}`}
          onClick={() => handleNavigation('my-style')}
          title={isCollapsed ? "My Style" : ""}
        >
          <i className="fa-solid fa-pen-nib"></i>
          <span>My Style</span>
        </button>
        <button
          className={`nav-item ${isActive('calendar') ? 'active' : ''}`}
          onClick={() => handleNavigation('calendar')}
          title={isCollapsed ? "Calendar" : ""}
        >
          <i className="fa-solid fa-calendar-days"></i>
          <span>Calendar</span>
        </button>
        <button
          className={`nav-item ${isActive('trend-radar') ? 'active' : ''}`}
          onClick={() => handleNavigation('trend-radar')}
          title={isCollapsed ? "Trend Radar" : ""}
        >
          <i className="fa-solid fa-arrow-trend-up"></i>
          <span>Trend Radar</span>
        </button>
        <button
          className={`nav-item ${isActive('predict') ? 'active' : ''}`}
          onClick={() => handleNavigation('predict')}
          title={isCollapsed ? "Predict" : ""}
        >
          <i className="fa-solid fa-wand-magic-sparkles"></i>
          <span>Predict</span>
        </button>
        <button
          className={`nav-item ${isActive('drafts') ? 'active' : ''}`}
          onClick={() => handleNavigation('drafts')}
          title={isCollapsed ? "Drafts" : ""}
        >
          <i className="fa-solid fa-inbox"></i>
          <span>Drafts</span>
        </button>
        <button
          className={`nav-item ${isActive('feeds') ? 'active' : ''}`}
          onClick={() => handleNavigation('feeds')}
          title={isCollapsed ? "RSS Feeds" : ""}
        >
          <i className="fa-solid fa-rss"></i>
          <span>RSS Feeds</span>
        </button>
        <button
          className={`nav-item ${isActive('scripts') ? 'active' : ''}`}
          onClick={() => handleNavigation('scripts')}
          title={isCollapsed ? "Scripts" : ""}
        >
          <i className="fa-solid fa-file-lines"></i>
          <span>Scripts</span>
        </button>
        <button
          className={`nav-item ${isActive('videos') ? 'active' : ''}`}
          onClick={() => handleNavigation('videos')}
          title={isCollapsed ? "Videos" : ""}
        >
          <i className="fa-solid fa-video"></i>
          <span>Videos</span>
        </button>
        <button
          className={`nav-item ${isActive('outliers') ? 'active' : ''}`}
          onClick={() => handleNavigation('outliers')}
          title={isCollapsed ? "Outliers" : ""}
        >
          <i className="fa-solid fa-chart-line"></i>
          <span>Outliers</span>
        </button>

        <button
          className={`nav-item ${isActive('brand-kit') ? 'active' : ''}`}
          onClick={() => handleNavigation('brand-kit')}
          title={isCollapsed ? "Brand Kit" : ""}
        >
          <i className="fa-solid fa-palette"></i>
          <span>Brand Kit</span>
        </button>
      </div>
      <div className="nav-footer">
        <button className="nav-item" onClick={onOpenSettings} title={isCollapsed ? "Settings" : ""}>
          <i className="fa-solid fa-gear"></i>
          <span>Settings</span>
        </button>
      </div>
    </nav>
  );
}


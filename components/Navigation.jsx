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
    if (view === 'campaigns') {
      router.push('/campaigns');
      return;
    }

    // If we are on the screens page and trying to navigate to a dashboard view
    if (pathname === '/screens') {
      router.push(`/?view=${view}`);
      // We can't immediately set the view on the other page, but the default page.js loads dashboard
      return;
    }

    // Otherwise, standard onNavigate behavior if it exists
    if (onNavigate) {
      onNavigate(view);
    }
  };

  const isActive = (view) => {
    if (view === 'scripts') {
      return pathname === '/screens';
    }
    if (view === 'campaigns') {
      return pathname === '/campaigns';
    }
    // If we are on screens page, no other tab should be active (unless we want to consider something else)
    if (pathname === '/screens') return false;

    return currentView === view;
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
          className={`nav-item ${isActive('campaigns') ? 'active' : ''}`}
          onClick={() => handleNavigation('campaigns')}
          title={isCollapsed ? "Campaigns" : ""}
        >
          <i className="fa-solid fa-bullhorn"></i>
          <span>Campaigns</span>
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


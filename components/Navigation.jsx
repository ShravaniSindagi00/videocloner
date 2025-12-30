"use client";
import { Suspense } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";

const DASHBOARD_VIEWS = ["dashboard", "trend-radar", "videos", "outliers", "channels", 'daily-ideas', 'keywords', 'audit', 'optimize', 'revenue', 'my-social'];

function NavigationContent({
  currentView,
  onNavigate,
  onOpenSettings,
  isCollapsed,
  onToggle,
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const activeView = searchParams?.get("view") || null;

  const handleNavigation = (view) => {
    // -------- DASHBOARD VIEWS (?view=) --------
    if (DASHBOARD_VIEWS.includes(view)) {
      if (pathname !== '/') {
        router.push(`/?view=${view}`);
      } else {
        onNavigate?.(view);
      }
      return;
    }

    if (view === "scripts") {
      router.push("/screens");
      return;
    }

    if (view === "watchlist") {
      router.push("/watchlist");
      return;
    }

    if (view === "my-social") {
      router.push("/my-social");
      return;
    }

    if (view === "my-style") {
      router.push("/my-style");
      return;
    }

    if (view === "calendar") {
      router.push("/calendar");
      return;
    }

    if (view === "predict") {
      router.push("/predict");
      return;
    }

    if (view === "drafts") {
      router.push("/drafts");
      return;
    }

    if (view === "feeds") {
      router.push("/feeds");
      return;
    }

    if (view === "brand-kit") {
      router.push("/brand-kit");
      return;
    }

    // Otherwise, standard onNavigate behavior if it exists
    if (onNavigate) {
      onNavigate(view);
    }
  };

  const isActive = (view) => {
    // Dashboard views
    if (pathname === "/") {
      return activeView === view || currentView === view;
    }

    // Route based / Fallbacks
    if (view === "channels") return pathname.startsWith("/channels");
    if (view === "scripts") return pathname === "/screens";
    if (view === "watchlist") return pathname === "/watchlist";
    if (view === "my-social") return pathname === "/my-social";
    if (view === "my-style") return pathname === "/my-style";
    if (view === "calendar") return pathname === "/calendar";
    if (view === "predict") return pathname === "/predict";
    if (view === "drafts") return pathname === "/drafts";
    if (view === "feeds") return pathname === "/feeds";
    if (view === "brand-kit") return pathname === "/brand-kit";

    return false;
  };

  return (
    <nav className={`sidebar-nav ${isCollapsed ? "collapsed" : ""}`}>
      <div className="nav-header">
        <h1 className="nav-logo">Channels Analytics</h1>
        <button
          className="nav-toggle-btn"
          onClick={onToggle}
          aria-label={isCollapsed ? "Expand sidebar" : "Collapse sidebar"}
        >
          <i className="fa-solid fa-chevron-left"></i>
        </button>
      </div>

      <div className="nav-items">
        <button
          className={`nav-item ${isActive("dashboard") ? "active" : ""}`}
          onClick={() => handleNavigation("dashboard")}
        >
          <i className="fa-solid fa-house"></i>
          <span>Home</span>
        </button>

        <button
          className={`nav-item ${isActive("channels") ? "active" : ""}`}
          onClick={() => handleNavigation("channels")}
        >
          <i className="fa-solid fa-user-group"></i>
          <span>Channels</span>
        </button>

        <button
          className={`nav-item ${isActive("watchlist") ? "active" : ""}`}
          onClick={() => handleNavigation("watchlist")}
        >
          <i className="fa-solid fa-binoculars"></i>
          <span>Watchlist</span>
        </button>

        <button
          className={`nav-item ${isActive("my-social") ? "active" : ""}`}
          onClick={() => handleNavigation("my-social")}
        >
          <i className="fa-solid fa-link"></i>
          <span>My Social</span>
        </button>

        <button
          className={`nav-item ${isActive("my-style") ? "active" : ""}`}
          onClick={() => handleNavigation("my-style")}
        >
          <i className="fa-solid fa-pen-nib"></i>
          <span>My Style</span>
        </button>

        <button
          className={`nav-item ${isActive("calendar") ? "active" : ""}`}
          onClick={() => handleNavigation("calendar")}
        >
          <i className="fa-solid fa-calendar-days"></i>
          <span>Calendar</span>
        </button>

        <button
          className={`nav-item ${isActive("trend-radar") ? "active" : ""}`}
          onClick={() => handleNavigation("trend-radar")}
        >
          <i className="fa-solid fa-arrow-trend-up"></i>
          <span>Trend Radar</span>
        </button>

        <button
          className={`nav-item ${isActive("predict") ? "active" : ""}`}
          onClick={() => handleNavigation("predict")}
        >
          <i className="fa-solid fa-wand-magic-sparkles"></i>
          <span>Predict</span>
        </button>

        <button
          className={`nav-item ${isActive("drafts") ? "active" : ""}`}
          onClick={() => handleNavigation("drafts")}
        >
          <i className="fa-solid fa-inbox"></i>
          <span>Drafts</span>
        </button>

        <button
          className={`nav-item ${isActive("feeds") ? "active" : ""}`}
          onClick={() => handleNavigation("feeds")}
        >
          <i className="fa-solid fa-rss"></i>
          <span>RSS Feeds</span>
        </button>

        <button
          className={`nav-item ${isActive("scripts") ? "active" : ""}`}
          onClick={() => handleNavigation("scripts")}
        >
          <i className="fa-solid fa-file-lines"></i>
          <span>Scripts</span>
        </button>

        <button
          className={`nav-item ${isActive("videos") ? "active" : ""}`}
          onClick={() => handleNavigation("videos")}
        >
          <i className="fa-solid fa-video"></i>
          <span>Videos</span>
        </button>

        <button
          className={`nav-item ${isActive('daily-ideas') ? 'active' : ''}`}
          onClick={() => handleNavigation('daily-ideas')}
          title={isCollapsed ? "Daily Ideas" : ""}
        >
          <i className="fa-solid fa-lightbulb" style={{ color: isActive('daily-ideas') ? 'inherit' : '#eab308' }}></i>
          <span>Daily Ideas</span>
        </button>
        <button
          className={`nav-item ${isActive('keywords') ? 'active' : ''}`}
          onClick={() => handleNavigation('keywords')}
          title={isCollapsed ? "Keywords" : ""}
        >
          <i className="fa-solid fa-key" style={{ color: isActive('keywords') ? 'inherit' : '#6366f1' }}></i>
          <span>Keywords</span>
        </button>
        <button
          className={`nav-item ${isActive('audit') ? 'active' : ''}`}
          onClick={() => handleNavigation('audit')}
          title={isCollapsed ? "Channel Audit" : ""}
        >
          <i className="fa-solid fa-clipboard-check" style={{ color: isActive('audit') ? 'inherit' : '#3b82f6' }}></i>
          <span>Channel Audit</span>
        </button>
        <button
          className={`nav-item ${isActive('optimize') ? 'active' : ''}`}
          onClick={() => handleNavigation('optimize')}
          title={isCollapsed ? "Optimize" : ""}
        >
          <i className="fa-solid fa-wand-magic-sparkles" style={{ color: isActive('optimize') ? 'inherit' : '#db2777' }}></i>
          <span>Optimize</span>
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
          className={`nav-item ${isActive("brand-kit") ? "active" : ""}`}
          onClick={() => handleNavigation("brand-kit")}
        >
          <i className="fa-solid fa-palette"></i>
          <span>Brand Kit</span>
        </button>

        <button
          className={`nav-item ${isActive('revenue') ? 'active' : ''}`}
          onClick={() => handleNavigation('revenue')}
          title={isCollapsed ? "Revenue" : ""}
        >
          <i className="fa-solid fa-vault" style={{ color: isActive('revenue') ? 'inherit' : '#10b981' }}></i>
          <span>The Vault</span>
        </button>


      </div>

      <div className="nav-footer">
        <button
          className="nav-item"
          onClick={async () => {
            try {
              await fetch('/api/auth/logout', { method: 'POST' });
              router.push('/sign-in');
            } catch (err) {
              console.error('Logout failed', err);
            }
          }}
        >
          <i className="fa-solid fa-right-from-bracket"></i>
          <span>Log Out</span>
        </button>
        <button className="nav-item" onClick={onOpenSettings}>
          <i className="fa-solid fa-gear"></i>
          <span>Settings</span>
        </button>
      </div>
    </nav>
  );
}

export default function Navigation(props) {
  return (
    <Suspense fallback={<NavigationSkeleton {...props} />}>
      <NavigationContent {...props} />
    </Suspense>
  );
}

// Skeleton component to show while loading
function NavigationSkeleton({ isCollapsed, onToggle, onOpenSettings }) {
  return (
    <nav className={`sidebar-nav ${isCollapsed ? "collapsed" : ""}`}>
      <div className="nav-header">
        <h1 className="nav-logo">Channels Analytics</h1>
        <button
          className="nav-toggle-btn"
          onClick={onToggle}
          aria-label={isCollapsed ? "Expand sidebar" : "Collapse sidebar"}
        >
          <i className="fa-solid fa-chevron-left"></i>
        </button>
      </div>

      <div className="nav-items">
        {/* Skeleton nav items */}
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

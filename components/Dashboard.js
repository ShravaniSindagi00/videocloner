'use client';

export default function Dashboard({ onNavigate }) {
  return (
    <div className="welcome-container">
      <div className="welcome-header">
        <div style={{ fontSize: '16px', color: '#666', marginBottom: '8px' }}>👋 Hello, Joshua</div>
        <h2>What do you want to do today?</h2>
      </div>
      
      <div className="action-cards-row">
        <div 
          className="action-card" 
          onClick={() => onNavigate('channels')}
        >
          <div className="action-icon">
            <i className="fa-solid fa-user-group"></i>
          </div>
          <h3>Track your favorite channels</h3>
          <p>To learn from their success</p>
          <i className="fa-solid fa-arrow-right" style={{ marginTop: '20px', fontSize: '12px', opacity: 0.3 }}></i>
        </div>
        
        <div 
          className="action-card" 
          onClick={() => onNavigate('videos')}
        >
          <div className="action-icon" style={{ color: '#22c55e' }}>
            <i className="fa-solid fa-video"></i>
          </div>
          <h3>Discover viral videos</h3>
          <p>And extract winning patterns</p>
          <i className="fa-solid fa-arrow-right" style={{ marginTop: '20px', fontSize: '12px', opacity: 0.3 }}></i>
        </div>
        
        <div className="action-card">
          <div className="action-icon" style={{ color: '#a855f7' }}>
            <i className="fa-solid fa-file-lines"></i>
          </div>
          <h3>Write winning scripts</h3>
          <p>Using proven hooks and styles</p>
          <i className="fa-solid fa-arrow-right" style={{ marginTop: '20px', fontSize: '12px', opacity: 0.3 }}></i>
        </div>
      </div>
    </div>
  );
}


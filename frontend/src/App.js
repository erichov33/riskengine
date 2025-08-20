import React, { useState, useEffect } from 'react';
import './App.css';

function App() {
  const [healthStatus, setHealthStatus] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Check backend health on component mount
    fetch('/api/health')
      .then(response => response.json())
      .then(data => {
        setHealthStatus(data);
        setLoading(false);
      })
      .catch(error => {
        console.error('Health check failed:', error);
        setLoading(false);
      });
  }, []);

  return (
    <div className="App">
      <header className="App-header">
        <div className="logo-container">
          <h1>🛡️ Zinduka Risk Platform</h1>
          <p className="tagline">Advanced Risk Assessment for Financial Services</p>
        </div>
        
        <div className="status-container">
          {loading ? (
            <div className="status-item loading">
              <span className="status-indicator">⏳</span>
              <span>Checking system status...</span>
            </div>
          ) : healthStatus ? (
            <div className={`status-item ${healthStatus.status}`}>
              <span className="status-indicator">
                {healthStatus.status === 'healthy' ? '✅' : 
                 healthStatus.status === 'degraded' ? '⚠️' : '❌'}
              </span>
              <span>System Status: {healthStatus.status}</span>
              {healthStatus.warnings && (
                <div className="warnings">
                  {healthStatus.warnings.map((warning, index) => (
                    <div key={index} className="warning">{warning}</div>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <div className="status-item error">
              <span className="status-indicator">❌</span>
              <span>Unable to connect to backend</span>
            </div>
          )}
        </div>

        <div className="features-grid">
          <div className="feature-card">
            <h3>🔍 Risk Assessment</h3>
            <p>Advanced algorithms for comprehensive risk evaluation</p>
          </div>
          <div className="feature-card">
            <h3>📊 Analytics Dashboard</h3>
            <p>Real-time insights and risk statistics</p>
          </div>
          <div className="feature-card">
            <h3>📋 Application Management</h3>
            <p>Streamlined loan application processing</p>
          </div>
          <div className="feature-card">
            <h3>📄 Document Processing</h3>
            <p>Secure document upload and verification</p>
          </div>
        </div>

        <div className="api-info">
          <h3>🔗 API Endpoints</h3>
          <div className="endpoints-grid">
            <div className="endpoint">
              <code>GET /api/health</code>
              <span>System health check</span>
            </div>
            <div className="endpoint">
              <code>POST /api/auth/login</code>
              <span>User authentication</span>
            </div>
            <div className="endpoint">
              <code>GET /api/applications</code>
              <span>List applications</span>
            </div>
            <div className="endpoint">
              <code>POST /api/risk/assessment</code>
              <span>Risk evaluation</span>
            </div>
          </div>
        </div>
      </header>
    </div>
  );
}

export default App;
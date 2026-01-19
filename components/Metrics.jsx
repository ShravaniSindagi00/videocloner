import { useState, useEffect } from 'react';
import { formatNumber } from "@/lib/utils";
export default function Metrics({ video, engPercent }) {

  const [subscriberCount, setSubscriberCount] = useState(video.subscriberCount || video.stats?.subCount || 0);

  useEffect(() => {
    const fetchSubscriberCount = async () => {
      if (video.platform === 'youtube' && video.channelTitle) {
        try {
          const res = await fetch(`/api/youtube/channel?q=${encodeURIComponent(video.channelTitle)}`);
          if (res.ok) {
            const data = await res.json();
            setSubscriberCount(data.subscriberCount);
          }
        } catch (error) {
          console.error('Failed to fetch subscriber count:', error);
        }
      } else if ((video.platform === 'instagram')) {
        setSubscriberCount(video.authorFollowers || video.stats?.subCount || 0);
      }
    };

    fetchSubscriberCount();
  }, [video.channelTitle, video.platform]);
  const containerStyle = {
    background: "white",
    border: "1px solid #e5e7eb",
    borderRadius: "12px",
    padding: "24px",
  };

  const headerStyle = {
    fontSize: "18px",
    fontWeight: 600,
    marginBottom: "16px",
    display: "flex",
    alignItems: "center",
    gap: "8px",
    color: "#111827",
  };

  const gridStyle = {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))",
    gap: "16px",
  };

  const metricRowBase = {
    padding: "16px",
    borderRadius: "8px",
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
  };

  const metricContentStyle = {
    fontWeight: 500,
    display: "flex",
    alignItems: "center",
    gap: "8px",
  };

  const styles = {
    green: { ...metricRowBase, background: "#f0fdf4", color: "#166534" },
    blue: { ...metricRowBase, background: "#eff6ff", color: "#1e40af" },
    orange: { ...metricRowBase, background: "#fff7ed", color: "#9a3412" },
    purple: { ...metricRowBase, background: "#faf5ff", color: "#7c3aed" },
    gray: { ...metricRowBase, background: "#f9fafb", color: "#374151" },
  };
  
  const commentsStyle = {
    padding: "12px 16px",
    background: "#f9fafb",
    borderRadius: "8px",
    fontSize: "14px",
    color: "#374151",
    gridColumn: "1 / -1",
    display: "flex",
    alignItems: "center",
    gap: "8px",
  };

  return (
    <div id="section-metrics">
      <div style={containerStyle}>
        <h3 style={headerStyle}>
          <i
            className="fa-solid fa-chart-simple"
            style={{ color: "#2563eb" }}
          ></i>{" "}
          Metrics
        </h3>

        <div style={gridStyle}>
          <div style={styles.green}>
            <div style={metricContentStyle}>
              <i className="fa-solid fa-arrow-trend-up"></i>{" "}
              {video.metrics.multiplier}x outlier score
            </div>
          </div>
          <div style={styles.blue}>
            <div style={metricContentStyle}>
              <i className="fa-regular fa-eye"></i> {formatNumber(video.views)}{" "}
              views
            </div>
          </div>
          <div style={styles.orange}>
            <div style={metricContentStyle}>
              <i className="fa-solid fa-fire"></i> {engPercent}% engagement rate
            </div>
          </div>
          <div style={styles.purple}>
            <div style={metricContentStyle}>
              <i className="fa-regular fa-thumbs-up"></i>{" "}
              {formatNumber(video.likes)} likes
            </div>
          </div>

          <div style={commentsStyle}>
            <i className="fa-regular fa-comment"></i>{" "}
            {formatNumber(video.comments)} comments
          </div>
          <div style={{ ...styles.gray, gridColumn: "1 / -1" }}>
            <div style={metricContentStyle}>
              <i className="fa-solid fa-user-group"></i>{" "}
              {formatNumber(subscriberCount)} channel followers
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

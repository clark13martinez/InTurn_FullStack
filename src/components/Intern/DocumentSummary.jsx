import { useState, useEffect } from "react";
import { internAPI } from "../../services/api";
import "../../styles/dashboard.css";

export default function DocumentsSummary() {
  const [counts, setCounts] = useState({
    pending: 0,
    approved: 0,
    rejected: 0
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchCounts = async () => {
      try {
        const res = await internAPI.getReports();
        const docs = res.data;
        
        setCounts({
          pending: docs.filter(d => d.status === "Pending").length,
          approved: docs.filter(d => d.status === "Verified").length,
          rejected: docs.filter(d => d.status === "Rejected").length
        });
      } catch (error) {
        console.error("Error fetching document counts:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchCounts();
  }, []);

  return (
    <div className="card documents-summary-card">
      <div className="documents-summary-left">
        <h4>Documents</h4>
        <span>Submitted</span>
      </div>

      <div className="documents-summary-divider" />

      <div className="documents-summary-stats">
        <div>
          <p className="stat-value">{loading ? "..." : counts.pending}</p>
          <p className="stat-label pending">Pending</p>
        </div>

        <div>
          <p className="stat-value">{loading ? "..." : counts.approved}</p>
          <p className="stat-label approved">Approved</p>
        </div>

        <div>
          <p className="stat-value">{loading ? "..." : counts.rejected}</p>
          <p className="stat-label rejected">Rejected</p>
        </div>
      </div>
    </div>
  );
}

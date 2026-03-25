import { FaFileAlt, FaCheckCircle, FaExclamationCircle, FaTimesCircle } from "react-icons/fa";
import { useState, useEffect } from "react";
import { internAPI } from "../../services/api";
import "../../styles/dashboard.css";

export default function SubmissionStatus() {
  const [submissions, setSubmissions] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchSubmissions = async () => {
      try {
        const res = await internAPI.getReports();
        
        // Get today's date string (YYYY-MM-DD)
        const today = new Date().toISOString().split('T')[0];

        // Filter for Daily Reports submitted TODAY and sort by newest first
        const todayReports = res.data
          .filter(s => {
            const reportDate = new Date(s.created_at).toISOString().split('T')[0];
            return s.type === 'Daily Report' && reportDate === today;
          })
          .sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
          
        setSubmissions(todayReports);
      } catch (error) {
        console.error("Error fetching submissions:", error);
      } finally {
        setLoading(false);
      }
    };
    fetchSubmissions();
  }, []);

  const getStatusInfo = (status) => {
    switch (status) {
      case 'Verified':
        return { label: "Approved", icon: <FaCheckCircle className="status-icon verified" /> };
      case 'Rejected':
        return { label: "Rejected", icon: <FaTimesCircle className="status-icon rejected" /> };
      case 'Pending':
      default:
        return { label: "Pending", icon: <FaExclamationCircle className="status-icon pending" /> };
    }
  };

  return (
    <div className="card submission-card">
      <h3>Today's Daily Reports</h3>

      <div className="submission-list">
        {loading ? (
          <p style={{ opacity: 0.6 }}>Loading reports...</p>
        ) : submissions.length === 0 ? (
          <p style={{ opacity: 0.6 }}>No daily reports submitted today.</p>
        ) : (
          submissions.map((sub) => {
            const statusInfo = getStatusInfo(sub.status);
            return (
              <div key={sub.document_id} className="submission-item">
                <div className="submission-left">
                  <FaFileAlt className="submission-icon" />
                  <div className="submission-info">
                    <h4>{sub.DailyReport?.report_title || sub.file_name || 'Daily Report'}</h4>
                  </div>
                </div>

                <div className="submission-right" style={{ flexDirection: 'column', alignItems: 'flex-end', gap: '4px' }}>
                  <div className="status-wrapper" style={{ margin: 0 }}>
                    {statusInfo.icon}
                    <span className={`status-text ${sub.status.toLowerCase()}`} style={{ fontSize: '12px' }}>
                      {statusInfo.label}
                    </span>
                  </div>
                  <span className="submission-time" style={{ fontSize: '11px' }}>
                    {new Date(sub.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </span>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}

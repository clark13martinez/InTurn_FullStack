import { FaClock } from "react-icons/fa";
import { useAttendance } from "../../context/AttendanceContext";
import { useState } from "react";

export default function AttendanceTracker() {
  const { todayRecord, timeIn, timeOut, loading } = useAttendance();

  const today = new Date().toLocaleDateString('en-US', { 
    weekday: 'long', 
    year: 'numeric', 
    month: 'long', 
    day: 'numeric' 
  });

  const [toast, setToast] = useState({
    show: false,
    message: "",
    type: "success"
  });

  const [actionLoading, setActionLoading] = useState(false);

  const handleAttendanceAction = async () => {
    setActionLoading(true);
    let result;
    
    if (!todayRecord) {
      result = await timeIn();
    } else if (!todayRecord.time_out) {
      result = await timeOut();
    }

    if (result?.success) {
      showToast(
        !todayRecord ? "Time in recorded successfully!" : "Time out recorded successfully!", 
        "success"
      );
    } else if (result?.message) {
      showToast(result.message, "error");
    }
    setActionLoading(false);
  };

  const showToast = (message, type = "success") => {
    setToast({ show: true, message, type });
    setTimeout(() => {
      setToast({ show: false, message: "", type: "success" });
    }, 3000);
  };

  const formatTime = (timeString) => {
    if (!timeString) return "—";
    // Assuming HH:mm:ss format from backend
    try {
      const [hours, minutes] = timeString.split(':');
      const date = new Date();
      date.setHours(parseInt(hours), parseInt(minutes));
      return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    } catch (e) {
      return timeString;
    }
  };

  const getButtonText = () => {
    if (actionLoading) return "Processing...";
    if (!todayRecord) return "Time In";
    if (!todayRecord.time_out) return "Time Out";
    return "Timed Out";
  };

  if (loading && !todayRecord) {
    return <div className="card attendance-card p-8 text-center">Loading tracker...</div>;
  }

  return (
    <>
      <div className="card attendance-card">
        <h3>Attendance Tracker</h3>
        <div className="card-body">
          <div className="attendance-body">
            <div className="attendance-left">
              <div className="attendance-row">
                <span className="label">Today:</span>
                <span>{today}</span>
              </div>
              <div className="attendance-row">
                <span className="label">Time in:</span>
                <span>{formatTime(todayRecord?.time_in)}</span>
              </div>
              <div className="attendance-row">
                <span className="label">Time out:</span>
                <span>{formatTime(todayRecord?.time_out)}</span>
              </div>
              <div className="attendance-row muted">
                <span className="label">Status:</span>
                <span className={`status-${todayRecord?.status?.toLowerCase() || 'none'}`}>
                  {todayRecord?.status || "Not Recorded"}
                </span>
              </div>
            </div>

            <div className="attendance-right">
              <div className="attendance-metric">
                <FaClock />
                <div>
                  <p className="metric-label">{!todayRecord ? "Time in" : todayRecord.time_out ? "Total Hours" : "Timed In at"}</p>
                  <p className="metric-value">
                    {!todayRecord 
                      ? "--:--" 
                      : todayRecord.time_out 
                        ? `${todayRecord.total_hours} hrs`
                        : formatTime(todayRecord.time_in)}
                  </p>
                </div>
              </div>

              <button
                className={`primary-btn full-width ${todayRecord?.time_out ? 'disabled' : ''}`}
                onClick={handleAttendanceAction}
                disabled={actionLoading || (todayRecord && todayRecord.time_out)}
              >
                {getButtonText()}
              </button>
            </div>
          </div>
        </div>
      </div>

      {toast.show && (
        <div className={`toast ${toast.type}`}>
          {toast.message}
        </div>
      )}
    </>
  );
}

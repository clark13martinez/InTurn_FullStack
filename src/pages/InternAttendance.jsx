import WelcomeCard from "../components/Intern/WelcomeCard";
import MonthlySummary from "../components/Intern/MonthlySummary";
import MonthlyOverallSummary from "../components/Intern/MonthlyOverallSummary";
import { useAttendance } from "../context/AttendanceContext";

import { useEffect } from "react";
import { useState } from "react";

import "../styles/attendance.css";

export default function InternAttendance() {
  const [activeTab, setActiveTab] = useState("history");
  const [activeFilter, setActiveFilter] = useState("all");
  const [currentPage, setCurrentPage] = useState(1);
  const ITEMS_PER_PAGE = 5;

  const [toast, setToast] = useState({
    show: false,
    message: "",
    type: "success"
  });

  const { attendance, todayRecord, timeOut, refreshData, metrics } = useAttendance();

  useEffect(() => {
    refreshData();
  }, [refreshData]);

  const currentMonth = new Date().getMonth();
  const currentYear = new Date().getFullYear();

  const monthlyRecords = attendance.filter(record => {
    const recordDate = new Date(record.work_date);
    return (
      recordDate.getMonth() === currentMonth &&
      recordDate.getFullYear() === currentYear
    );
  });

  const weekdays = getWeekdaysInMonth(currentYear, currentMonth);

  const recordedDates = monthlyRecords.map(r =>
    new Date(r.work_date).toDateString()
  );

  const monthlyAbsent = weekdays.filter(day =>
    !recordedDates.includes(day.toDateString())
  ).length;

  const monthlyHours = monthlyRecords.reduce((total, record) => {
    return total + (Number(record.total_hours) || 0);
  }, 0);

  const monthlyPresent = monthlyRecords.filter(r => r.status === 'Present').length;
  const monthlyUndertime = monthlyRecords.filter(r => r.status === 'Undertime').length;

  function getWeekdaysInMonth(year, month) {
    const dates = [];
    const date = new Date(year, month, 1);
    while (date.getMonth() === month) {
      const day = date.getDay();
      if (day !== 0 && day !== 6) { 
        dates.push(new Date(date));
      }
      date.setDate(date.getDate() + 1);
    }
    return dates;
  }

  const formatTime = (timeString) => {
    if (!timeString) return "—";
    try {
      const [hours, minutes] = timeString.split(':');
      const date = new Date();
      date.setHours(parseInt(hours), parseInt(minutes));
      return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    } catch (e) {
      return timeString;
    }
  };

  const filteredAttendance =
    activeFilter === "all"
      ? attendance
      : attendance.filter(row => {
        return row.status?.toLowerCase() === activeFilter.toLowerCase();
      });

  const totalPages = Math.ceil(filteredAttendance.length / ITEMS_PER_PAGE);

  const paginatedAttendance = filteredAttendance.slice(
    (currentPage - 1) * ITEMS_PER_PAGE,
    currentPage * ITEMS_PER_PAGE
  );

  useEffect(() => {
    setCurrentPage(1);
  }, [activeFilter]);

  const handleTimeOut = async () => {
    const result = await timeOut();
    if (result.success) {
      showToast("Time out recorded successfully!", "success");
    } else {
      showToast(result.message || "Failed to record time out.", "error");
    }
  };

  const showToast = (message, type = "success") => {
    setToast({ show: true, message, type });
    setTimeout(() => {
      setToast({ show: false, message: "", type: "success" });
    }, 3000);
  };

  return (
    <div className="attendance-page">
      <WelcomeCard title="Attendance" subtitle={new Date().toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })} />

      {activeTab === "history" && (
        <div className="card attendance-history-prototype">
          <div className="history-section time-section">
            <div className="section-title">Time in:</div>
            <div className="time-content-wrapper">
              <div className="time-circle">
                <div className="time-icon">🕒</div>
                <div className="time-value">
                  {formatTime(todayRecord?.time_in)}
                </div>
              </div>
              <div className="section-sub success">
                {todayRecord ? "Time in recorded!" : ""}
              </div>
            </div>
          </div>

          <div className="history-section total-section">
            <div className="section-title">Total Hours (All Time)</div>
            <div className="section-value">
              {metrics.totalRendered} hours
            </div>
            <button
              className="time-action-btn"
              onClick={handleTimeOut}
              disabled={!todayRecord || !!todayRecord.time_out}
            >
              {todayRecord?.time_out ? "Timed Out" : "Time Out"}
            </button>
          </div>

          <div className="history-section worked-section">
            <div className="section-title">Hours Worked Today</div>
            <div className="worked-row">
              <div className="worked-hours-box">
                {todayRecord?.total_hours || "0.00"} Hours
              </div>
              <div className={`worked-status ${todayRecord?.status?.toLowerCase() || 'absent'}`}>
                {todayRecord?.status || "Absent"}
              </div>
            </div>
            <div className="status-legend">
              <span className="legend ontime">Present</span>
            </div>
          </div>
        </div>
      )}

      {activeTab === "monthly" && (
        <MonthlyOverallSummary
          hours={monthlyHours.toFixed(2)}
          absent={monthlyAbsent}
          ontime={monthlyPresent}
          undertime={monthlyUndertime}
        />
      )}

      <div className="card attendance-table-card">
        <div className="attendance-header">
          <div className="tabs">
            <button className={`tab ${activeTab === "history" ? "active" : ""}`} onClick={() => setActiveTab("history")}>Attendance History</button>
            <button className={`tab ${activeTab === "monthly" ? "active" : ""}`} onClick={() => setActiveTab("monthly")}>Monthly Summary</button>
          </div>
          {activeTab === "history" && (
            <select className="filter-select" value={activeFilter} onChange={(e) => setActiveFilter(e.target.value)}>
              <option value="all">All</option>
              <option value="present">Present</option>
            </select>
          )}
        </div>

        {activeTab === "history" && (
          <div className="attendance-table-wrapper">
            <table className="attendance-table">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Time In</th>
                  <th>Time Out</th>
                  <th>Hours Worked</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {paginatedAttendance.map((row, i) => (
                  <tr key={i}>
                    <td>{row.work_date}</td>
                    <td>{formatTime(row.time_in)}</td>
                    <td>{formatTime(row.time_out)}</td>
                    <td>{row.total_hours || "0.00"}</td>
                    <td>
                      <span className="state-pill small present">
                        Present
                      </span>
                    </td>
                  </tr>
                ))}
                {filteredAttendance.length === 0 && (
                  <tr>
                    <td colSpan="5" style={{ textAlign: "center", opacity: 0.6 }}>No records found</td>
                  </tr>
                )}
              </tbody>
            </table>
            {totalPages > 1 && (
              <div className="pagination">
                <button disabled={currentPage === 1} onClick={() => setCurrentPage(prev => prev - 1)}>Prev</button>
                <span>{currentPage} of {totalPages}</span>
                <button disabled={currentPage === totalPages} onClick={() => setCurrentPage(prev => prev + 1)}>Next</button>
              </div>
            )}
          </div>
        )}
        {activeTab === "monthly" && <MonthlySummary records={attendance} />}
      </div>

      {toast.show && (
        <div className={`toast ${toast.type}`}>{toast.message}</div>
      )}
    </div>
  );
}

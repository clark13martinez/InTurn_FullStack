import { useAttendance } from "../../context/AttendanceContext";

export default function AttendanceSummary() {
  const { metrics } = useAttendance();

  return (
    <div className="card attendance-summary-card">
      <div>
        <h4>Present</h4>
        <p>{metrics.totalPresent} days</p>
      </div>

      <div>
        <h4>Total Rendered</h4>
        <p>{metrics.totalRendered} hrs</p>
      </div>

      <div>
        <h4>Required</h4>
        <p>{metrics.requiredHours} hrs</p>
      </div>

      <div>
        <h4>Remaining</h4>
        <p style={{ color: "var(--danger)" }}>{metrics.remainingHours} hrs</p>
      </div>
    </div>
  );
}

import { createContext, useContext, useState, useEffect, useCallback } from "react";
import { internAPI } from "../services/api";

const AttendanceContext = createContext();

export const useAttendance = () => useContext(AttendanceContext);

export const AttendanceProvider = ({ children }) => {
  const [attendance, setAttendance] = useState([]);
  const [todayRecord, setTodayRecord] = useState(null);
  const [metrics, setMetrics] = useState({
    totalPresent: 0,
    totalAbsent: 0,
    totalRendered: "0.00"
  });
  const [loading, setLoading] = useState(false);

  const fetchAttendanceData = useCallback(async () => {
    const token = localStorage.getItem('token');
    const authData = localStorage.getItem('auth');
    if (!token || !authData) return;

    try {
      const { role } = JSON.parse(authData);
      if (role !== 'intern') return;

      setLoading(true);
      const [historyRes, statusRes, metricsRes] = await Promise.all([
        internAPI.getAttendanceHistory(),
        internAPI.getAttendanceStatus(),
        internAPI.getMetrics()
      ]);
      
      setAttendance(historyRes.data);
      setTodayRecord(statusRes.data);
      setMetrics(metricsRes.data);
    } catch (error) {
      console.error("Error fetching attendance data:", error);
      if (error.response?.status === 401) {
        // Token might be expired
        // localStorage.removeItem('token');
        // localStorage.removeItem('auth');
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAttendanceData();
  }, [fetchAttendanceData]);

  // ✅ TIME IN
  const timeIn = async () => {
    try {
      const response = await internAPI.timeIn();
      setTodayRecord(response.data);
      await fetchAttendanceData(); // Refresh history and metrics
      return { success: true };
    } catch (error) {
      console.error("Time in error:", error);
      return { 
        success: false, 
        message: error.response?.data?.message || "Failed to record time in" 
      };
    }
  };

  // ✅ TIME OUT
  const timeOut = async () => {
    try {
      const response = await internAPI.timeOut();
      setTodayRecord(response.data);
      await fetchAttendanceData(); // Refresh history and metrics
      return { success: true };
    } catch (error) {
      console.error("Time out error:", error);
      return { 
        success: false, 
        message: error.response?.data?.message || "Failed to record time out" 
      };
    }
  };

  return (
    <AttendanceContext.Provider value={{ 
      attendance, 
      todayRecord, 
      metrics, 
      loading, 
      timeIn, 
      timeOut,
      refreshData: fetchAttendanceData 
    }}>
      {children}
    </AttendanceContext.Provider>
  );
};

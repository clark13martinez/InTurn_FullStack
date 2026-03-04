import { useEffect, useState, useMemo } from 'react';
import { ChevronDown, Calendar } from 'lucide-react';
import MetricCard from '../../components/MetricCard';
import Avatar from '../../components/Avatar';
import StatusBadge from '../../components/StatusBadge';
import Pagination from '../../components/Pagination';
import DataTable from '../../components/DataTable';
import Toast from '../../components/Toast';
import { adminAPI } from '../../services/api';

function AttendanceMonitoring() {
  const [attendance, setAttendance] = useState([]);
  const [metrics, setMetrics] = useState({ present: 0, late: 0, absent: 0, total: 0 });
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('All');
  const [currentPage, setCurrentPage] = useState(1);
  const [feedback, setFeedback] = useState(null);
  const itemsPerPage = 10;

  const fetchData = async () => {
    try {
      setLoading(true);
      const [aRes, mRes] = await Promise.all([
        adminAPI.getAttendance(),
        adminAPI.getMetrics()
      ]);
      
      setAttendance(aRes.data);
      
      // Parse metrics
      const [present] = mRes.data.todayAttendance.split('|').map(s => parseInt(s.trim()));
      setMetrics({
        present,
        total: mRes.data.totalInterns,
        absent: mRes.data.totalInterns - present,
        late: aRes.data.filter(a => a.status === 'Late').length
      });
    } catch (err) {
      console.error("Error fetching attendance data:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const filteredRows = useMemo(() => {
    if (statusFilter === 'All') return attendance;
    return attendance.filter(a => a.status === statusFilter);
  }, [attendance, statusFilter]);

  const totalPages = Math.ceil(filteredRows.length / itemsPerPage);
  const paginatedRows = filteredRows.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  const statusOptions = ['All', 'Present', 'Late', 'Absent', 'Excused'];

  return (
    <div className="space-y-6">
      <Toast
        type={feedback?.type}
        message={feedback?.message}
        onDismiss={() => setFeedback(null)}
      />
      <section className="relative overflow-hidden rounded-xl border border-gray-200 dark:border-slate-600 bg-gradient-to-br from-gray-100 to-white dark:from-slate-700 dark:to-slate-800">     
        <div className="absolute inset-0 bg-cover bg-center opacity-30" style={{ backgroundImage: "url('https://images.unsplash.com/photo-1498050108023-c5249f4df085?w=800')" }} />
        <div className="relative px-4 py-6 sm:px-8 sm:py-10">   
          <h1 className="text-xl font-bold text-slate-900 dark:text-white sm:text-2xl">Attendance Monitoring & Reports</h1>     
          <p className="mt-1 text-slate-600 dark:text-slate-300">Monitor daily attendance of your interns.</p>   
        </div>
      </section>

      <section>
        <h2 className="mb-4 text-lg font-semibold text-slate-900 dark:text-white">Today's Overview</h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <MetricCard label="Present" value={metrics.present} variant="teal" />
          <MetricCard label="Late" value={metrics.late} variant="warning" />
          <MetricCard label="Absent" value={metrics.absent} variant="danger" />
          <MetricCard label="Total" value={metrics.total} variant="default" />
        </div>
      </section>

      <div className="space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <h2 className="text-lg font-semibold text-slate-900 dark:text-white">Intern Attendance</h2>
          <div className="flex items-center gap-2">
            <span className="text-sm font-semibold">Filter:</span>
            <label className="relative">
              <select
                className="appearance-none rounded-lg border border-gray-200 dark:border-slate-600 bg-white dark:bg-slate-800 px-4 py-2 pr-9 text-sm focus:outline-none"  
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
              >
                {statusOptions.map(option => <option key={option} value={option}>{option}</option>)}
              </select>
              <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 pointer-events-none" />
            </label>
          </div>
        </div>

        <DataTable
          footer={
            <Pagination
              currentPage={currentPage}
              totalPages={totalPages}
              variant="teal"
              onPageChange={setCurrentPage}
              onPrev={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
              onNext={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
            />
          }
        >
          <table className="min-w-full divide-y divide-gray-200 dark:divide-slate-700">
            <thead className="bg-gray-50 dark:bg-slate-700/60 text-left text-xs font-semibold uppercase tracking-wide">
              <tr>
                <th className="px-4 py-3">Intern</th>
                <th className="px-4 py-3">Department</th>
                <th className="px-4 py-3">Time In</th>        
                <th className="px-4 py-3">Time Out</th>       
                <th className="px-4 py-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200 dark:divide-slate-700 text-sm">
              {loading ? (
                <tr><td colSpan="5" className="px-4 py-10 text-center">Loading...</td></tr>
              ) : paginatedRows.length === 0 ? (
                <tr><td colSpan="5" className="px-4 py-10 text-center text-slate-500">No attendance records found for today.</td></tr>
              ) : paginatedRows.map((row) => (
                <tr key={row.attendance_id}>
                  <td className="px-4 py-3 flex items-center gap-2"> 
                    <Avatar name={row.Intern?.User?.name} size="h-9 w-9" />
                    <span className="font-medium">{row.Intern?.User?.name}</span>
                  </td>
                  <td className="px-4 py-3">{row.Intern?.department || 'N/A'}</td>
                  <td className="px-4 py-3">{row.time_in || '---'}</td> 
                  <td className="px-4 py-3">{row.time_out || '---'}</td>
                  <td className="px-4 py-3">
                    <StatusBadge label={row.status} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </DataTable>
      </div>
    </div>
  );
}

export default AttendanceMonitoring;
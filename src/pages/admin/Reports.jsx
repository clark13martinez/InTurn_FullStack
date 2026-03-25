import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Search,
  ChevronDown,
  CheckSquare,
  Clock,
  AlertTriangle,
  FileText,
  UserCircle,
} from 'lucide-react';
import DataTable from '../../components/DataTable';
import Pagination from '../../components/Pagination';
import StatusBadge from '../../components/StatusBadge';
import Toast from '../../components/Toast';
import { adminAPI } from '../../services/api';

function SummaryCard({ title, summary, onViewAll }) {
  return (
    <div className="rounded-xl border border-gray-200 dark:border-slate-600 bg-white dark:bg-slate-800 p-5">
      <h3 className="text-lg font-semibold text-slate-900 dark:text-white">{title}</h3>
      <div className="mt-4 grid grid-cols-2 gap-3 text-sm">     
        <div className="flex items-center gap-2 text-slate-600 dark:text-slate-300">
          <CheckSquare className="h-4 w-4 text-emerald-400" />  
          Submitted <span className="ml-auto text-slate-900 dark:text-white">{summary.submitted}</span>
        </div>
        <div className="flex items-center gap-2 text-slate-600 dark:text-slate-300">
          <Clock className="h-4 w-4 text-amber-400" />
          Pending <span className="ml-auto text-slate-900 dark:text-white">{summary.pending}</span>
        </div>
        <div className="flex items-center gap-2 text-slate-600 dark:text-slate-300">
          <CheckSquare className="h-4 w-4 text-sky-400" />      
          Approved <span className="ml-auto text-slate-900 dark:text-white">{summary.approved}</span>
        </div>
        <div className="flex items-center gap-2 text-slate-600 dark:text-slate-300">
          <AlertTriangle className="h-4 w-4 text-red-400" />    
          Missing <span className="ml-auto text-slate-900 dark:text-white">{summary.missing}</span>
        </div>
      </div>
      <button
        type="button"
        onClick={onViewAll}
        className="mt-4 w-full rounded-lg bg-amber-500/80 py-2 text-sm font-semibold text-slate-900 hover:bg-amber-500"
      >
        View All
      </button>
    </div>
  );
}

function Reports() {
  const navigate = useNavigate();
  const [summary, setSummary] = useState({
    docSummary: { submitted: 0, approved: 0, pending: 0, missing: 0 },
    reportSummary: { submitted: 0, approved: 0, pending: 0, missing: 0 }
  });
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('All');
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 6;

  const fetchData = async () => {
    try {
      setLoading(true);
      const [sRes, lRes] = await Promise.all([
        adminAPI.getReportSummary(),
        adminAPI.getReportsList(typeFilter)
      ]);
      setSummary(sRes.data);
      setReports(lRes.data);
    } catch (err) {
      console.error("Error fetching reports data:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [typeFilter]);

  const filteredRows = useMemo(() => {
    const query = search.toLowerCase();
    return reports.filter(r =>
      [r.name, r.team, r.type, r.status, r.remarks].some(f =>
        (f || '').toLowerCase().includes(query)
      )
    );
  }, [reports, search]);

  const totalPages = Math.ceil(filteredRows.length / itemsPerPage);
  const paginatedRows = filteredRows.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  return (
    <div className="space-y-6">
      <section className="relative overflow-hidden rounded-xl border border-gray-200 dark:border-slate-600 bg-gradient-to-br from-gray-100 to-white dark:from-slate-700 dark:to-slate-800">     
        <div className="absolute inset-0 bg-cover bg-center opacity-30" style={{ backgroundImage: "url('https://images.unsplash.com/photo-1450101499163-c8848c66ca85?w=800')" }} />
        <div className="relative px-4 py-6 sm:px-8 sm:py-10">   
          <h1 className="text-xl font-bold text-slate-900 dark:text-white sm:text-2xl">Document and Reports Verification</h1>   
          <p className="mt-1 text-slate-600 dark:text-slate-300">Approve, Reject, and Give Remarks on Intern's Documents</p>    
        </div>
      </section>

      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">   
        <SummaryCard
          title="Documents"
          summary={summary.docSummary}
          onViewAll={() => navigate('/admin/reports/documents')}
        />
        <SummaryCard
          title="Daily Reports"
          summary={summary.reportSummary}
          onViewAll={() => navigate('/admin/reports/daily')}
        />
      </div>

      <div className="space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative w-full sm:max-w-xs">       
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500" />
            <input
              type="text"
              placeholder="Search reports..."
              className="w-full rounded-lg border border-gray-200 dark:border-slate-600 bg-white dark:bg-slate-800 py-2 pl-9 pr-3 text-sm"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <div className="flex items-center gap-2">
            <span className="text-sm font-semibold">Type:</span>
            <label className="relative">
              <select
                className="appearance-none rounded-lg border border-gray-200 dark:border-slate-600 bg-white dark:bg-slate-800 px-4 py-2 pr-9 text-sm focus:outline-none"
                value={typeFilter}
                onChange={(e) => setTypeFilter(e.target.value)}
              >
                <option value="All">All</option>
                <option value="Daily Report">Daily Report</option>
                <option value="Document">Document</option>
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
                <th className="px-4 py-3">Team</th>
                <th className="px-4 py-3">Time</th>
                <th className="px-4 py-3">Type</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Remarks</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200 dark:divide-slate-700 text-sm">
              {loading ? (
                <tr><td colSpan="6" className="px-4 py-10 text-center">Loading...</td></tr>
              ) : paginatedRows.length === 0 ? (
                <tr><td colSpan="6" className="px-4 py-10 text-center text-slate-500">No records found.</td></tr>
              ) : paginatedRows.map((row) => (
                <tr key={row.id} className="hover:bg-gray-50 dark:hover:bg-slate-700/40">
                  <td className="px-4 py-3 flex items-center gap-2">
                    <UserCircle className="h-8 w-8 text-amber-400" />
                    {row.file_path ? (
                      <a 
                        href={`http://localhost:5001/${row.file_path}`} 
                        target="_blank" 
                        rel="noopener noreferrer"
                        className="font-medium hover:text-blue-600 dark:hover:text-blue-400 cursor-pointer"
                        title="Download/View File"
                      >
                        {row.name}
                      </a>
                    ) : (
                      <span className="font-medium">{row.name}</span>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <span className="inline-block rounded-full bg-gray-200 dark:bg-slate-600 px-2.5 py-0.5 text-xs">
                      {row.team}
                    </span>
                  </td>
                  <td className="px-4 py-3">{row.time}</td>   
                  <td className="px-4 py-3">{row.type}</td>   
                  <td className="px-4 py-3">
                    <StatusBadge label={row.status} tone={row.status.toLowerCase()} />
                  </td> 
                  <td className="px-4 py-3 text-slate-500 truncate max-w-[200px]">{row.remarks}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </DataTable>
      </div>
    </div>
  );
}

export default Reports;
import { useState, useEffect } from "react";
import { FaSearch } from "react-icons/fa";

import UploadModal from "../components/Intern/UploadModal";
import DailyReportModal from "../components/Intern/DailyReportModal";
import WelcomeCard from "../components/Intern/WelcomeCard";
import { useLocation, useNavigate } from "react-router-dom";
import { internAPI } from "../services/api";

import "../styles/reports.css";

export default function InternReports() {
  const navigate = useNavigate();
  const location = useLocation();

  const [toast, setToast] = useState({
    show: false,
    message: "",
    type: "success"
  });

  const showToast = (message, type = "success") => {
    setToast({ show: true, message, type });
    setTimeout(() => {
      setToast(prev => ({ ...prev, show: false }));
    }, 3000);
  };

  /* =======================
     STATE
  ======================= */
  const [activeModal, setActiveModal] = useState(null);
  const [submissionType, setSubmissionType] = useState("daily-report");
  const [reportDate, setReportDate] = useState("");
  const [selectedDocument, setSelectedDocument] = useState(null);
  const [isEditing, setIsEditing] = useState(false);
  const [documents, setDocuments] = useState([]);
  const [loading, setLoading] = useState(true);

  const [filterOpen, setFilterOpen] = useState(false);
  const [statusFilter, setStatusFilter] = useState("all");
  const [search, setSearch] = useState("");

  const ITEMS_PER_PAGE = 10;
  const [currentPage, setCurrentPage] = useState(1);

  /* =======================
     EFFECTS
  ======================= */
  useEffect(() => {
    fetchReports();
  }, []);

  const fetchReports = async () => {
    setLoading(true);
    try {
      const res = await internAPI.getReports();
      // Map backend data to frontend structure
      const mapped = res.data.map(sub => ({
        id: sub.document_id,
        type: sub.type,
        fileName: sub.file_name || "No file attached",
        date: sub.date_submitted?.split('T')[0] || sub.created_at?.split('T')[0],
        status: sub.status,
        remarks: sub.admin_remarks || "—",
        title: sub.DailyReport?.report_title,
        tasks: sub.DailyReport?.tasks_completed,
        challenges: sub.DailyReport?.challenges,
        file_path: sub.file_path
      }));
      setDocuments(mapped);
    } catch (error) {
      console.error("Error fetching reports:", error);
      showToast("Failed to fetch reports", "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!location.state?.openFromDashboard) return;

    const type = location.state.submissionType;
    if (type !== "Daily Report") return;

    const latestDocument = documents
      .filter(doc => doc.type === type)
      .sort((a, b) => new Date(b.date) - new Date(a.date))[0];

    if (!latestDocument) return;

    setSelectedDocument(latestDocument);
    setIsEditing(false);
    setActiveModal("daily-report");

    navigate(location.pathname, { replace: true });
  }, [location.state, documents, navigate, location.pathname]);

  useEffect(() => {
    document.body.style.overflow = activeModal ? "hidden" : "auto";
    return () => { document.body.style.overflow = "auto"; };
  }, [activeModal]);

  /* =======================
     HELPERS
  ======================= */
  const handleCloseAll = () => {
    setActiveModal(null);
    setSubmissionType("daily-report");
    setReportDate("");
    setSelectedDocument(null);
    setIsEditing(false);
  };

  const handleViewDocument = (doc) => {
    setSelectedDocument(doc);
    setIsEditing(false);
    setActiveModal("daily-report");
  };

  const handleSubmitDocument = async (data) => {
    try {
      const formData = new FormData();
      formData.append("title", data.title);
      formData.append("tasks", data.tasks);
      formData.append("challenges", data.challenges);
      formData.append("date", data.date);
      if (data.file) {
        formData.append("file", data.file);
      }

      await internAPI.submitDailyReport(formData);
      showToast("Daily report submitted successfully.");
      handleCloseAll();
      fetchReports();
    } catch (error) {
      console.error("Submission error:", error);
      showToast(error.response?.data?.message || "Failed to submit report", "error");
    }
  };

  const handleSaveChanges = (updatedDoc) => {
    // Backend update not implemented yet, so just show toast
    showToast("Edit function is view-only for now on backend.");
    handleCloseAll();
  };

  const filteredDocuments = documents
    .filter(doc => {
      const matchesStatus = statusFilter === "all" || doc.status === statusFilter;
      const matchesSearch =
        doc.type.toLowerCase().includes(search.toLowerCase()) ||
        doc.fileName.toLowerCase().includes(search.toLowerCase());
      return matchesStatus && matchesSearch;
    })
    .sort((a, b) => new Date(b.date) - new Date(a.date));

  const totalPages = Math.ceil(filteredDocuments.length / ITEMS_PER_PAGE);
  const paginatedDocuments = filteredDocuments.slice(
    (currentPage - 1) * ITEMS_PER_PAGE,
    currentPage * ITEMS_PER_PAGE
  );

  return (
    <div className="reports-page">
      <WelcomeCard title="Reports" />

      <div className="card reports-card">
        <div className="reports-header">
          <h3>Submitted Reports</h3>
          <div className="reports-actions">
            <div className="search-box">
              <FaSearch />
              <input
                type="text"
                placeholder="Search reports..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>

            <div className="filter-wrapper">
              <button className="filter-btn" onClick={() => setFilterOpen(prev => !prev)}>
                Filter ▾
              </button>
              {filterOpen && (
                <div className="filter-dropdown">
                  <button onClick={() => { setStatusFilter("all"); setFilterOpen(false); }}>All</button>
                  <button onClick={() => { setStatusFilter("Verified"); setFilterOpen(false); }}>Verified</button>
                  <button onClick={() => { setStatusFilter("Pending"); setFilterOpen(false); }}>Pending</button>
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="reports-table-wrapper">
          <table className="reports-table">
            <thead>
              <tr>
                <th>Document Type</th>
                <th>File Name</th>
                <th>Date Submitted</th>
                <th>Status</th>
                <th>Admin Remarks</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan="6" style={{ textAlign: "center" }}>Loading...</td></tr>
              ) : paginatedDocuments.length === 0 ? (
                <tr><td colSpan="6" style={{ textAlign: "center", opacity: 0.6 }}>No reports found</td></tr>
              ) : (
                paginatedDocuments.map((doc) => (
                  <tr key={doc.id}>
                    <td>{doc.type}</td>
                    <td>{doc.fileName}</td>
                    <td>{doc.date}</td>
                    <td><span className={`status ${doc.status.toLowerCase()}`}>{doc.status}</span></td>
                    <td>{doc.remarks}</td>
                    <td>
                      <button className="view-btn" onClick={() => handleViewDocument(doc)}>View Details</button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>

          {totalPages > 1 && (
            <div className="pagination">
              <button disabled={currentPage === 1} onClick={() => setCurrentPage(prev => prev - 1)}>Prev</button>
              <span>Page {currentPage} of {totalPages}</span>
              <button disabled={currentPage === totalPages} onClick={() => setCurrentPage(prev => prev + 1)}>Next</button>
            </div>
          )}
        </div>
      </div>

      <button className="upload-btn" onClick={() => setActiveModal("upload")}>⬇ File Upload</button>

      {activeModal === "upload" && (
        <UploadModal
          submissionType={submissionType}
          setSubmissionType={setSubmissionType}
          reportDate={reportDate}
          setReportDate={setReportDate}
          onClose={handleCloseAll}
          onContinue={() => setActiveModal("daily-report")}
        />
      )}

      {activeModal === "daily-report" && (
        <DailyReportModal
          date={selectedDocument?.date || reportDate}
          documentData={selectedDocument}
          isEditing={selectedDocument ? isEditing : true}
          setIsEditing={setIsEditing}
          onSubmit={handleSubmitDocument}
          onSaveChanges={handleSaveChanges}
          onClose={handleCloseAll}
        />
      )}

      {toast.show && <div className={`toast ${toast.type}`}>{toast.message}</div>}
    </div>
  );
}

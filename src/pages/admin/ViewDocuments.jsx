import { useMemo, useState, useEffect } from 'react';
import { CheckSquare, Check, Clock, AlertTriangle, FileText, UserCircle, X } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import ReportPageHeader from '../../components/reports/ReportPageHeader';
import ReportStatsGrid from '../../components/reports/ReportStatsGrid';
import ComplianceTable from '../../components/reports/ComplianceTable';
import MissingSubmissionsTable from '../../components/reports/MissingSubmissionsTable';
import Modal from '../../components/Modal';
import ConfirmDialog from '../../components/ConfirmDialog';
import Toast from '../../components/Toast';
import useFormValidation from '../../hooks/useFormValidation';
import { maxLength } from '../../utils/validation';
import { adminAPI } from '../../services/api';

function ViewDocuments() {
  const navigate = useNavigate();
  const [reports, setReports] = useState([]);
  const [missingDocs, setMissingDocs] = useState([]);
  const [stats, setStats] = useState([
    { id: 'submitted', label: 'Submitted', value: 0, icon: CheckSquare, tone: 'text-emerald-400' },
    { id: 'approved', label: 'Approved', value: 0, icon: Check, tone: 'text-sky-400' },
    { id: 'pending', label: 'Pending', value: 0, icon: Clock, tone: 'text-amber-400' },
    { id: 'missing', label: 'Missing', value: 0, icon: AlertTriangle, tone: 'text-red-400' },
  ]);
  const [loading, setLoading] = useState(true);

  const [isVerificationOpen, setIsVerificationOpen] = useState(false);
  const [activeRequest, setActiveRequest] = useState(null);
  const [feedback, setFeedback] = useState(null);
  const [remindToast, setRemindToast] = useState(null);
  const [confirmAction, setConfirmAction] = useState(null);
  const [isProcessing, setIsProcessing] = useState(false);

  const { values, handleChange, resetForm } = useFormValidation(
    { message: '', remarks: '' },
    {
      message: [maxLength(500)],
      remarks: [maxLength(1000)],
    }
  );

  const fetchData = async () => {
    setLoading(true);
    try {
      const [rRes, sRes, mRes] = await Promise.all([
        adminAPI.getReportsList('Document'),
        adminAPI.getReportSummary(),
        adminAPI.getMissingSubmissions('Document')
      ]);
      
      setReports(rRes.data);
      setMissingDocs(mRes.data);
      
      const summary = sRes.data.docSummary;
      setStats([
        { id: 'submitted', label: 'Submitted', value: summary.submitted, icon: CheckSquare, tone: 'text-emerald-400' },
        { id: 'approved', label: 'Approved', value: summary.approved, icon: Check, tone: 'text-sky-400' },
        { id: 'pending', label: 'Pending', value: summary.pending, icon: Clock, tone: 'text-amber-400' },
        { id: 'missing', label: 'Missing', value: mRes.data.length, icon: AlertTriangle, tone: 'text-red-400' },
      ]);
    } catch (error) {
      console.error("Error fetching documents:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const openVerification = (report) => {
    setActiveRequest({
      id: report.id,
      name: report.name,
      email: report.email || 'N/A',
      status: report.status,
      documents: [{
        id: report.id,
        title: 'Document',
        file: report.fileName || 'document.pdf',
        date: report.date,
        path: report.file_path
      }],
    });
    setIsVerificationOpen(true);
    resetForm();
  };

  const closeVerification = () => {
    setIsVerificationOpen(false);
    setActiveRequest(null);
    resetForm();
    setFeedback(null);
  };

  const handleDecision = (action) => {
    setConfirmAction({ action });
  };

  const handleConfirmDecision = async () => {
    if (!confirmAction || !activeRequest) return;
    setIsProcessing(true);
    try {
      const status = confirmAction.action === 'approve' ? 'Verified' : 'Rejected';
      await adminAPI.verifySubmission(activeRequest.id, {
        status,
        admin_remarks: values.remarks
      });
      
      setFeedback({ type: 'success', message: `Document ${status.toLowerCase()} successfully.` });
      setTimeout(() => {
        closeVerification();
        fetchData();
      }, 1500);
    } catch (error) {
      setFeedback({ type: 'error', message: 'Unable to process the request.' });
    } finally {
      setIsProcessing(false);
      setConfirmAction(null);
    }
  };

  const handleRemind = (row) => {
    setRemindToast({ type: 'success', message: `Reminder sent to ${row.name}.` });
  };

  const complianceRows = useMemo(() => {
    return reports.map(r => ({
      ...r,
      statusNode: r.status === 'Pending' ? (
        <button
          type="button"
          onClick={() => openVerification(r)}
          className="rounded-full bg-amber-500/20 px-3 py-1 text-xs font-semibold text-amber-300 hover:bg-amber-500/30"
        >
          {r.status}
        </button>
      ) : (
        <span className={`text-xs font-semibold ${r.status === 'Verified' ? 'text-emerald-400' : 'text-red-400'}`}>
          {r.status}
        </span>
      )
    }));
  }, [reports, openVerification]);

  return (
    <div className="space-y-6">
      <ReportPageHeader title="Documents" onBack={() => navigate('/admin/reports')} />

      <ReportStatsGrid stats={stats} />

      <Toast
        type={remindToast?.type}
        message={remindToast?.message}
        onDismiss={() => setRemindToast(null)}
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <ComplianceTable title="All Compliance" rows={complianceRows} loading={loading} />
        <MissingSubmissionsTable
          title="Potential Missing"
          rows={missingDocs}
          dateLabel="Joined"
          showFiles
          onAction={handleRemind}
          footerActionLabel="View Company Documents"
          onFooterAction={() => navigate('/admin/reports/documents/upload')}
        />
      </div>

      {isVerificationOpen && activeRequest && (
        <Modal
          isOpen={isVerificationOpen}
          overlayClassName="bg-slate-900/80"
          panelClassName="w-full max-w-lg rounded-2xl border border-gray-200 dark:border-slate-600 bg-white dark:bg-slate-800 p-4 shadow-xl sm:p-6"
        >
          <div className="flex items-start justify-between">
            <div>
              <h3 className="text-lg font-semibold text-slate-900 dark:text-white">Document Verification</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">Review and verify the submitted documents.</p>
            </div>
            <button
              type="button"
              onClick={closeVerification}
              className="rounded-full p-1 text-slate-600 dark:text-slate-300 hover:bg-gray-100 dark:hover:bg-slate-700 hover:text-slate-900 dark:hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          
          {feedback && (
            <div className={`mt-4 p-3 rounded-lg text-sm ${feedback.type === 'success' ? 'bg-emerald-500/20 text-emerald-400' : 'bg-red-500/20 text-red-400'}`}>
              {feedback.message}
            </div>
          )}

          <div className="mt-4 flex items-center gap-3">
            <UserCircle className="h-10 w-10 text-amber-400" />
            <div>
              <p className="font-semibold text-slate-900 dark:text-white">{activeRequest.name}</p>
              <p className="text-xs text-slate-500 dark:text-slate-400">{activeRequest.email}</p>
              <p className="text-xs text-amber-300">{activeRequest.status}</p>
            </div>
          </div>

          <div className="mt-4 space-y-3">
            {activeRequest.documents.map((doc) => (
              <div
                key={doc.id}
                className="flex items-center justify-between rounded-lg border border-gray-200 dark:border-slate-600 bg-gray-50 dark:bg-slate-700/40 px-4 py-3"
              >
                <div className="flex items-center gap-3 min-w-0 flex-1">
                  <FileText className="h-5 w-5 text-slate-700 dark:text-slate-200" />
                  <div className="min-w-0 flex-1">
                    <p className="text-sm text-slate-900 dark:text-white truncate">{doc.title}</p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 truncate">{doc.file}</p>
                  </div>
                </div>
                {doc.path && (
                  <a
                    href={`http://localhost:5001/${doc.path}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="ml-3 rounded-lg bg-gray-200 dark:bg-slate-600 px-3 py-1 text-xs font-semibold text-slate-900 dark:text-white hover:bg-gray-300 dark:hover:bg-slate-500"
                  >
                    View
                  </a>
                )}
              </div>
            ))}
          </div>

          <div className="mt-4">
            <label className="text-xs uppercase tracking-wide text-slate-500 dark:text-slate-400">Admin Remarks</label>
            <textarea
              className="mt-2 w-full rounded-lg border border-gray-200 dark:border-slate-600 bg-gray-50 dark:bg-slate-700/40 p-3 text-sm text-slate-700 dark:text-slate-200"
              rows={3}
              placeholder="Add your remarks here..."
              value={values.remarks}
              onChange={(event) => handleChange('remarks', event.target.value)}
            />
          </div>

          <div className="mt-4 flex items-center gap-3">
            <button
              type="button"
              onClick={() => handleDecision('reject')}
              className={`flex-1 rounded-lg bg-red-600 py-2 text-sm font-semibold text-white hover:bg-red-500 ${
                isProcessing ? 'cursor-not-allowed opacity-70' : ''
              }`}
              disabled={isProcessing}
            >
              Reject
            </button>
            <button
              type="button"
              onClick={() => handleDecision('approve')}
              className={`flex-1 rounded-lg bg-teal-600 py-2 text-sm font-semibold text-white hover:bg-teal-500 ${
                isProcessing ? 'cursor-not-allowed opacity-70' : ''
              }`}
              disabled={isProcessing}
            >
              Approve
            </button>
          </div>
        </Modal>
      )}
      <ConfirmDialog
        isOpen={!!confirmAction}
        title={confirmAction?.action === 'approve' ? 'Approve document?' : 'Reject document?'}
        description="This action will update the verification status."
        confirmLabel={confirmAction?.action === 'approve' ? 'Approve' : 'Reject'}
        tone={confirmAction?.action === 'approve' ? 'primary' : 'danger'}
        onCancel={() => setConfirmAction(null)}
        onConfirm={handleConfirmDecision}
        isProcessing={isProcessing}
      />
    </div>
  );
}

export default ViewDocuments;

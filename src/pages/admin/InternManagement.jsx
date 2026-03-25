import { useEffect, useState, useMemo } from 'react';
import {
  Search,
  ChevronDown,
  ClipboardPen,
  UserPen,
  BarChart3,
  Mail,
  Briefcase,
  User,
  Calendar,
  CalendarCheck,
  FileText,
  Star,
  Plus,
  RotateCcw,
  X,
} from 'lucide-react';
import Avatar from '../../components/Avatar';
import StatusBadge from '../../components/StatusBadge';
import Pagination from '../../components/Pagination';
import DataTable from '../../components/DataTable';
import Modal from '../../components/Modal';
import ConfirmDialog from '../../components/ConfirmDialog';     
import Toast from '../../components/Toast';
import useFormValidation from '../../hooks/useFormValidation';  
import { adminAPI } from '../../services/api';
import * as validators from '../../utils/validation';

const modalStatusStyles = {
  Active: 'bg-emerald-100 text-emerald-600',
  Inactive: 'bg-rose-100 text-rose-600',
  Pending: 'bg-amber-100 text-amber-600',
};

function FilterSelect({ label, value, options, onChange, onBlur, error }) {
  return (
    <div className="flex flex-col gap-1 text-slate-900">        
      <span className="text-[12px] uppercase tracking-wide text-slate-900 dark:text-white font-bold">{label}</span>
      <div className="relative">
        <select
          className="w-full appearance-none rounded-lg border border-slate-300 bg-slate-200 py-3 pl-4 pr-10 text-base font-medium text-slate-900 focus:border-amber-500 focus:outline-none focus:ring-2 focus:ring-amber-500/50"
          value={value}
          onChange={(event) => onChange(event.target.value)}    
          onBlur={onBlur}
        >
          {options.map((option) => (
            <option key={option} value={option} className="bg-slate-200 text-slate-900">
              {option}
            </option>
          ))}
        </select>
        <ChevronDown className="pointer-events-none absolute right-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400 dark:text-slate-500" />
      </div>
      {error && <p className="text-xs text-red-500">{error}</p>}
    </div>
  );
}

function InternManagement(props) {
  const [interns, setInterns] = useState([]);
  const [loading, setLoading] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage] = useState(10);
  
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [departmentFilter, setDepartmentFilter] = useState('All');

  const [activeIntern, setActiveIntern] = useState(null);
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [isPerformanceOpen, setIsPerformanceOpen] = useState(false);
  const [performanceIntern, setPerformanceIntern] = useState(null);
  const [isDeactivateOpen, setIsDeactivateOpen] = useState(false);
  const [isDeactivating, setIsDeactivating] = useState(false);

  const [isInternModalOpen, setIsInternModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState('create'); // 'create' or 'edit'

  const initialInternState = {
    name: '',
    email: '',
    password: '',
    gender: 'male',
    university: '',
    department: '',
    supervisor: '',
    start_date: '',
    phone_number: '',
    emergency_contact: '',
    emergency_contact_name: '',
    address: '',
    required_hours: '480',
    status: 'Active'
  };

  const { values, errors, handleChange, handleBlur, validateForm, resetForm, setValues } = useFormValidation(
    initialInternState,
    {
      name: [validators.required()],
      email: [validators.required(), validators.email()],
      department: [validators.required()],
      supervisor: [validators.required()],
    }
  );

  const fetchData = async () => {
    try {
      setLoading(true);
      const res = await adminAPI.getInterns();
      setInterns(res.data);
    } catch (err) {
      console.error("Error fetching interns:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleOpenCreate = () => {
    setModalMode('create');
    resetForm(initialInternState);
    setIsInternModalOpen(true);
  };

  const handleOpenEdit = (intern) => {
    setModalMode('edit');
    setActiveIntern(intern);
    setValues({
      name: intern.User?.name || '',
      email: intern.User?.email || '',
      password: '',
      gender: intern.User?.gender || 'male',
      university: intern.university || '',
      department: intern.department || '',
      supervisor: intern.supervisor || '',
      start_date: intern.start_date || '',
      phone_number: intern.phone_number || '',
      emergency_contact: intern.emergency_contact || '',
      emergency_contact_name: intern.emergency_contact_name || '',
      address: intern.address || '',
      required_hours: intern.required_hours || '480',
      status: intern.status || 'Active'
    });
    setIsInternModalOpen(true);
  };

  const handleSaveIntern = async () => {
    const nextErrors = validateForm();
    if (Object.keys(nextErrors).length > 0) return;

    try {
      if (modalMode === 'create') {
        await adminAPI.createIntern(values);
      } else {
        await adminAPI.updateIntern(activeIntern.intern_id, values);
      }
      await fetchData();
      setIsInternModalOpen(false);
    } catch (err) {
      console.error("Error saving intern:", err);
    }
  };

  const filteredInterns = useMemo(() => {
    return interns.filter((intern) => {
      const name = intern.User?.name || '';
      const email = intern.User?.email || '';
      const matchesSearch = name.toLowerCase().includes(searchTerm.toLowerCase()) || 
                           email.toLowerCase().includes(searchTerm.toLowerCase());
      const matchesStatus = statusFilter === 'All' || intern.status === statusFilter;
      const matchesDept = departmentFilter === 'All' || intern.department === departmentFilter;
      return matchesSearch && matchesStatus && matchesDept;
    });
  }, [interns, searchTerm, statusFilter, departmentFilter]);

  const totalPages = Math.ceil(filteredInterns.length / itemsPerPage);
  const paginatedInterns = filteredInterns.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  const statusOptions = ['All', 'Active', 'Pending', 'Inactive', 'Complete', 'Cancelled'];
  const departmentOptions = ['All', ...new Set(interns.map(i => i.department).filter(Boolean))];

  const handleOpenProfile = (intern) => {
    setActiveIntern(intern);
    setIsProfileOpen(true);
  };

  const handleOpenPerformance = (intern) => {
    setPerformanceIntern(intern);
    setIsPerformanceOpen(true);
  };

  const handleConfirmDeactivate = async () => {
    if (!activeIntern) return;
    setIsDeactivating(true);
    try {
      await adminAPI.updateIntern(activeIntern.intern_id, { status: 'Inactive' });
      await fetchData();
      setIsDeactivateOpen(false);
    } catch (err) {
      console.error("Error deactivating intern:", err);
    } finally {
      setIsDeactivating(false);
    }
  };

  return (
    <div className="space-y-6">
      <section className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-semibold text-slate-900 dark:text-white sm:text-2xl">Intern Management</h1>
          <p className="mt-1 text-slate-500 dark:text-slate-400">Add and manage intern profiles</p>
        </div>
        <button
          type="button"
          onClick={handleOpenCreate}
          className="flex items-center justify-center gap-2 rounded-lg bg-amber-500 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-amber-600 focus:outline-none focus:ring-2 focus:ring-amber-500/50"
        >
          <Plus className="h-4 w-4" />
          Add New Intern
        </button>
      </section>

      <div className="rounded-xl border border-gray-200 dark:border-slate-600 bg-white dark:bg-slate-800 p-6 space-y-4">        
        <div className="flex flex-col gap-4 lg:flex-row">       
          <div className="flex flex-1 flex-col gap-1">
            <span className="select-none text-[11px] uppercase tracking-wide text-slate-700 dark:text-slate-300 font-bold">Search</span>
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-500 dark:text-slate-400" />
              <input
                type="text"
                placeholder="Search by name or email..."        
                className="w-full rounded-lg border border-slate-300 bg-slate-200 py-3 pl-11 pr-4 text-slate-900 placeholder:text-slate-500 focus:border-amber-500 focus:outline-none focus:ring-2 focus:ring-amber-500/50"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
          </div>
          <div className="grid flex-1 grid-cols-1 gap-4 sm:grid-cols-2">
            <FilterSelect
              label="Status"
              value={statusFilter}
              options={statusOptions}
              onChange={setStatusFilter}
            />
            <FilterSelect
              label="Department"
              value={departmentFilter}        
              options={departmentOptions}
              onChange={setDepartmentFilter}
            />
          </div>
        </div>
      </div>

      <DataTable
        footer={
          <Pagination
            currentPage={currentPage}
            totalPages={totalPages}
            variant="amber"
            onPageChange={setCurrentPage}
            onPrev={() => setCurrentPage((prev) => Math.max(prev - 1, 1))}
            onNext={() => setCurrentPage((prev) => Math.min(prev + 1, totalPages))}
          />
        }
      >
        <table className="min-w-[980px] divide-y divide-gray-200 dark:divide-slate-700 lg:min-w-full">
          <thead className="bg-gray-50 dark:bg-slate-700/60">   
            <tr className="text-left text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
              <th className="px-6 py-4">Name</th>
              <th className="px-6 py-4">Email</th>
              <th className="px-6 py-4">Department</th>
              <th className="px-6 py-4">Supervisor</th>
              <th className="px-6 py-4">Status</th>
              <th className="px-6 py-4">Start Date</th>
              <th className="px-6 py-4 text-right">Actions</th> 
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200 dark:divide-slate-700 text-sm text-slate-700 dark:text-slate-200">
            {loading ? (
              <tr><td colSpan="7" className="px-6 py-10 text-center">Loading...</td></tr>
            ) : paginatedInterns.length === 0 ? (
              <tr><td colSpan="7" className="px-6 py-10 text-center">No interns found</td></tr>
            ) : paginatedInterns.map((intern) => (
              <tr key={intern.intern_id} className="hover:bg-gray-50 dark:hover:bg-slate-700/60">
                <td className="px-6 py-4">
                  <div className="flex items-center gap-3">     
                    <Avatar name={intern.User?.name} size="h-10 w-10" textClassName="text-base font-semibold" />
                    <p className="font-medium text-slate-900 dark:text-white">{intern.User?.name}</p>
                  </div>
                </td>
                <td className="px-6 py-4">{intern.User?.email}</td>   
                <td className="px-6 py-4">{intern.department}</td>
                <td className="px-6 py-4">{intern.supervisor}</td>
                <td className="px-6 py-4">
                  <StatusBadge label={intern.status} />
                </td>
                <td className="px-6 py-4">{intern.start_date}</td>
                <td className="px-6 py-4">
                  <div className="flex items-center justify-end gap-2">
                    <button
                      type="button"
                      className="rounded-lg bg-gray-100 dark:bg-slate-700 p-2 text-slate-700 dark:text-slate-200 transition-colors hover:bg-gray-200 dark:hover:bg-slate-600"
                      onClick={() => handleOpenEdit(intern)} 
                    >
                      <UserPen className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      className="rounded-lg bg-gray-100 dark:bg-slate-700 p-2 text-slate-700 dark:text-slate-200 transition-colors hover:bg-gray-200 dark:hover:bg-slate-600"
                      onClick={() => handleOpenPerformance(intern)}
                    >
                      <BarChart3 className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      className="rounded-lg bg-gray-100 dark:bg-slate-700 p-2 text-slate-700 dark:text-slate-200 transition-colors hover:bg-gray-200 dark:hover:bg-slate-600"
                      onClick={() => {
                        setActiveIntern(intern);
                        setIsDeactivateOpen(true);
                      }}
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </DataTable>

      <ConfirmDialog
        isOpen={isDeactivateOpen}
        title="Set intern to inactive?"
        description={activeIntern ? `This will mark ${activeIntern.User?.name} as inactive.` : ''}
        confirmLabel="Set Inactive"
        tone="danger"
        onCancel={() => setIsDeactivateOpen(false)}
        onConfirm={handleConfirmDeactivate}
        isProcessing={isDeactivating}
      />

      {isInternModalOpen && (
        <Modal
          isOpen={isInternModalOpen}
          panelClassName="w-full max-w-2xl rounded-xl bg-white dark:bg-slate-800 p-6"
        >
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-bold text-slate-900 dark:text-white">
              {modalMode === 'create' ? 'Add New Intern' : 'Edit Intern Profile'}
            </h2>
            <button onClick={() => setIsInternModalOpen(false)} className="text-slate-500 hover:text-slate-700">
              <X className="h-5 w-5" />
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 max-h-[70vh] overflow-y-auto pr-2">
            <div className="space-y-1">
              <label className="text-xs font-bold uppercase text-slate-700 dark:text-slate-300">Name</label>
              <input
                type="text"
                className="w-full rounded-lg border border-slate-300 bg-slate-100 p-2 text-sm focus:border-amber-500 focus:outline-none dark:bg-slate-700 dark:border-slate-600 dark:text-white"
                value={values.name}
                onChange={(e) => handleChange('name', e.target.value)}
              />
              {errors.name && <p className="text-xs text-red-500">{errors.name}</p>}
            </div>
            <div className="space-y-1">
              <label className="text-xs font-bold uppercase text-slate-700 dark:text-slate-300">Email</label>
              <input
                type="email"
                className="w-full rounded-lg border border-slate-300 bg-slate-100 p-2 text-sm focus:border-amber-500 focus:outline-none dark:bg-slate-700 dark:border-slate-600 dark:text-white"
                value={values.email}
                onChange={(e) => handleChange('email', e.target.value)}
              />
              {errors.email && <p className="text-xs text-red-500">{errors.email}</p>}
            </div>
            {modalMode === 'create' && (
              <div className="space-y-1">
                <label className="text-xs font-bold uppercase text-slate-700 dark:text-slate-300">Password</label>
                <input
                  type="password"
                  className="w-full rounded-lg border border-slate-300 bg-slate-100 p-2 text-sm focus:border-amber-500 focus:outline-none dark:bg-slate-700 dark:border-slate-600 dark:text-white"
                  value={values.password}
                  onChange={(e) => handleChange('password', e.target.value)}
                  placeholder="Leave empty for default"
                />
              </div>
            )}
            <div className="space-y-1">
              <label className="text-xs font-bold uppercase text-slate-700 dark:text-slate-300">Gender</label>
              <select
                className="w-full rounded-lg border border-slate-300 bg-slate-100 p-2 text-sm focus:border-amber-500 focus:outline-none dark:bg-slate-700 dark:border-slate-600 dark:text-white"
                value={values.gender}
                onChange={(e) => handleChange('gender', e.target.value)}
              >
                <option value="male">Male</option>
                <option value="female">Female</option>
                <option value="other">Other</option>
              </select>
            </div>
            <div className="space-y-1">
              <label className="text-xs font-bold uppercase text-slate-700 dark:text-slate-300">University</label>
              <input
                type="text"
                className="w-full rounded-lg border border-slate-300 bg-slate-100 p-2 text-sm focus:border-amber-500 focus:outline-none dark:bg-slate-700 dark:border-slate-600 dark:text-white"
                value={values.university}
                onChange={(e) => handleChange('university', e.target.value)}
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-bold uppercase text-slate-700 dark:text-slate-300">Department</label>
              <input
                type="text"
                className="w-full rounded-lg border border-slate-300 bg-slate-100 p-2 text-sm focus:border-amber-500 focus:outline-none dark:bg-slate-700 dark:border-slate-600 dark:text-white"
                value={values.department}
                onChange={(e) => handleChange('department', e.target.value)}
              />
              {errors.department && <p className="text-xs text-red-500">{errors.department}</p>}
            </div>
            <div className="space-y-1">
              <label className="text-xs font-bold uppercase text-slate-700 dark:text-slate-300">Supervisor</label>
              <input
                type="text"
                className="w-full rounded-lg border border-slate-300 bg-slate-100 p-2 text-sm focus:border-amber-500 focus:outline-none dark:bg-slate-700 dark:border-slate-600 dark:text-white"
                value={values.supervisor}
                onChange={(e) => handleChange('supervisor', e.target.value)}
              />
              {errors.supervisor && <p className="text-xs text-red-500">{errors.supervisor}</p>}
            </div>
            <div className="space-y-1">
              <label className="text-xs font-bold uppercase text-slate-700 dark:text-slate-300">Start Date</label>
              <input
                type="date"
                className="w-full rounded-lg border border-slate-300 bg-slate-100 p-2 text-sm focus:border-amber-500 focus:outline-none dark:bg-slate-700 dark:border-slate-600 dark:text-white"
                value={values.start_date}
                onChange={(e) => handleChange('start_date', e.target.value)}
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-bold uppercase text-slate-700 dark:text-slate-300">Phone</label>
              <input
                type="text"
                className="w-full rounded-lg border border-slate-300 bg-slate-100 p-2 text-sm focus:border-amber-500 focus:outline-none dark:bg-slate-700 dark:border-slate-600 dark:text-white"
                value={values.phone_number}
                onChange={(e) => handleChange('phone_number', e.target.value)}
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-bold uppercase text-slate-700 dark:text-slate-300">Required Hours</label>
              <input
                type="number"
                className="w-full rounded-lg border border-slate-300 bg-slate-100 p-2 text-sm focus:border-amber-500 focus:outline-none dark:bg-slate-700 dark:border-slate-600 dark:text-white"
                value={values.required_hours}
                onChange={(e) => handleChange('required_hours', e.target.value)}
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-bold uppercase text-slate-700 dark:text-slate-300">Status</label>
              <select
                className="w-full rounded-lg border border-slate-300 bg-slate-100 p-2 text-sm focus:border-amber-500 focus:outline-none dark:bg-slate-700 dark:border-slate-600 dark:text-white"
                value={values.status}
                onChange={(e) => handleChange('status', e.target.value)}
              >
                <option value="Active">Active</option>
                <option value="Pending">Pending</option>
                <option value="Inactive">Inactive</option>
                <option value="Complete">Complete</option>
                <option value="Cancelled">Cancelled</option>
              </select>
            </div>
          </div>
          <div className="flex justify-end gap-3 mt-6">
            <button
              onClick={() => setIsInternModalOpen(false)}
              className="px-4 py-2 text-sm font-semibold text-slate-600 bg-slate-100 rounded-lg hover:bg-slate-200"
            >
              Cancel
            </button>
            <button
              onClick={handleSaveIntern}
              className="px-4 py-2 text-sm font-semibold text-white bg-amber-500 rounded-lg hover:bg-amber-600"
            >
              Save
            </button>
          </div>
        </Modal>
      )}
    </div>
  );
}

export default InternManagement;
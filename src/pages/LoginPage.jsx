import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  Mail, Lock, User, School, 
  Briefcase, Phone, MapPin, Calendar, CalendarCheck, HeartPulse,
  Sun, Moon 
} from 'lucide-react';
import { useTheme } from '../context/ThemeContext';
import Input from '../components/Input';
import Button from '../components/Button';
import Card from '../components/Card';
import logoLight from '../assets/logo-light.png'; 
import { authAPI } from '../services/api';

function LoginPage({ onLogin }) {
  const navigate = useNavigate();
  const { theme, toggleTheme } = useTheme();

  const [isLogin, setIsLogin] = useState(true);
  const [isLoading, setIsLoading] = useState(false);
  const [errors, setErrors] = useState({});

  const [roleId, setRoleId] = useState(2); 
  const [gender] = useState('Male');
  
  const [authData, setAuthData] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: ''
  });

  const [internDetails, setInternDetails] = useState({
    university: '',
    department: '',
    supervisor: '',
    start_date: '',
    phone_number: '',
    emergency_contact: '',
    emergency_contact_name: '',
    address: '',
    required_hours: ''
  });

  const handleAuthChange = (e) => {
    const { name, value } = e.target;
    setAuthData(prev => ({ ...prev, [name]: value }));
  };

  const handleInternChange = (e) => {
    const { name, value } = e.target;
    setInternDetails(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrors({});
    setIsLoading(true);

    if (!isLogin && authData.password !== authData.confirmPassword) {
      setErrors({ general: "Passwords do not match." });
      setIsLoading(false);
      return;
    }

    try {
      if (isLogin) {
        const response = await authAPI.login({
          email: authData.email,
          password: authData.password
        });
        
        if (response.data && response.data.token) {
          localStorage.setItem('token', response.data.token);
          const user = response.data.user;
          localStorage.setItem('auth', JSON.stringify({ role: user.role, user: user }));
          if (onLogin) onLogin(user);
          navigate(user.role === 'admin' ? '/admin' : '/intern');
        }
      } else {
        const payload = {
          name: authData.name,
          email: authData.email,
          password: authData.password,
          gender: gender,
          role: roleId === 1 ? 'admin' : 'intern',
          ...(roleId === 2 && {
            ...internDetails,
            required_hours: parseInt(internDetails.required_hours) || 480
          })
        };

        const response = await authAPI.register(payload);
        
        if (response.data && response.data.token) {
          localStorage.setItem('token', response.data.token);
          const user = response.data.user;
          localStorage.setItem('auth', JSON.stringify({ role: user.role, user: user }));
          if (onLogin) onLogin(user);
          navigate(user.role === 'admin' ? '/admin' : '/intern');
        }
      }
    } catch (error) {
      setErrors({ general: error.response?.data?.message || 'Authentication failed.' });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#F0F7FF] dark:bg-[#0F172A] relative overflow-hidden transition-colors duration-300 p-4">
      {/* Wave Background */}
      <div className="absolute bottom-0 left-0 w-full leading-[0] pointer-events-none">
        <svg className="relative block w-full h-[320px]" viewBox="0 0 1440 320" preserveAspectRatio="none">
          <path fill={theme === 'dark' ? '#1E293B' : '#93C5FD'} fillOpacity="0.4" d="M0,224L48,213.3C96,203,192,181,288,181.3C384,181,480,203,576,224C672,245,768,267,864,250.7C960,235,1056,181,1152,165.3C1248,149,1344,171,1392,181.3L1440,192L1440,320L1392,320C1344,320,1248,320,1152,320C1056,320,960,320,864,320C768,320,672,320,576,320C480,320,384,320,288,320C192,320,96,320,48,320L0,320Z"></path>
        </svg>
      </div>

      <button type="button" onClick={toggleTheme} className="absolute top-6 right-6 p-2.5 rounded-xl bg-white/20 dark:bg-slate-800/50 backdrop-blur-md text-slate-700 dark:text-slate-300 shadow-lg border border-white/10 z-20">
        {theme === 'dark' ? <Sun size={20} /> : <Moon size={20} />}
      </button>

      <Card className={`${!isLogin && roleId === 2 ? 'max-w-2xl' : 'max-w-[440px]'} w-full z-10 backdrop-blur-md bg-white/95 dark:bg-slate-900/95 shadow-2xl p-8 border-none transition-all duration-300`}>
        <div className="text-center mb-6">
          <img src={logoLight} alt="Logo" className="h-15 w-45" />
          <p className="text-[10px] text-slate-500 uppercase tracking-[0.2em] font-bold">Internship Monitoring System</p>
        </div>

        {errors.general && (
          <div className="mb-4 p-3 text-xs text-red-600 bg-red-50 border border-red-200 rounded-lg text-center font-bold">{errors.general}</div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {!isLogin && (
            <div className="flex gap-3 mb-4">
              <button type="button" onClick={() => setRoleId(2)} className={`flex-1 py-2 rounded-lg border text-sm font-bold transition-all ${roleId === 2 ? 'border-[#5FA2A2] bg-[#5FA2A2]/10 text-[#5FA2A2]' : 'border-slate-200 dark:border-slate-700 text-slate-400'}`}>Intern</button>
              <button type="button" onClick={() => setRoleId(1)} className={`flex-1 py-2 rounded-lg border text-sm font-bold transition-all ${roleId === 1 ? 'border-[#5FA2A2] bg-[#5FA2A2]/10 text-[#5FA2A2]' : 'border-slate-200 dark:border-slate-700 text-slate-400'}`}>Admin</button>
            </div>
          )}

          <div className={`grid gap-x-4 gap-y-2 ${!isLogin && roleId === 2 ? 'grid-cols-1 md:grid-cols-2' : 'grid-cols-1'}`}>
            {!isLogin && <Input name="name" label="Full Name" value={authData.name} onChange={handleAuthChange} icon={<User size={18} />} required />}
            
            <Input name="email" label="Email Address" type="email" value={authData.email} onChange={handleAuthChange} icon={<Mail size={18} />} required />
            <Input name="password" label="Password" type="password" value={authData.password} onChange={handleAuthChange} icon={<Lock size={18} />} required />

            {!isLogin && (
              <>
                <Input name="confirmPassword" label="Confirm Password" type="password" value={authData.confirmPassword} onChange={handleAuthChange} icon={<Lock size={18} />} required />
                {roleId === 2 && (
                  <>
                    <Input name="university" label="University" value={internDetails.university} onChange={handleInternChange} icon={<School size={18} />} />
                    <Input name="department" label="Department" value={internDetails.department} onChange={handleInternChange} icon={<Briefcase size={18} />} />
                    <Input name="supervisor" label="Supervisor" value={internDetails.supervisor} onChange={handleInternChange} icon={<User size={18} />} />
                    <Input name="start_date" label="Start Date" type="date" value={internDetails.start_date} onChange={handleInternChange} icon={<Calendar size={18} />} />
                    <Input name="phone_number" label="Phone" value={internDetails.phone_number} onChange={handleInternChange} icon={<Phone size={18} />} />
                    <Input name="emergency_contact_name" label="Emerg. Contact Name" value={internDetails.emergency_contact_name} onChange={handleInternChange} icon={<HeartPulse size={18} />} />
                    <Input name="emergency_contact" label="Emerg. Phone" value={internDetails.emergency_contact} onChange={handleInternChange} icon={<Phone size={18} />} />
                    <Input name="address" label="Home Address" value={internDetails.address} onChange={handleInternChange} icon={<MapPin size={18} />} />
                    <Input name="required_hours" label="Required Hours" type="number" value={internDetails.required_hours} onChange={handleInternChange} icon={<CalendarCheck size={18} />} placeholder="e.g. 480" />
                  </>
                )}
              </>
            )}
          </div>

          <Button text={isLoading ? 'Loading...' : (isLogin ? 'Sign In' : 'Register')} type="submit" className="w-full py-3 bg-[#5FA2A2] hover:bg-[#4d8a8a] text-white rounded-lg font-bold shadow-md mt-4" disabled={isLoading} />
        </form>

        <div className="mt-6 text-center text-sm">
          <span className="text-slate-500">{isLogin ? "Don't have an account?" : "Already have an account?"}</span>
          {' '}
          <button type="button" onClick={() => setIsLogin(!isLogin)} className="text-[#5FA2A2] font-bold hover:underline">
            {isLogin ? "Register Now" : "Sign In"}
          </button>
        </div>
      </Card>
    </div>
  );
}

export default LoginPage;

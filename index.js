require('dotenv').config();
const express = require('express');
const cors = require('cors');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const sequelize = require('./db');
const { Op } = require('sequelize');

const User = require('./models/User');
const Intern = require('./models/InternProfile');
const Admin = require('./models/Admin');
const Attendance = require('./models/Attendance');
const DailyReport = require('./models/DailyReport');
const Submission = require('./models/Submission');
const Notification = require('./models/Notification');
const { authenticateToken, authorizeAdmin } = require('./middleware/auth');
const multer = require('multer');
const path = require('path');
const fs = require('fs');

const app = express();
app.use(express.json());
app.use(cors());

// Configure Multer for file uploads
const uploadDir = path.join(__dirname, 'uploads/reports');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, uniqueSuffix + path.extname(file.originalname));
  }
});

const upload = multer({ 
  storage: storage,
  limits: { fileSize: 100 * 1024 * 1024 } // 100MB
});

// Serve uploads folder
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

console.log('Registering routes...');

sequelize.sync({ alter: true })
  .then(() => console.log('Database synced successfully'))
  .catch(err => console.error('Error syncing database:', err));

app.get('/api/health', (req, res) => {
  console.log('Health check requested');
  res.json({ 
    status: 'ok', 
    message: 'Backend is running', 
    env_loaded: !!process.env.JWT_SECRET,
    jwt_secret_prefix: process.env.JWT_SECRET ? process.env.JWT_SECRET.substring(0, 3) : 'NONE'
  });
});

app.get('/api/test-notifications', async (req, res) => {
  console.log('Test notifications requested');
  try {
    const notifications = await Notification.findAll();
    res.json(notifications);
  } catch (error) {
    console.error('DEBUG NOTIFICATIONS ERROR:', error);
    res.status(500).json({ error: error.message, stack: error.stack });
  }
});

// Auth Routes
app.post('/api/auth/register', async (req, res) => {
  const t = await sequelize.transaction();
  try {
    const { name, email, password, role, gender, university, department, supervisor, start_date, phone_number, emergency_contact, emergency_contact_name, address, required_hours } = req.body;
    const existingUser = await User.findOne({ where: { email } });
    if (existingUser) return res.status(400).json({ message: 'User already exists' });
    const hashedPassword = await bcrypt.hash(password, 10);
    const user = await User.create({ name, email, password: hashedPassword, gender: (gender || 'other').toLowerCase() }, { transaction: t });
    if (role === 'admin') {
      await Admin.create({ user_id: user.user_id }, { transaction: t });
    } else {
      const anyAdmin = await Admin.findOne();
      await Intern.create({ 
        user_id: user.user_id, 
        admin_id: anyAdmin?.admin_id, 
        university, 
        department, 
        supervisor, 
        start_date, 
        phone_number, 
        emergency_contact, 
        emergency_contact_name, 
        address,
        required_hours: required_hours || 480
      }, { transaction: t });
    }
    await t.commit();
    const token = jwt.sign({ id: user.user_id, role: role || 'intern' }, process.env.JWT_SECRET, { expiresIn: '1d' });
    res.status(201).json({ token, user: { id: user.user_id, name: user.name, email: user.email, role: role || 'intern' } });
  } catch (error) {
    if (t) await t.rollback();
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/auth/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ where: { email }, include: [Admin, Intern] });
    if (!user) return res.status(400).json({ message: 'Invalid credentials' });
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) return res.status(400).json({ message: 'Invalid credentials' });
    const role = user.Admin ? 'admin' : 'intern';
    const token = jwt.sign({ id: user.user_id, role: role }, process.env.JWT_SECRET, { expiresIn: '1d' });
    res.json({ token, user: { id: user.user_id, name: user.name, email: user.email, role: role } });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.get('/api/auth/profile', authenticateToken, async (req, res) => {
  try {
    const user = await User.findByPk(req.user.id, { 
      include: [
        { model: Admin },
        { model: Intern }
      ] 
    });
    res.json(user);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.put('/api/auth/profile', authenticateToken, async (req, res) => {
  try {
    const { name, email, gender, phone_number, emergency_contact, emergency_contact_name, address } = req.body;
    const user = await User.findByPk(req.user.id);
    if (!user) return res.status(404).json({ message: 'User not found' });
    
    await user.update({ name, email, gender });
    
    const intern = await Intern.findOne({ where: { user_id: req.user.id } });
    if (intern) {
      await intern.update({ 
        phone_number,
        emergency_contact,
        emergency_contact_name,
        address
      });
    }
    
    res.json({ message: 'Profile updated successfully' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.put('/api/auth/update-password', authenticateToken, async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;
    const user = await User.findByPk(req.user.id);
    const isMatch = await bcrypt.compare(currentPassword, user.password);
    if (!isMatch) return res.status(400).json({ message: 'Current password incorrect' });
    
    const hashedPassword = await bcrypt.hash(newPassword, 10);
    await user.update({ password: hashedPassword });
    res.json({ message: 'Password updated successfully' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Admin Metrics
app.get('/api/admin/metrics', authenticateToken, authorizeAdmin, async (req, res) => {
  try {
    const totalInterns = await Intern.count();
    const today = new Date().toISOString().split('T')[0];
    const todayAttendance = await Attendance.count({ where: { work_date: today } });
    const pendingReports = await Submission.count({ where: { status: 'Pending', type: 'Daily Report' } });
    const pendingDocs = await Submission.count({ where: { status: 'Pending', type: 'Document' } });
    res.json({ totalInterns, todayAttendance: `${todayAttendance} | ${totalInterns}`, pendingReports, pendingDocs });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Intern CRUD
app.get('/api/admin/interns', authenticateToken, authorizeAdmin, async (req, res) => {
  try {
    const interns = await Intern.findAll({ include: [{ model: User, attributes: ['name', 'email', 'gender'] }], order: [['created_at', 'DESC']] });
    res.json(interns);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/admin/interns', authenticateToken, authorizeAdmin, async (req, res) => {
  const t = await sequelize.transaction();
  try {
    const { name, email, password, gender, university, department, supervisor, start_date, phone_number, emergency_contact, emergency_contact_name, address, required_hours } = req.body;
    const hashedPassword = await bcrypt.hash(password || 'password123', 10);
    const user = await User.create({ name, email, password: hashedPassword, gender: gender || 'other' }, { transaction: t });
    const anyAdmin = await Admin.findOne();
    const intern = await Intern.create({ 
      user_id: user.user_id, 
      admin_id: anyAdmin?.admin_id, 
      university, 
      department, 
      supervisor, 
      start_date, 
      phone_number, 
      emergency_contact, 
      emergency_contact_name, 
      address, 
      required_hours: required_hours || 480,
      status: 'Active' 
    }, { transaction: t });
    await t.commit();
    res.status(201).json(intern);
  } catch (error) {
    if (t) await t.rollback();
    res.status(500).json({ error: error.message });
  }
});

app.put('/api/admin/interns/:id', authenticateToken, authorizeAdmin, async (req, res) => {
  const t = await sequelize.transaction();
  try {
    const { id } = req.params;
    const { name, email, gender, university, department, supervisor, start_date, phone_number, emergency_contact, emergency_contact_name, address, status, required_hours } = req.body;
    const intern = await Intern.findByPk(id);
    if (!intern) return res.status(404).json({ message: 'Intern not found' });
    const user = await User.findByPk(intern.user_id);
    await user.update({ name, email, gender }, { transaction: t });
    await intern.update({ university, department, supervisor, start_date, phone_number, emergency_contact, emergency_contact_name, address, status, required_hours }, { transaction: t });
    await t.commit();
    res.json(intern);
  } catch (error) {
    if (t) await t.rollback();
    res.status(500).json({ error: error.message });
  }
});

app.delete('/api/admin/interns/:id', authenticateToken, authorizeAdmin, async (req, res) => {
  const t = await sequelize.transaction();
  try {
    const { id } = req.params;
    const intern = await Intern.findByPk(id);
    if (!intern) return res.status(404).json({ message: 'Intern not found' });
    const userId = intern.user_id;
    await intern.destroy({ transaction: t });
    await User.destroy({ where: { user_id: userId }, transaction: t });
    await t.commit();
    res.json({ message: 'Intern deleted' });
  } catch (error) {
    if (t) await t.rollback();
    res.status(500).json({ error: error.message });
  }
});

// Attendance Monitoring
app.get('/api/admin/attendance', authenticateToken, authorizeAdmin, async (req, res) => {
  try {
    const { date } = req.query;
    const targetDate = date || new Date().toISOString().split('T')[0];
    const attendance = await Attendance.findAll({ where: { work_date: targetDate }, include: [{ model: Intern, include: [{ model: User, attributes: ['name'] }] }] });
    res.json(attendance);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Reports & Submissions
app.get('/api/admin/reports/summary', authenticateToken, authorizeAdmin, async (req, res) => {
  try {
    const docSummary = {
      submitted: await Submission.count({ where: { type: 'Document' } }),
      approved: await Submission.count({ where: { type: 'Document', status: 'Verified' } }),
      pending: await Submission.count({ where: { type: 'Document', status: 'Pending' } }),
      missing: 0
    };
    const reportSummary = {
      submitted: await Submission.count({ where: { type: 'Daily Report' } }),
      approved: await Submission.count({ where: { type: 'Daily Report', status: 'Verified' } }),
      pending: await Submission.count({ where: { type: 'Daily Report', status: 'Pending' } }),
      missing: 0
    };
    res.json({ docSummary, reportSummary });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.get('/api/admin/reports/list', authenticateToken, authorizeAdmin, async (req, res) => {
  try {
    const { type } = req.query;
    let where = {};
    if (type && type !== 'All') where.type = type;
    const submissions = await Submission.findAll({ 
      where, 
      include: [{ 
        model: Intern, 
        include: [{ model: User, attributes: ['name', 'email'] }] 
      }], 
      order: [['created_at', 'DESC']] 
    });
    const results = submissions.map(s => ({
      id: s.document_id,
      name: s.Intern?.User?.name,
      email: s.Intern?.User?.email,
      team: s.Intern?.department,
      date: new Date(s.created_at).toLocaleDateString(),
      time: new Date(s.created_at).toLocaleTimeString(),
      type: s.type,
      status: s.status,
      fileName: s.file_name,
      file_path: s.file_path,
      remarks: s.description,
      created_at: s.created_at
    }));
    res.json(results);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/admin/submissions/:id/verify', authenticateToken, authorizeAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    const { status, admin_remarks } = req.body;
    const submission = await Submission.findByPk(id);
    if (!submission) return res.status(404).json({ message: 'Submission not found' });
    
    await submission.update({ status, admin_remarks });
    res.json({ message: `Submission ${status.toLowerCase()} successfully`, submission });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.get('/api/admin/recent-submissions', authenticateToken, authorizeAdmin, async (req, res) => {
  try {
    const submissions = await Submission.findAll({ include: [{ model: Intern, include: [{ model: User, attributes: ['name'] }] }], limit: 10, order: [['created_at', 'DESC']] });
    res.json(submissions);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.get('/api/admin/reports/missing', authenticateToken, authorizeAdmin, async (req, res) => {
  try {
    const { type } = req.query; // 'Daily Report' or 'Document'
    const interns = await Intern.findAll({ where: { status: 'Active' }, include: [{ model: User, attributes: ['name', 'email'] }] });
    const today = new Date().toISOString().split('T')[0];
    
    let missing = [];
    
    for (const intern of interns) {
      if (type === 'Daily Report') {
        const report = await Submission.findOne({
          where: {
            intern_id: intern.intern_id,
            type: 'Daily Report',
            date_submitted: {
              [Op.gte]: today
            }
          }
        });
        if (!report) {
          missing.push({
            id: intern.intern_id,
            name: intern.User?.name,
            email: intern.User?.email,
            date: today,
            type: 'Daily Report'
          });
        }
      } else if (type === 'Document') {
        const doc = await Submission.findOne({
          where: {
            intern_id: intern.intern_id,
            type: 'Document'
          }
        });
        if (!doc) {
          missing.push({
            id: intern.intern_id,
            name: intern.User?.name,
            email: intern.User?.email,
            date: intern.start_date || 'N/A',
            type: 'Document',
            files: 'Pending'
          });
        }
      }
    }
    res.json(missing);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Notifications
app.get('/api/notifications', authenticateToken, async (req, res) => {
  try {
    const notifications = await Notification.findAll({ where: { user_id: req.user.id }, order: [['created_at', 'DESC']] });
    res.json(notifications);
  } catch (error) {
    console.error('Error fetching notifications:', error);
    res.status(500).json({ error: error.message });
  }
});

// Intern Attendance & Metrics
app.get('/api/intern/attendance/status', authenticateToken, async (req, res) => {
  try {
    const intern = await Intern.findOne({ where: { user_id: req.user.id } });
    if (!intern) return res.status(404).json({ message: 'Intern profile not found' });

    const today = new Date().toISOString().split('T')[0];
    const attendance = await Attendance.findOne({
      where: {
        intern_id: intern.intern_id,
        work_date: today
      }
    });

    res.json(attendance || null);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/intern/attendance/time-in', authenticateToken, async (req, res) => {
  try {
    const intern = await Intern.findOne({ where: { user_id: req.user.id } });
    if (!intern) {
      console.log('Time-in failed: Intern profile not found for user', req.user.id);
      return res.status(404).json({ message: 'Intern profile not found' });
    }

    // Ensure no pending timeout exists (even from previous days)
    const active = await Attendance.findOne({
      where: {
        intern_id: intern.intern_id,
        time_out: null
      }
    });
    if (active) {
       console.log('Time-in failed: Active session exists from', active.work_date);
       return res.status(400).json({ 
         message: `You are still timed in from ${active.work_date}. Please time out for that day first.` 
       });
    }

    const today = new Date().toISOString().split('T')[0];
    const existingToday = await Attendance.findOne({
      where: {
        intern_id: intern.intern_id,
        work_date: today
      }
    });

    if (existingToday) {
      console.log('Time-in failed: Already timed in for today', today);
      return res.status(400).json({ message: 'Already timed in today' });
    }

    const now = new Date();
    const timeIn = now.toTimeString().split(' ')[0];
    
    // Logic: If time in is after 9:00 AM, status is 'Late'
    const hours = now.getHours();
    const minutes = now.getMinutes();
    let status = 'Present';
    if (hours > 9 || (hours === 9 && minutes > 0)) {
      status = 'Late';
    }

    const attendance = await Attendance.create({
      intern_id: intern.intern_id,
      work_date: today,
      time_in: timeIn,
      status: status
    });

    console.log('Time-in successful:', attendance.attendance_id);
    res.status(201).json(attendance);
  } catch (error) {
    console.error('Time-in error:', error);
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/intern/attendance/time-out', authenticateToken, async (req, res) => {
  try {
    const intern = await Intern.findOne({ where: { user_id: req.user.id } });
    if (!intern) return res.status(404).json({ message: 'Intern profile not found' });

    // Find the latest attendance record without a time-out
    const attendance = await Attendance.findOne({
      where: {
        intern_id: intern.intern_id,
        time_out: null
      },
      order: [['created_at', 'DESC']]
    });

    if (!attendance) {
      console.log('Time-out failed: No active time-in record found for intern', intern.intern_id);
      return res.status(400).json({ message: 'No active time-in record found' });
    }

    const now = new Date();
    const timeOut = now.toTimeString().split(' ')[0];

    // Calculate total hours using created_at to handle cross-day scenarios
    const startTime = new Date(attendance.created_at);
    const diffMs = now - startTime;
    let totalHours = Math.max(0, diffMs / (1000 * 60 * 60));
    
    // Cap at 8 hours maximum regardless of actual duration
    if (totalHours > 8) {
      totalHours = 8;
    }

    let finalStatus = 'Present';
    if (totalHours < 8) {
      finalStatus = 'Undertime';
    } else if (attendance.status === 'Late') {
      finalStatus = 'Late';
    }

    await attendance.update({
      time_out: timeOut,
      total_hours: totalHours.toFixed(2),
      status: finalStatus
    });

    console.log('Time-out successful:', attendance.attendance_id);
    res.json(attendance);
  } catch (error) {
    console.error('Time-out error:', error);
    res.status(500).json({ error: error.message });
  }
});

app.get('/api/intern/metrics', authenticateToken, async (req, res) => {
  try {
    const intern = await Intern.findOne({ where: { user_id: req.user.id } });
    if (!intern) return res.status(404).json({ message: 'Intern profile not found' });

    const totalPresent = await Attendance.count({ where: { intern_id: intern.intern_id, status: { [Op.in]: ['Present', 'Undertime'] } } });
    const totalAbsent = await Attendance.count({ where: { intern_id: intern.intern_id, status: 'Absent' } });

    const totalHoursResult = await Attendance.sum('total_hours', { where: { intern_id: intern.intern_id } });
    const totalRendered = parseFloat(totalHoursResult || 0).toFixed(2);
    const requiredHours = intern.required_hours || 480;
    const remainingHours = Math.max(0, requiredHours - totalRendered).toFixed(2);

    res.json({ 
      totalPresent, 
      totalAbsent, 
      totalRendered, 
      requiredHours,
      remainingHours 
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.get('/api/intern/attendance/history', authenticateToken, async (req, res) => {
  try {
    const intern = await Intern.findOne({ where: { user_id: req.user.id } });
    if (!intern) return res.status(404).json({ message: 'Intern profile not found' });

    const history = await Attendance.findAll({
      where: { intern_id: intern.intern_id },
      order: [['work_date', 'DESC']]
    });
    res.json(history);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Admin Metrics

app.put('/api/notifications/:id/read', authenticateToken, async (req, res) => {
  try {
    const notification = await Notification.findByPk(req.params.id);
    if (!notification) return res.status(404).json({ message: 'Notification not found' });
    await notification.update({ is_read: true });
    res.json(notification);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.put('/api/notifications/read-all', authenticateToken, async (req, res) => {
  try {
    await Notification.update({ is_read: true }, { where: { user_id: req.user.id, is_read: false } });
    res.json({ message: 'All notifications marked as read' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.delete('/api/notifications/:id', authenticateToken, async (req, res) => {
  try {
    await Notification.destroy({ where: { notification_id: req.params.id, user_id: req.user.id } });
    res.json({ message: 'Notification deleted' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Intern Reports
app.get('/api/intern/reports', authenticateToken, async (req, res) => {
  try {
    const intern = await Intern.findOne({ where: { user_id: req.user.id } });
    if (!intern) return res.status(404).json({ message: 'Intern profile not found' });

    const submissions = await Submission.findAll({
      where: { intern_id: intern.intern_id },
      include: [DailyReport],
      order: [['created_at', 'DESC']]
    });
    res.json(submissions);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/intern/reports', authenticateToken, upload.single('file'), async (req, res) => {
  const t = await sequelize.transaction();
  try {
    const intern = await Intern.findOne({ where: { user_id: req.user.id } });
    if (!intern) return res.status(404).json({ message: 'Intern profile not found' });

    const { title, tasks, challenges, date } = req.body;
    
    // Create Submission record
    const submission = await Submission.create({
      intern_id: intern.intern_id,
      type: 'Daily Report',
      file_name: req.file ? req.file.originalname : null,
      file_path: req.file ? `uploads/reports/${req.file.filename}` : null,
      date_submitted: date || new Date(),
      description: title,
      status: 'Pending'
    }, { transaction: t });

    // Create DailyReport record
    await DailyReport.create({
      document_id: submission.document_id,
      report_title: title,
      accomplishments: tasks, // Mapping tasks to accomplishments
      tasks_completed: tasks,
      challenges: challenges
    }, { transaction: t });

    await t.commit();
    res.status(201).json({ message: 'Daily report submitted successfully', submission });
  } catch (error) {
    if (t) await t.rollback();
    console.error('Submission error:', error);
    res.status(500).json({ error: error.message });
  }
});

app.use((req, res) => {
  res.status(404).json({ error: 'Route not found', path: req.originalUrl });
});

const PORT = process.env.PORT || 5001;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));

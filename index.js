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

const app = express();
app.use(express.json());
app.use(cors());

console.log('Registering routes...');

sequelize.sync({ alter: true })
  .then(() => console.log('Database synced successfully'))
  .catch(err => console.error('Error syncing database:', err));

app.get('/api/health', (req, res) => {
  console.log('Health check requested');
  res.json({ status: 'ok', message: 'Backend is running' });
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
    const { name, email, password, role, gender, university, department, supervisor, start_date, phone_number, emergency_contact, emergency_contact_name, address } = req.body;
    const existingUser = await User.findOne({ where: { email } });
    if (existingUser) return res.status(400).json({ message: 'User already exists' });
    const hashedPassword = await bcrypt.hash(password, 10);
    const user = await User.create({ name, email, password: hashedPassword, gender: (gender || 'other').toLowerCase() }, { transaction: t });
    if (role === 'admin') {
      await Admin.create({ user_id: user.user_id }, { transaction: t });
    } else {
      const anyAdmin = await Admin.findOne();
      await Intern.create({ user_id: user.user_id, admin_id: anyAdmin?.admin_id, university, department, supervisor, start_date, phone_number, emergency_contact, emergency_contact_name, address }, { transaction: t });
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
    const user = await User.findByPk(req.user.id, { include: [Admin, Intern] });
    res.json(user);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.put('/api/auth/profile', authenticateToken, async (req, res) => {
  try {
    const { name, email, gender, phone_number } = req.body;
    const user = await User.findByPk(req.user.id);
    if (!user) return res.status(404).json({ message: 'User not found' });
    await user.update({ name, email, gender });
    
    const intern = await Intern.findOne({ where: { user_id: req.user.id } });
    if (intern) {
      await intern.update({ phone_number });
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
    const { name, email, password, gender, university, department, supervisor, start_date, phone_number, emergency_contact, emergency_contact_name, address } = req.body;
    const hashedPassword = await bcrypt.hash(password || 'password123', 10);
    const user = await User.create({ name, email, password: hashedPassword, gender: gender || 'other' }, { transaction: t });
    const anyAdmin = await Admin.findOne();
    const intern = await Intern.create({ user_id: user.user_id, admin_id: anyAdmin?.admin_id, university, department, supervisor, start_date, phone_number, emergency_contact, emergency_contact_name, address, status: 'Active' }, { transaction: t });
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
    const { name, email, gender, university, department, supervisor, start_date, phone_number, emergency_contact, emergency_contact_name, address, status } = req.body;
    const intern = await Intern.findByPk(id);
    if (!intern) return res.status(404).json({ message: 'Intern not found' });
    const user = await User.findByPk(intern.user_id);
    await user.update({ name, email, gender }, { transaction: t });
    await intern.update({ university, department, supervisor, start_date, phone_number, emergency_contact, emergency_contact_name, address, status }, { transaction: t });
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
    const submissions = await Submission.findAll({ where, include: [{ model: Intern, include: [{ model: User, attributes: ['name'] }] }], order: [['created_at', 'DESC']] });
    const results = submissions.map(s => ({
      id: s.document_id,
      name: s.Intern?.User?.name,
      team: s.Intern?.department,
      time: new Date(s.created_at).toLocaleTimeString(),
      type: s.type,
      status: s.status,
      remarks: s.description,
      created_at: s.created_at
    }));
    res.json(results);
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

app.use((req, res) => {
  res.status(404).json({ error: 'Route not found', path: req.originalUrl });
});

const PORT = process.env.PORT || 5002;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));

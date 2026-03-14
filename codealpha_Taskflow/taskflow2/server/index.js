/**
 * TaskFlow — Backend Server
 * Express REST API + WebSocket real-time sync
 * Run: node server/index.js
 */

const express  = require('express');
const http     = require('http');
const WebSocket= require('ws');
const cors     = require('cors');
const bcrypt   = require('bcryptjs');
const jwt      = require('jsonwebtoken');
const { v4: uuid } = require('uuid');
const path     = require('path');

const app    = express();
const server = http.createServer(app);
const wss    = new WebSocket.Server({ server });
const PORT   = process.env.PORT || 3000;
const SECRET = process.env.JWT_SECRET || 'taskflow-dev-secret';

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, '..')));

// ─── Seed Data ────────────────────────────────────────────────
const db = {
  users: [
    { id:'u1', name:'Alex Lee',   email:'alex@company.com', password: bcrypt.hashSync('password',10), initials:'AL', role:'Product Manager', colorIdx:0 },
    { id:'u2', name:'Jane Doe',   email:'jane@company.com', password: bcrypt.hashSync('password',10), initials:'JD', role:'Designer',         colorIdx:1 },
    { id:'u3', name:'Bob Smith',  email:'bob@company.com',  password: bcrypt.hashSync('password',10), initials:'BS', role:'Engineer',         colorIdx:2 },
    { id:'u4', name:'Sara Kim',   email:'sara@company.com', password: bcrypt.hashSync('password',10), initials:'SK', role:'Engineer',         colorIdx:3 },
  ],
  projects: [
    { id:'p1', name:'Website Redesign', desc:'Complete overhaul of marketing site', color:'#7c6af5', members:['u1','u2','u3'], createdBy:'u1', createdAt: new Date().toISOString() },
    { id:'p2', name:'Mobile App v2',    desc:'Feature release for iOS and Android', color:'#3dca7a', members:['u1','u3','u4'], createdBy:'u1', createdAt: new Date().toISOString() },
    { id:'p3', name:'Q2 Campaign',      desc:'Marketing campaign for Q2 launch',    color:'#f5a623', members:['u1','u2'],       createdBy:'u1', createdAt: new Date().toISOString() },
  ],
  tasks: [
    { id:'t101', projectId:'p1', title:'Design new homepage wireframes', desc:'Create lo-fi and hi-fi mockups for the homepage.', status:'todo',        priority:'high',   assignee:'u2', tags:['Design','UX'],      due:'2026-03-25', createdBy:'u1', createdAt: new Date().toISOString() },
    { id:'t102', projectId:'p1', title:'Set up design system tokens',    desc:'Define color, spacing, typography tokens.',         status:'in-progress', priority:'medium', assignee:'u2', tags:['Design'],           due:'2026-03-20', createdBy:'u1', createdAt: new Date().toISOString() },
    { id:'t103', projectId:'p1', title:'Build hero section component',   desc:'React component for the hero with animation.',      status:'in-progress', priority:'high',   assignee:'u3', tags:['Frontend'],         due:'2026-03-22', createdBy:'u1', createdAt: new Date().toISOString() },
    { id:'t104', projectId:'p1', title:'Write copy for About page',      desc:'New brand voice copy for about section.',           status:'todo',        priority:'low',    assignee:'u1', tags:['Content'],          due:'2026-03-28', createdBy:'u1', createdAt: new Date().toISOString() },
    { id:'t105', projectId:'p1', title:'QA on mobile breakpoints',       desc:'Test all pages across devices.',                    status:'review',      priority:'medium', assignee:'u4', tags:['QA'],               due:'2026-03-26', createdBy:'u1', createdAt: new Date().toISOString() },
    { id:'t106', projectId:'p1', title:'Deploy to staging',              desc:'Push to staging for client review.',                status:'done',        priority:'high',   assignee:'u3', tags:['DevOps'],           due:'2026-03-15', createdBy:'u1', createdAt: new Date().toISOString() },
    { id:'t201', projectId:'p2', title:'Implement push notifications',   desc:'Firebase integration for push.',                    status:'in-progress', priority:'high',   assignee:'u3', tags:['Mobile','Backend'], due:'2026-03-22', createdBy:'u1', createdAt: new Date().toISOString() },
    { id:'t202', projectId:'p2', title:'Onboarding flow redesign',       desc:'Revamp the first-time user flow.',                  status:'todo',        priority:'medium', assignee:'u4', tags:['Mobile','UX'],      due:'2026-03-30', createdBy:'u1', createdAt: new Date().toISOString() },
    { id:'t203', projectId:'p2', title:'Fix login crash on Android',     desc:'Crash on Android 12 with biometric auth.',          status:'done',        priority:'urgent', assignee:'u3', tags:['Bug'],              due:'2026-03-14', createdBy:'u1', createdAt: new Date().toISOString() },
    { id:'t301', projectId:'p3', title:'Draft campaign brief',           desc:'Outline goals, audience, channels.',                status:'todo',        priority:'high',   assignee:'u1', tags:['Marketing'],        due:'2026-03-18', createdBy:'u1', createdAt: new Date().toISOString() },
    { id:'t302', projectId:'p3', title:'Design ad creatives',            desc:'Social and display ad banners.',                    status:'todo',        priority:'medium', assignee:'u2', tags:['Design'],           due:'2026-03-25', createdBy:'u1', createdAt: new Date().toISOString() },
  ],
  comments: [
    { id:'c1', taskId:'t101', userId:'u1', text:'Should we use Figma or Sketch?',           createdAt: new Date(Date.now()-7200000).toISOString() },
    { id:'c2', taskId:'t101', userId:'u2', text:'Going with Figma — will share link soon.',  createdAt: new Date(Date.now()-3600000).toISOString() },
    { id:'c3', taskId:'t103', userId:'u3', text:"Started on this, about 60% done.",          createdAt: new Date(Date.now()-10800000).toISOString() },
  ],
  notifications: {}, // userId -> []
};

// ─── Auth middleware ──────────────────────────────────────────
function auth(req, res, next) {
  const token = (req.headers.authorization || '').split(' ')[1];
  if (!token) return res.status(401).json({ error: 'No token' });
  try { req.user = jwt.verify(token, SECRET); next(); }
  catch { res.status(401).json({ error: 'Invalid token' }); }
}

// ─── WS broadcast helpers ─────────────────────────────────────
function broadcast(event, data, skipId) {
  const msg = JSON.stringify({ event, data, timestamp: new Date().toISOString() });
  wss.clients.forEach(ws => {
    if (ws.readyState === WebSocket.OPEN && ws.userId !== skipId) ws.send(msg);
  });
}
function broadcastToProject(projectId, event, data, skipId) {
  const proj = db.projects.find(p => p.id === projectId);
  if (!proj) return;
  const msg = JSON.stringify({ event, data, timestamp: new Date().toISOString() });
  wss.clients.forEach(ws => {
    if (ws.readyState === WebSocket.OPEN && ws.userId !== skipId && proj.members.includes(ws.userId)) ws.send(msg);
  });
}
function pushNotif(userId, text, type, meta = {}) {
  if (!db.notifications[userId]) db.notifications[userId] = [];
  const n = { id: uuid(), userId, text, type, meta, read: false, createdAt: new Date().toISOString() };
  db.notifications[userId].unshift(n);
  if (db.notifications[userId].length > 50) db.notifications[userId].length = 50;
  wss.clients.forEach(ws => {
    if (ws.readyState === WebSocket.OPEN && ws.userId === userId)
      ws.send(JSON.stringify({ event: 'notification:new', data: n }));
  });
}

// ─── WebSocket ────────────────────────────────────────────────
wss.on('connection', ws => {
  ws.on('message', raw => {
    try {
      const m = JSON.parse(raw);
      if (m.type === 'auth') {
        try { ws.userId = jwt.verify(m.token, SECRET).id; ws.send(JSON.stringify({ event: 'connected', data: { userId: ws.userId } })); }
        catch { ws.send(JSON.stringify({ event: 'error', data: 'Invalid token' })); }
      }
    } catch {}
  });
});

// ─── Helper: safe user ───────────────────────────────────────
function safeUser(u) { if (!u) return null; const { password: _, ...s } = u; return s; }

// ─── Helper: build project with nested data ───────────────────
function buildProject(proj) {
  const tasks = db.tasks
    .filter(t => t.projectId === proj.id)
    .map(t => ({ ...t, comments: db.comments.filter(c => c.taskId === t.id) }));
  const members = proj.members.map(uid => safeUser(db.users.find(u => u.id === uid))).filter(Boolean);
  return { ...proj, tasks, members };
}

// ─────────────────────────────────────────────────────────────
// AUTH ROUTES
// ─────────────────────────────────────────────────────────────
app.post('/api/auth/register', async (req, res) => {
  const { name, email, password, role } = req.body;
  if (!name || !email || !password) return res.status(400).json({ error: 'Missing fields' });
  if (db.users.find(u => u.email === email)) return res.status(409).json({ error: 'Email taken' });
  const initials = name.trim().split(' ').map(w => w[0]).join('').toUpperCase().slice(0,2);
  const user = { id: uuid(), name, email, password: await bcrypt.hash(password, 10), initials, role: role || 'Member', colorIdx: db.users.length % 6, createdAt: new Date().toISOString() };
  db.users.push(user);
  const token = jwt.sign({ id: user.id }, SECRET, { expiresIn: '7d' });
  res.status(201).json({ token, user: safeUser(user) });
});

app.post('/api/auth/login', async (req, res) => {
  const { email, password } = req.body;
  const user = db.users.find(u => u.email === email);
  if (!user || !(await bcrypt.compare(password, user.password))) return res.status(401).json({ error: 'Invalid credentials' });
  const token = jwt.sign({ id: user.id }, SECRET, { expiresIn: '7d' });
  res.json({ token, user: safeUser(user) });
});

app.get('/api/auth/me', auth, (req, res) => {
  const u = db.users.find(u => u.id === req.user.id);
  if (!u) return res.status(404).json({ error: 'Not found' });
  res.json(safeUser(u));
});

// ─────────────────────────────────────────────────────────────
// USERS
// ─────────────────────────────────────────────────────────────
app.get('/api/users', auth, (req, res) => res.json(db.users.map(safeUser)));

// ─────────────────────────────────────────────────────────────
// PROJECTS
// ─────────────────────────────────────────────────────────────
app.get('/api/projects', auth, (req, res) => {
  const projs = db.projects.filter(p => p.members.includes(req.user.id)).map(buildProject);
  res.json(projs);
});

app.post('/api/projects', auth, (req, res) => {
  const { name, desc, color, members } = req.body;
  if (!name) return res.status(400).json({ error: 'Name required' });
  const p = { id: uuid(), name, desc: desc || '', color: color || '#7c6af5', members: [req.user.id, ...(members || []).filter(id => id !== req.user.id)], createdBy: req.user.id, createdAt: new Date().toISOString() };
  db.projects.push(p);
  broadcast('project:created', { project: buildProject(p) }, req.user.id);
  res.status(201).json(p);
});

app.get('/api/projects/:id', auth, (req, res) => {
  const p = db.projects.find(p => p.id === req.params.id);
  if (!p) return res.status(404).json({ error: 'Not found' });
  if (!p.members.includes(req.user.id)) return res.status(403).json({ error: 'Forbidden' });
  res.json(buildProject(p));
});

app.patch('/api/projects/:id', auth, (req, res) => {
  const p = db.projects.find(p => p.id === req.params.id);
  if (!p) return res.status(404).json({ error: 'Not found' });
  if (p.createdBy !== req.user.id) return res.status(403).json({ error: 'Forbidden' });
  ['name','desc','color','members'].forEach(f => { if (req.body[f] !== undefined) p[f] = req.body[f]; });
  broadcastToProject(p.id, 'project:updated', { project: buildProject(p) }, req.user.id);
  res.json(p);
});

app.delete('/api/projects/:id', auth, (req, res) => {
  const i = db.projects.findIndex(p => p.id === req.params.id);
  if (i === -1) return res.status(404).json({ error: 'Not found' });
  if (db.projects[i].createdBy !== req.user.id) return res.status(403).json({ error: 'Forbidden' });
  db.projects.splice(i, 1);
  db.tasks = db.tasks.filter(t => t.projectId !== req.params.id);
  broadcast('project:deleted', { projectId: req.params.id });
  res.json({ success: true });
});

// ─────────────────────────────────────────────────────────────
// TASKS
// ─────────────────────────────────────────────────────────────
app.get('/api/projects/:pid/tasks', auth, (req, res) => {
  const p = db.projects.find(p => p.id === req.params.pid);
  if (!p || !p.members.includes(req.user.id)) return res.status(403).json({ error: 'Forbidden' });
  const tasks = db.tasks.filter(t => t.projectId === req.params.pid).map(t => ({ ...t, comments: db.comments.filter(c => c.taskId === t.id) }));
  res.json(tasks);
});

app.post('/api/projects/:pid/tasks', auth, (req, res) => {
  const p = db.projects.find(p => p.id === req.params.pid);
  if (!p || !p.members.includes(req.user.id)) return res.status(403).json({ error: 'Forbidden' });
  const { title, desc, status, priority, assignee, tags, due } = req.body;
  if (!title) return res.status(400).json({ error: 'Title required' });
  const t = { id: uuid(), projectId: req.params.pid, title, desc: desc || '', status: status || 'todo', priority: priority || 'medium', assignee: assignee || null, tags: tags || [], due: due || null, createdBy: req.user.id, createdAt: new Date().toISOString() };
  db.tasks.push(t);
  if (assignee && assignee !== req.user.id) {
    pushNotif(assignee, `You were assigned "${title}"`, 'task_assigned', { taskId: t.id });
  }
  const full = { ...t, comments: [] };
  broadcastToProject(p.id, 'task:created', { task: full }, req.user.id);
  res.status(201).json(full);
});

app.patch('/api/tasks/:id', auth, (req, res) => {
  const t = db.tasks.find(t => t.id === req.params.id);
  if (!t) return res.status(404).json({ error: 'Not found' });
  const p = db.projects.find(p => p.id === t.projectId);
  if (!p?.members.includes(req.user.id)) return res.status(403).json({ error: 'Forbidden' });
  const prev = t.status;
  ['title','desc','status','priority','assignee','tags','due'].forEach(f => { if (req.body[f] !== undefined) t[f] = req.body[f]; });
  t.updatedAt = new Date().toISOString();
  if (req.body.status && req.body.status !== prev && t.createdBy && t.createdBy !== req.user.id) {
    const lbls = { todo:'To Do','in-progress':'In Progress',review:'In Review',done:'Done' };
    pushNotif(t.createdBy, `"${t.title}" moved to ${lbls[t.status]}`, 'task_moved', { taskId: t.id });
  }
  const full = { ...t, comments: db.comments.filter(c => c.taskId === t.id) };
  broadcastToProject(p.id, 'task:updated', { task: full }, req.user.id);
  res.json(full);
});

app.delete('/api/tasks/:id', auth, (req, res) => {
  const i = db.tasks.findIndex(t => t.id === req.params.id);
  if (i === -1) return res.status(404).json({ error: 'Not found' });
  const t = db.tasks[i];
  const p = db.projects.find(p => p.id === t.projectId);
  if (!p?.members.includes(req.user.id)) return res.status(403).json({ error: 'Forbidden' });
  db.tasks.splice(i, 1);
  db.comments = db.comments.filter(c => c.taskId !== req.params.id);
  broadcastToProject(p.id, 'task:deleted', { taskId: req.params.id }, req.user.id);
  res.json({ success: true });
});

app.get('/api/my-tasks', auth, (req, res) => {
  const tasks = db.tasks
    .filter(t => t.assignee === req.user.id)
    .map(t => {
      const p = db.projects.find(p => p.id === t.projectId);
      return { ...t, projectName: p?.name, projectColor: p?.color, comments: db.comments.filter(c => c.taskId === t.id) };
    });
  res.json(tasks);
});

// ─────────────────────────────────────────────────────────────
// COMMENTS
// ─────────────────────────────────────────────────────────────
app.get('/api/tasks/:tid/comments', auth, (req, res) => {
  const cmts = db.comments.filter(c => c.taskId === req.params.tid).map(c => ({ ...c, user: safeUser(db.users.find(u => u.id === c.userId)) }));
  res.json(cmts);
});

app.post('/api/tasks/:tid/comments', auth, (req, res) => {
  const t = db.tasks.find(t => t.id === req.params.tid);
  if (!t) return res.status(404).json({ error: 'Task not found' });
  const p = db.projects.find(p => p.id === t.projectId);
  if (!p?.members.includes(req.user.id)) return res.status(403).json({ error: 'Forbidden' });
  const { text } = req.body;
  if (!text?.trim()) return res.status(400).json({ error: 'Text required' });
  const commenter = db.users.find(u => u.id === req.user.id);
  const c = { id: uuid(), taskId: req.params.tid, userId: req.user.id, text: text.trim(), createdAt: new Date().toISOString() };
  db.comments.push(c);
  const full = { ...c, user: safeUser(commenter) };
  // Notify task assignee and creator
  [...new Set([t.assignee, t.createdBy].filter(id => id && id !== req.user.id))].forEach(uid => {
    pushNotif(uid, `${commenter?.name} commented on "${t.title}"`, 'comment', { taskId: t.id });
  });
  broadcastToProject(p.id, 'comment:created', { comment: full, taskId: t.id }, req.user.id);
  res.status(201).json(full);
});

// ─────────────────────────────────────────────────────────────
// NOTIFICATIONS
// ─────────────────────────────────────────────────────────────
app.get('/api/notifications', auth, (req, res) => res.json(db.notifications[req.user.id] || []));
app.patch('/api/notifications/read-all', auth, (req, res) => {
  (db.notifications[req.user.id] || []).forEach(n => n.read = true);
  res.json({ success: true });
});
app.patch('/api/notifications/:id/read', auth, (req, res) => {
  const n = (db.notifications[req.user.id] || []).find(n => n.id === req.params.id);
  if (n) n.read = true;
  res.json({ success: true });
});

// ─── Catch-all serve frontend ────────────────────────────────
app.get('*', (req, res) => res.sendFile(path.join(__dirname, '..', 'index.html')));

// ─── Start ───────────────────────────────────────────────────
server.listen(PORT, () => {
  console.log(`\n🚀  TaskFlow running at http://localhost:${PORT}`);
  console.log(`📡  WebSocket active\n`);
  console.log(`Demo accounts (password: "password"):`);
  console.log(`  alex@company.com   jane@company.com`);
  console.log(`  bob@company.com    sara@company.com\n`);
});

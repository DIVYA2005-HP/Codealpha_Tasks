# TaskFlow

Collaborative project management — full-stack with auth, real-time WebSockets, and Kanban boards.

## Quick Start

```bash
npm install
npm start
# Open http://localhost:3000
```

## Demo Accounts (password: `password`)

| Email | Name | Role |
|-------|------|------|
| alex@company.com | Alex Lee | Product Manager |
| jane@company.com | Jane Doe | Designer |
| bob@company.com | Bob Smith | Engineer |
| sara@company.com | Sara Kim | Engineer |

## Features

- **Auth** — Register / sign in with JWT
- **Projects** — Create & manage group projects with colour coding
- **Kanban Board** — To Do / In Progress / In Review / Done columns
- **Tasks** — Assignee, priority, tags, due date, description
- **Comments** — Threaded comments on every task
- **Notifications** — Auto-notified on assignment, status changes, comments
- **Real-time** — WebSocket pushes live updates to all collaborators
- **My Tasks** — Cross-project view of tasks assigned to you
- **Team** — Member roster with stats

## Structure

```
taskflow/
├── index.html        ← Full frontend (self-contained, no bundler)
├── package.json
├── README.md
└── server/
    └── index.js      ← Express REST API + WebSocket server
```

## API

| Method | Path | Description |
|--------|------|-------------|
| POST | /api/auth/register | Create account |
| POST | /api/auth/login | Sign in |
| GET | /api/auth/me | Current user |
| GET | /api/users | All users |
| GET | /api/projects | My projects |
| POST | /api/projects | Create project |
| GET | /api/projects/:id | Project detail |
| PATCH | /api/projects/:id | Update project |
| DELETE | /api/projects/:id | Delete project |
| POST | /api/projects/:id/tasks | Create task |
| PATCH | /api/tasks/:id | Update task |
| DELETE | /api/tasks/:id | Delete task |
| GET | /api/my-tasks | My assigned tasks |
| POST | /api/tasks/:id/comments | Post comment |
| GET | /api/notifications | My notifications |
| PATCH | /api/notifications/read-all | Mark all read |

## Notes

- Data is in-memory and resets on server restart. Swap `db` for a real database (SQLite/Postgres/MongoDB) for persistence.
- Set `JWT_SECRET` env var in production.

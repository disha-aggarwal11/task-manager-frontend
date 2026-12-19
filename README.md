# Task Manager Frontend

A modern React + Vite + Tailwind CSS frontend for the Task Manager Spring Boot API.

## Features

- **Authentication**: Login, Sign Up, Google OAuth2 sign-in, Forgot Password, and Reset Password flows with automatic JWT access token refresh.
- **Dashboard (`/dashboard`)**: Live stats, weekly progress chart, upcoming deadlines, priority-aware task creation/editing, and quick filters.
- **My Tasks (`/tasks`)**: Full task management with status & priority filters, sorting, search (including `?q=` query support), and inline CRUD.
- **Calendar (`/calendar`)**: Monthly calendar grid with task indicators and quick task scheduling on any selected date.
- **Projects Board (`/projects`)**: Priority-based Kanban workspace (`High`, `Medium`, `Low`, `Completed`) for organizing and moving tasks.
- **Reports & Analytics (`/reports`)**: Live completion rate, 7-day activity chart, priority breakdown, and task summary metrics.
- **Notifications (`/notifications`)**: Automatic deadline alerts for overdue, due-today, upcoming, and completed tasks with read tracking.
- **Profile (`/profile`)**: View stats, edit username/email (with automatic JWT refresh on email change), and change password.
- **Help Center (`/help`) & Plans (`/upgrade`)**: Searchable FAQs, quick guides, and plan overview.

## Getting Started

1. Install dependencies:
   ```bash
   npm install
   ```
2. Optionally set `VITE_API_BASE_URL` in a `.env` file (defaults to `http://localhost:8080`).
3. Start the dev server:
   ```bash
   npm run dev
   ```

## Scripts

- `npm run dev` — Start Vite development server
- `npm run build` — Build for production
- `npm run lint` — Run ESLint
- `npm run preview` — Preview production build

## Related Repositories

- Backend API: https://github.com/disha-aggarwal11/task-manager
- Frontend App: https://github.com/disha-aggarwal11/task-manager-frontend

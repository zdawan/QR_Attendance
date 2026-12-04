# Smart Attendance System

Smart Attendance System is a Next.js web application for managing classroom attendance with QR-based workflows. It provides separate experiences for students, faculty, and administrators, making attendance easier to record, review, and manage.

## Features

- QR-based attendance flow for quick student check-in.
- Separate student, faculty, and administrator areas.
- Student dashboard for attendance links, history, and status information.
- Faculty tools for creating and managing attendance sessions.
- Administrator login and access-control workflow.
- URL validation and attendance-route context helpers.
- Responsive interface built with React and Tailwind CSS.
- Reusable UI components based on Radix UI and Lucide icons.
- Form validation with React Hook Form and Zod.
- Data visualisation support with Recharts.

## Technology Stack

- Next.js 15
- React 19
- JavaScript and TypeScript
- Tailwind CSS
- Radix UI
- React Hook Form
- Zod
- Lucide React
- Recharts
- QR parsing with `jsqr`

## Project Structure

```text
app/
├── login/
│   ├── admin/       # Administrator authentication and supporting flows
│   ├── faculty/     # Faculty authentication and supporting flows
│   └── student/     # Student authentication and supporting flows
├── student/
│   └── dashboard/   # Student attendance dashboard and URL context helpers
├── faculty/         # Faculty attendance-management pages
└── ...              # Shared application routes and UI

components/          # Reusable interface components
lib/                 # Shared utilities and application logic
public/               # Static assets
```

## Getting Started

### Prerequisites

- Node.js 18.18 or newer
- npm, pnpm, yarn, or another compatible package manager

### Installation

```bash
git clone https://github.com/zdawan/QR_Attendance.git
cd QR_Attendance
npm install
```

### Run the development server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

## Available Scripts

```bash
npm run dev      # Start the development server
npm run build    # Create a production build
npm run start    # Start the production server
npm run lint     # Run the project linter
```

## Attendance Workflow

1. A faculty member creates or opens an attendance session.
2. The system provides an attendance route or QR-based entry point.
3. A student opens the route and signs in through the student flow.
4. The attendance context is checked before the session is used.
5. Faculty can review attendance activity from the faculty area.
6. Administrators can manage access and review system-level workflows.

## Configuration

If the application uses external services, create a local `.env.local` file and add the required project-specific variables. Do not commit passwords, private keys, or production credentials to GitHub.

Example:

```env
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

## Production Build

Before deployment, verify the application locally:

```bash
npm run lint
npm run build
npm run start
```

The project can be deployed to a Next.js-compatible hosting provider such as Vercel after the required environment variables and application services are configured.

## Contributing

1. Create a feature branch.
2. Make focused changes that match the existing student, faculty, or administrator workflow.
3. Run linting and a production build before opening a pull request.
4. Explain the user-facing behavior and testing performed in the pull request description.

## License

This project is currently marked as ISC in `package.json`.

## Project Status

The project is under active development. Features and integrations may change as the attendance workflows are refined.

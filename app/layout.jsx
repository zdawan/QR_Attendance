import './globals.css';
export const metadata = {
    title: 'Smart Attendance System',
    description: 'Smart QR-based attendance management system for students, faculty, and administrators.',
};
export default function RootLayout({ children, }) {
    return (<html lang="en">
      <body>{children}</body>
    </html>);
}

// app/layout.js
import './globals.css';
import { AppProviders } from '@/context/AuthContext';

export const metadata = {
  title: 'Crime Reporting System',
  description: 'Citizen crime reporting platform',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body className="antialiased">
        <AppProviders>
          {children}
        </AppProviders>
      </body>
    </html>
  );
}
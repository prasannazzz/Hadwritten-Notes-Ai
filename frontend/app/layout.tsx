import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
    title: 'NotesMind — Handwritten Notes AI',
    description: 'Upload handwritten PDFs and ask questions using local AI.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
    return (
        <html lang="en" className="dark">
            <body className="min-h-screen antialiased">{children}</body>
        </html>
    );
}

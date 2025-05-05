import type {Metadata} from 'next';
import { Inter } from "next/font/google"; // Use Inter font for better readability
import './globals.css';
import { Toaster } from "@/components/ui/toaster" // Import Toaster

const inter = Inter({ subsets: ["latin"], variable: "--font-sans" }); // Define Inter font

export const metadata: Metadata = {
  title: 'SchoolFlow Inventory', // Update App Title
  description: 'Streamline school inventory management', // Update App Description
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning> {/* Add suppressHydrationWarning for potential theme/extension issues */}
      <body className={`${inter.variable} font-sans antialiased`}> {/* Use Inter font */}
        {children}
        <Toaster /> {/* Add Toaster component */}
      </body>
    </html>
  );
}

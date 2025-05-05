import type {Metadata} from 'next';
import { Inter } from "next/font/google"; // Use Inter font for better readability
import './globals.css';
import { Toaster } from "@/components/ui/toaster" // Import Toaster
import { ThemeProvider } from "@/components/theme-provider"; // Import ThemeProvider

const inter = Inter({ subsets: ["latin"], variable: "--font-sans" }); // Define Inter font variable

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
      <body className={cn("min-h-screen bg-background font-sans antialiased", inter.variable)}> {/* Apply font variable */}
        <ThemeProvider
          attribute="class"
          defaultTheme="system"
          enableSystem
          disableTransitionOnChange
        >
          {children}
          <Toaster /> {/* Add Toaster component */}
        </ThemeProvider>
      </body>
    </html>
  );
}

// Import cn utility if not already imported implicitly by other files in the same directory
import { cn } from "@/lib/utils";

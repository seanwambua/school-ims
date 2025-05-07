
'use client';

import { useState, useEffect } from 'react';

interface ClientOnlyDateProps {
  date: Date | string; // Allow string for dates coming from deserialized state
  options?: Intl.DateTimeFormatOptions;
  className?: string;
}

export function ClientOnlyDate({ date, options, className }: ClientOnlyDateProps) {
  const [formattedDate, setFormattedDate] = useState<string | null>(null);

  useEffect(() => {
    // Ensure date is a Date object before formatting
    const dateObj = typeof date === 'string' ? new Date(date) : date;
    if (dateObj instanceof Date && !isNaN(dateObj.getTime())) {
       setFormattedDate(dateObj.toLocaleDateString(undefined, options));
    } else {
      // Handle invalid date input if necessary, or fallback
      setFormattedDate('Invalid Date');
    }
  }, [date, options]);

  if (!formattedDate) {
    // Render a consistent, non-locale-specific format during server render and initial client render
    const dateObj = typeof date === 'string' ? new Date(date) : date;
    if (dateObj instanceof Date && !isNaN(dateObj.getTime())) {
      return <span className={className}>{dateObj.toISOString().split('T')[0]}</span>;
    }
    return <span className={className}>Loading...</span>; // Or some placeholder for invalid/loading
  }

  return <span className={className}>{formattedDate}</span>;
}

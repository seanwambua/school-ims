
'use client';

import { useState, useEffect } from 'react';

interface ClientOnlyDateProps {
  date: Date | string; // Allow string for dates coming from deserialized state
  options?: Intl.DateTimeFormatOptions;
  className?: string;
}

export function ClientOnlyDate({ date, options, className }: ClientOnlyDateProps) {
  const [formattedDate, setFormattedDate] = useState<string | null>(null);
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  useEffect(() => {
    if (!isMounted) return;

    const dateObj = typeof date === 'string' ? new Date(date) : date;

    if (dateObj instanceof Date && !isNaN(dateObj.getTime())) {
      let formatted;
      // Check if any time-related options are present
      const hasTimeOptions = options && (
        options.hour !== undefined ||
        options.minute !== undefined ||
        options.second !== undefined ||
        options.timeStyle !== undefined ||
        options.timeZoneName !== undefined || // Although timeZoneName can be used with date-only, it's safer with toLocaleString if other time parts are there
        options.hour12 !== undefined ||
        options.hourCycle !== undefined
      );

      try {
        if (hasTimeOptions) {
          formatted = dateObj.toLocaleString(undefined, options);
        } else {
          // Ensure no time-related options are passed to toLocaleDateString if they were somehow missed by the check
          const dateOnlyOptions = { ...options };
          delete dateOnlyOptions.hour;
          delete dateOnlyOptions.minute;
          delete dateOnlyOptions.second;
          delete dateOnlyOptions.timeStyle;
          // timeZoneName might be acceptable for toLocaleDateString in some contexts, but be cautious.
          // For simplicity, if major time parts are not there, we assume date-only.
          
          formatted = dateObj.toLocaleDateString(undefined, dateOnlyOptions);
        }
        setFormattedDate(formatted);
      } catch (error) {
        console.error("Error formatting date:", error, "Date:", date, "Options:", options);
        setFormattedDate('Invalid Date Options');
      }
    } else {
      setFormattedDate('Invalid Date');
    }
  }, [date, options, isMounted]);

  if (!isMounted) {
    // Fallback for server-side rendering or before hydration
    // This should render a non-locale specific format or a placeholder
    const initialDateObj = typeof date === 'string' ? new Date(date) : date;
    if (initialDateObj instanceof Date && !isNaN(initialDateObj.getTime())) {
        // A simple, non-locale specific, date-only format for SSR
        const year = initialDateObj.getFullYear();
        const month = (initialDateObj.getMonth() + 1).toString().padStart(2, '0');
        const day = initialDateObj.getDate().toString().padStart(2, '0');
        return <span className={className}>{`${year}-${month}-${day}`}</span>;
    }
    return <span className={className}>Loading...</span>; // Or a skeleton
  }

  return <span className={className}>{formattedDate}</span>;
}


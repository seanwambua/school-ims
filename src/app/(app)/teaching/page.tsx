
'use client';

import * as React from 'react';
import { StaffManagementSection } from '@/components/management/StaffManagementSection';
import { GradesManagementSection } from '@/components/management/GradesManagementSection';
import { motion as fm } from "framer-motion"; 
import { logAuditEvent, useCurrentUserIdentity } from '@/lib/audit-logger';

const pageVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: {
    opacity: 1,
    y: 0,
    transition: {
      duration: 0.5,
      ease: "easeOut",
    },
  },
};

export default function TeachingPage() {
  const currentUser = useCurrentUserIdentity();
  
  React.useEffect(() => {
    logAuditEvent({
      action: 'VIEW_SETTINGS_PAGE', // Consider a more specific action like 'VIEW_TEACHING_MANAGEMENT_PAGE'
      details: 'User viewed teaching staff and grades management page.',
      userContext: currentUser
    });
  }, [currentUser]);

  return (
    <fm.div 
      className="flex flex-col gap-6 md:gap-8 w-full"
      variants={pageVariants}
      initial="hidden"
      animate="visible"
    >
      <h1 className="text-2xl sm:text-3xl font-bold">Teaching Management</h1>
      
      <div className="space-y-6 md:space-y-8">
        <StaffManagementSection />
        <GradesManagementSection />
      </div>
    </fm.div>
  );
}

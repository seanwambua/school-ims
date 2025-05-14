
'use client';

import * as React from 'react';
import { StaffManagementSection } from '@/components/management/StaffManagementSection';
import { motion as fm } from "framer-motion"; 
// Audit logging disabled
// import { logAuditEvent, useCurrentUserIdentity } from '@/lib/audit-logger';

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

export default function StaffPage() {
  // Audit logging disabled
  // const currentUser = useCurrentUserIdentity();
  
  // React.useEffect(() => {
  //   logAuditEvent({
  //     action: 'VIEW_STAFF_MANAGEMENT_PAGE', 
  //     details: 'User viewed staff management page.',
  //     userContext: currentUser
  //   });
  // }, [currentUser]);

  return (
    <fm.div 
      className="flex flex-col gap-6 md:gap-8 w-full"
      variants={pageVariants}
      initial="hidden"
      animate="visible"
    >
      <h1 className="text-2xl sm:text-3xl font-bold">Staff Management</h1>
      
      <div className="space-y-6 md:space-y-8">
        <StaffManagementSection />
      </div>
    </fm.div>
  );
}


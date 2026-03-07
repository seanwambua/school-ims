
'use client';

import * as React from 'react';
import { GradesManagementSection } from '@/components/management/GradesManagementSection';
import { motion as fm } from "framer-motion"; 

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

export default function GradesPage() {
  return (
    <fm.div 
      className="flex flex-col gap-6 md:gap-8 w-full"
      variants={pageVariants}
      initial="hidden"
      animate="visible"
    >
      <h1 className="text-2xl sm:text-3xl font-bold">Grades & Classes Management</h1>
      
      <div className="space-y-6 md:space-y-8">
        <GradesManagementSection />
      </div>
    </fm.div>
  );
}

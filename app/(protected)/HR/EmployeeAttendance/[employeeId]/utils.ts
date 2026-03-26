//app\(protected)\HR\EmployeeAttendance\[employeeId]\utils.ts
import { Clock, CalendarOff, Bed, Sun, Hourglass } from 'lucide-react';
import React from 'react';

export const getStatusVisuals = (status: string): { icon: React.ReactNode, color: string } => {
  switch (status) {
    case 'Present':
      return { 
        icon: React.createElement(Clock, { className: "h-4 w-4" }), 
        color: 'bg-green-100 text-green-800' 
      };
    case 'Absent':
      return { 
        icon: React.createElement(CalendarOff, { className: "h-4 w-4" }), 
        color: 'bg-red-100 text-red-800' 
      };
    case 'Sick Leave':
    case 'Annual Leave':
    case 'Casual Leave':
    case 'Paid Leave':
      return { 
        icon: React.createElement(Bed, { className: "h-4 w-4" }), 
        color: 'bg-blue-100 text-blue-800' 
      };
    case 'Holiday':
    case 'Paid Holiday':
    case 'Global Holiday':
      return { 
        icon: React.createElement(Sun, { className: "h-4 w-4" }), 
        color: 'bg-yellow-100 text-yellow-800' 
      };
    case 'Unpaid Holiday':
    case 'Unpaid Leave':
      return { 
        icon: React.createElement(Hourglass, { className: "h-4 w-4" }), 
        color: 'bg-orange-100 text-orange-800' 
      };
    default:
      return { 
        icon: React.createElement(Hourglass, { className: "h-4 w-4" }), 
        color: 'bg-gray-100 text-gray-800' 
      };
  }
};
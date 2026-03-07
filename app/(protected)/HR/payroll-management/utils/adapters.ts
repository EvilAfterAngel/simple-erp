// app/(protected)/HR/payroll-management/utils/adapters.ts
export const adaptPayrollPeriod = (period: any) => {
  const MONTH_NAMES = [
    "January", "February", "March", "April", "May", "June", 
    "July", "August", "September", "October", "November", "December"
  ];
  
  return {
    ...period,
    month_display: MONTH_NAMES[period.month - 1] || `Month ${period.month}`,
    name: `${MONTH_NAMES[period.month - 1]} ${period.year}`,
  };
};

export const adaptEmployee = (employee: any) => {
  return {
    ...employee,
    full_name: employee.full_name || `${employee.first_name} ${employee.last_name}`,
    department: typeof employee.department === 'object' 
      ? employee.department?.department_name || ''
      : employee.department || '',
    branch: typeof employee.branch === 'object'
      ? employee.branch?.name || ''
      : employee.branch || '',
  };
};
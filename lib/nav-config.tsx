// lib/nav-config.tsx

import { LucideIcon, LayoutDashboard, ShoppingBag, Truck, Users, PiggyBank, Settings } from "lucide-react";

// Define the exact list of departments used in the system and middleware
export type DepartmentName = 'Administrator' | 'Sale' | 'Inventory' | 'HR' | 'Accountant';
export type DepartmentAccess = '*' | DepartmentName; // '*' means all authenticated users

// Define the interface for a navigation item
export interface NavItem {
  title: string;
  url: string;
  icon: LucideIcon;
  // This array lists the department names that are authorized to view this item
  departments: DepartmentAccess[];
  permission?: string;
  isActive?: boolean;
  // Note: Omit ensures sub-items don't have redundant properties like 'icon' or 'departments'
  items?: Omit<NavItem, 'icon' | 'departments'>[]; 
}

export const FULL_NAV_ITEMS: NavItem[] = [
  // --- Common Routes ---
  {
    title: "Home",
    url: "/",
    icon: LayoutDashboard,
    departments: ['*', 'Administrator'],
  },
  {
    title: "User Profile",
    url: "/user-profile",
    icon: Users,
    departments: ['*', 'Administrator'], 
    items: [
      { title: "Profile", url: "/user-profile", permission: "view_userprofile" },
    ],
  },

  // --- Sale Department ---
  {
    title: "Sales Management",
    url: "/Sale", // Main URL, often redirects to /Sale/dashboard
    icon: ShoppingBag,
    departments: ['Sale', 'Administrator'],
    items: [
      { title: "Sales Dashboard", url: "/Sale/dashboard", permission: "view_saledashboard" },
      { title: "Manage Invoice", url: "/Sale/invoice", permission: "view_saleorder" },
      { title: "Manage Challan", url: "/Sale/challan", permission: "view_challan" },
      { title: "Client Lookup", url: "/Sale/customers", permission: "view_customer" },
      { title: "Stock Lookup", url: "/Sale/stock", permission: "view_stock" },
      { title: "Manage Exchange", url: "/Sale/Exchange", permission: "view_exchanges" },
      { title: "Manage SOCL", url: "/Sale/invoice", permission: "view_returns" },
      { title: "Manage Quotation", url: "/Sale/quotations", permission: "view_quotations" },
      { title: "Manage Daily Expanse", url: "/Sale/branchexpense", permission: "view_dailyexpanse" },
      { title: "Daily Sale Report", url: "/Sale/branchexpense", permission: "view_dailysalereports" },
    ],
  },

  // --- Inventory Department ---
  {
    title: "Inventory",
    url: "/Inventory",
    icon: Truck,
    departments: ['Inventory', 'Administrator'],
    items: [
      { title: "Inventory Dashboard", url: "/Inventory/dashboard", permission: "view_saledashboard" },
      { title: "Manage PO", url: "/Inventory/invoice", permission: "view_saleorder" },
      { title: "Manage PO-Challan", url: "/Inventory/purchasechallan", permission: "view_po_challan" },
      { title: "Brand Lookup", url: "/Inventory/brand", permission: "view_brands" },
      { title: "Category Lookup", url: "/Inventory/category", permission: "view_category" },
      { title: "Stock Lookup", url: "/Inventory/stock", permission: "view_stock" },
      { title: "Manage PO-Returns", url: "/Inventory/returnorexchange", permission: "view_returnorexchange" },
      { title: "Stock Trabsfer", url: "/Inventory/StockTransfer", permission: "view_StockTransfer" },
      { title: "Manage Damage Products", url: "/Inventory/damageProducts", permission: "view_damageProducts" },
      { title: "Inventory Adjustment", url: "/Inventory/Inventory-Adjustment", permission: "view_Inventory-Adjustment" },
      { title: "Inventory Audit", url: "/Inventory/Inventory-Audit", permission: "view_Inventory-Audit" },
    ],
  },
  
  // --- HR Department ---
  {
    title: "Human Resources",
    url: "/HR",
    icon: Users,
    departments: ['HR', 'Administrator'],
    items: [
      { title: "HR Dashboard", url: "/HR/dashboard", permission: "view_hrdashboard" },
      { title: "Attendance Records", url: "/HR/AttendanceRecords", permission: "view_AttendanceRecords" },
      { title: "Employee Attendance", url: "/HR/EmployeeAttendance", permission: "view_attendance" },
      { title: "Employee Schedule", url: "/HR/EmployeeSchedule", permission: "view_employeeschedule" },
      { title: "Attendance Summaray", url: "/HR/Attendance-Summary", permission: "view_attendance-summary" },
      { title: "Holidays", url: "/HR/EmployeeSchedule", permission: "view_employeeschedule" },
      { title: "Attendance Device", url: "/HR/AttendanceDevice", permission: "view_attendancedevice" },
    ],
  },
  
  // --- Accounts Department ---
  {
    title: "Accounts",
    url: "/Accounts",
    icon: PiggyBank,
    departments: ['Accountant', 'Administrator'],
    items: [
      { title: "Accounts Dashboard", url: "/Accounts/dashboard", permission: "view_accountdashboard" },
      { title: "Invoicing", url: "/Accounts/invoicing", permission: "view_invoice" },
      { title: "Reports", url: "/Accounts/reports", permission: "view_accountreport" },
    ],
  },
    {
    title: "Reports",
    url: "/Accounts/reports",
    icon: PiggyBank,
    departments: ['Accountant', 'Administrator'],
    items: [
      { title: "Report Dashboard", url: "/Accounts/reports/dashboard", permission: "view_reportsdashboard" },

    ],
  },
  
  // --- Administration (High Privilege) ---
  {
    title: "System Admin",
    url: "/admin/settings",
    icon: Settings,
    departments: ['Administrator'], 
    items: [
      { title: "Manage Users", url: "/Settings?page=users", permission: "view_user" },
      { title: "Audit Log", url: "/admin/audit", permission: "view_auditlog" },
    ]
  },
];
// lib/nav-config.tsx

import { LucideIcon, LayoutDashboard, ShoppingBag, Truck, Users, PiggyBank, Settings, FolderTree } from "lucide-react";

export type DepartmentName = 'Administrator' | 'Sale' | 'Inventory' | 'HR' | 'Accountant';
export type DepartmentAccess = '*' | DepartmentName;

export interface NavItem {
  title: string;
  url: string;
  icon: LucideIcon;
  departments: DepartmentAccess[];
  permission?: string; // Django codename: e.g., 'view_customuser'
  isActive?: boolean;
  items?: Omit<NavItem, 'icon' | 'departments'>[]; 
}

export const FULL_NAV_ITEMS: NavItem[] = [
  // --- Common ---
  {
    title: "Home",
    url: "/",
    icon: LayoutDashboard,
    departments: ['*'],
  },
  {
    title: "User Profile",
    url: "/user-profile",
    icon: Users,
    departments: ['*'],
    permission: "view_profile", // Matches Django Profile model
    items: [
      { title: "My Profile", url: "/user-profile", permission: "view_profile" },
    ],
  },

  // --- Sale Department ---
  {
    title: "Sales Management",
    url: "/Sale", 
    icon: ShoppingBag,
    departments: ['Sale', 'Administrator'],
    permission: "view_sale_module", // A custom perm or model perm
    items: [
      { title: "Sales Dashboard", url: "/Sale/dashboard", permission: "view_saledashboard" },
      { title: "Manage Invoice", url: "/Sale/invoice", permission: "view_saleorder" },
      { title: "Manage Challan", url: "/Sale/challan", permission: "view_challan" },
      { title: "Client Lookup", url: "/Sale/customers", permission: "view_customer" },
      { title: "Stock Lookup", url: "/Sale/stock", permission: "view_stock" },
      { title: "Manage Exchange", url: "/Sale/Exchange", permission: "view_exchange" },
      { title: "Manage Returns", url: "/Sale/returns", permission: "view_return" },
      { title: "Manage Quotation", url: "/Sale/quotations", permission: "view_quotation" },
      { title: "Branch Expense", url: "/Sale/branchexpense", permission: "view_branchexpense" },
      { title: "Daily Sale Report", url: "/Sale/reports", permission: "view_salereport" },
    ],
  },

  // --- Inventory Department ---
  {
    title: "Inventory",
    url: "/Inventory",
    icon: Truck,
    departments: ['Inventory', 'Administrator'],
    permission: "view_inventory_module",
    items: [
      { title: "Inventory Dashboard", url: "/Inventory/dashboard", permission: "view_inventorydashboard" },
      { title: "Purchase Orders", url: "/Inventory/invoice", permission: "view_purchaseorder" },
      { title: "PO-Challan", url: "/Inventory/purchasechallan", permission: "view_purchasechallan" },
      { title: "Brand Lookup", url: "/Inventory/brand", permission: "view_brand" },
      { title: "Category Lookup", url: "/Inventory/category", permission: "view_category" },
      { title: "Stock Lookup", url: "/Inventory/stock", permission: "view_stock" },
      { title: "PO-Returns", url: "/Inventory/returnorexchange", permission: "view_purchasereturn" },
      { title: "Stock Transfer", url: "/Inventory/StockTransfer", permission: "view_stocktransfer" },
      { title: "Damage Products", url: "/Inventory/damageProducts", permission: "view_damagedproduct" },
      { title: "Inventory Adjustment", url: "/Inventory/Inventory-Adjustment", permission: "view_inventoryadjustment" },
      { title: "Inventory Audit", url: "/Inventory/Inventory-Audit", permission: "view_inventoryaudit" },
    ],
  },
  
  // --- HR Department ---
  {
    title: "Human Resources",
    url: "/HR",
    icon: Users,
    departments: ['HR', 'Administrator'],
    permission: "view_hr_module",
    items: [
      { title: "HR Dashboard", url: "/HR/dashboard", permission: "view_hrdashboard" },
      { title: "Attendance Records", url: "/HR/AttendanceRecords", permission: "view_useractivity" },
      { title: "Employee Attendance", url: "/HR/EmployeeAttendance", permission: "view_attendance" },
      { title: "Employee Schedule", url: "/HR/EmployeeSchedule", permission: "view_employeeschedule" },
      { title: "Attendance Summary", url: "/HR/Attendance-Summary", permission: "view_attendancesummary" },
      { title: "Holidays", url: "/HR/Holidays", permission: "view_holiday" },
      { title: "Attendance Device", url: "/HR/AttendanceDevice", permission: "view_attendancedevice" },
    ],
  },
  
  // --- Accounts Department ---
  {
    title: "Accounts",
    url: "/Accounts",
    icon: PiggyBank,
    departments: ['Accountant', 'Administrator'],
    permission: "view_accounts_module",
    items: [
      { title: "Accounts Dashboard", url: "/Accounts", permission: "view_accountdashboard" },
      { title: "Fund Transfers", url: "/Accounts/account-transfers", permission: "view_fundtransfer" },
      { title: "Bank Accounts", url: "/Accounts/bank", permission: "view_bankaccount" },
      { title: "Central Cash", url: "/Accounts/central-cash", permission: "view_cashaccount" },
      { title: "Daily Reports", url: "/Accounts/daily-reports", permission: "view_dailyaccountreport" },
      { title: "Payment Transaction", url: "/Accounts/payment-transaction", permission: "view_transaction" },
      { title: "All Reports", url: "/Accounts/reports", permission: "view_financialreport" },
    ],
  },
  
  // --- Projects (Shared) ---
  {
    title: "Projects",
    url: "/Projects",
    icon: FolderTree,
    departments: ['Sale', 'Inventory', 'Administrator'],
    permission: "view_project",
    items: [
      { title: "Projects Dashboard", url: "/Projects/dashboard", permission: "view_projectdashboard" },
    ],
  },

  // --- Administration ---
  {
    title: "System Admin",
    url: "/Settings", // Changed from /admin/settings to match the sub-item pattern
    icon: Settings,
    departments: ['Administrator'], 
    permission: "view_customuser", // Only users with view_customuser (Admins) see this
    items: [
      { title: "All Settings", url: "/Settings", permission: "view_settings" },
      { title: "Manage Branch", url: "/Settings?page=branch", permission: "view_branch" },
      { title: "Manage Department", url: "/Settings?page=department", permission: "view_department" },
      { title: "Manage Organizations", url: "/Settings?page=organization", permission: "view_organization" },
      { title: "Role & Permission", url: "/Settings?page=RolePermissions", permission: "view_group" },
      { title: "Manage UI Access", url: "/Settings?page=access_control", permission: "view_access_control" },
      { title: "Manage Users", url: "/Settings?page=users", permission: "view_customuser" },
      { title: "Activity Log", url: "/Settings/userActivities", permission: "view_useractivity" },
    ]
  },
];
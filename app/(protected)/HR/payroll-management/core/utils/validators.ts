// payroll-management/core/utils/validators.ts

export const isPositiveNumber = (value: number | string): boolean => {
  const num = typeof value === "string" ? parseFloat(value) : value;
  return !isNaN(num) && num > 0;
};

export const isNonNegativeNumber = (value: number | string): boolean => {
  const num = typeof value === "string" ? parseFloat(value) : value;
  return !isNaN(num) && num >= 0;
};

export const isValidYear = (year: number | string): boolean => {
  const y = typeof year === "string" ? parseInt(year) : year;
  return !isNaN(y) && y >= 2000 && y <= 2100;
};

export const isValidMonth = (month: number | string): boolean => {
  const m = typeof month === "string" ? parseInt(month) : month;
  return !isNaN(m) && m >= 1 && m <= 12;
};

export const validateEmail = (email: string): boolean => {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
};

export const validatePhoneNumber = (phone: string): boolean => {
  const phoneRegex = /^(\+?88)?01[3-9]\d{8}$/;
  return phoneRegex.test(phone);
};

export const truncateText = (text: string, maxLength: number): string => {
  if (text.length <= maxLength) return text;
  return text.slice(0, maxLength) + "...";
};

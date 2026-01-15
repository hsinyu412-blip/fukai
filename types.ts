
export type LeaveStatus = '待督導簽核' | '請假成功';
export type LeaveType = '事假' | '病假' | '特休';

export interface User {
  id: string;
  name: string;
  startDate: string;
  annualHours: number;
}

export interface LeaveRequest {
  id: string;
  userName: string;
  date: string;
  type: LeaveType;
  startTime: string;
  endTime: string;
  hours: number;
  status: LeaveStatus;
  signature?: string; // Base64 image
}

export enum AppView {
  LOGIN = 'LOGIN',
  EMPLOYEE = 'EMPLOYEE',
  ADMIN = 'ADMIN'
}

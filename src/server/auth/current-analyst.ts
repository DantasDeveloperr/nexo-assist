import { getAuthenticatedEmployee } from "./current-employee";

export async function getAuthenticatedAnalyst() {
  const employee = await getAuthenticatedEmployee();
  if (!employee) return null;
  if (employee.role !== "ANALYST") return null;
  return employee;
}
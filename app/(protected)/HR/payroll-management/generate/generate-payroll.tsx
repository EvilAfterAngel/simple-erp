"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { useAuth } from "@/context/AuthContext";

// UI Components
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";

// Icons
import { Loader2, Calendar, Users, CheckCircle, AlertCircle } from "lucide-react";

// Server Actions
import { generatePayroll, getActiveEmployees, getPayrollPeriods } from "../actions/payroll-actions";
import { MONTH_NAMES } from "../types/payroll-types";


export default function GeneratePayrollPage() {
  const router = useRouter();
  const { can } = useAuth();
  const [periods, setPeriods] = useState<any[]>([]);
  const [employees, setEmployees] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  
  const [selectedPeriod, setSelectedPeriod] = useState<string>("");
  const [selectedEmployees, setSelectedEmployees] = useState<number[]>([]);
  const [selectAll, setSelectAll] = useState(false);

  useEffect(() => {
    if (!can("add")) {
      toast.error("You don't have permission to generate payroll");
      router.push("/HR/payroll-management");
      return;
    }
    
    fetchData();
  }, [can, router]);

  const fetchData = async () => {
    try {
      const [periodsData, employeesData] = await Promise.all([
        getPayrollPeriods(),
        getActiveEmployees(),
      ]);
      
      setPeriods(periodsData.results.filter((p: any) => !p.is_locked));
      setEmployees(employeesData);
    } catch (error) {
      toast.error("Failed to load data");
    } finally {
      setLoading(false);
    }
  };

  const handleSelectAll = (checked: boolean) => {
    setSelectAll(checked);
    if (checked) {
      setSelectedEmployees(employees.map(emp => emp.id));
    } else {
      setSelectedEmployees([]);
    }
  };

  const handleGenerate = async () => {
    if (!selectedPeriod || selectedEmployees.length === 0) {
      toast.error("Please select a period and at least one employee");
      return;
    }

    setGenerating(true);
    try {
      const [month, year] = selectedPeriod.split("-").map(Number);
      const result = await generatePayroll({
        year,
        month,
        employee_ids: selectedEmployees,
      });

      toast.success(`Generated ${result.success.length} payslips successfully`);
      
      if (result.failed.length > 0) {
        toast.warning(`${result.failed.length} payslips failed to generate`);
      }

      // Navigate to payslips page
      router.push("/HR/payroll-management/payslips");
    } catch (error) {
      toast.error("Failed to generate payroll");
    } finally {
      setGenerating(false);
    }
  };

  const selectedPeriodData = periods.find(p => 
    `${p.month}-${p.year}` === selectedPeriod
  );

  if (loading) {
    return (
      <div className="container mx-auto p-6 flex items-center justify-center min-h-[400px]">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    );
  }

  return (
    <div className="container mx-auto p-6">
      <div className="max-w-4xl mx-auto">
        <div className="mb-8">
          <h1 className="text-3xl font-bold tracking-tight mb-2">Generate Payroll</h1>
          <p className="text-muted-foreground">
            Select a payroll period and employees to generate payslips
          </p>
        </div>

        <div className="space-y-6">
          {/* Period Selection */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Calendar className="h-5 w-5" />
                Select Payroll Period
              </CardTitle>
              <CardDescription>
                Choose the month and year for payroll generation
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label>Payroll Period</Label>
                  <Select 
                    value={selectedPeriod} 
                    onValueChange={setSelectedPeriod}
                    disabled={generating}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select period" />
                    </SelectTrigger>
                    <SelectContent>
                      {periods.map((period) => (
                        <SelectItem 
                          key={period.id} 
                          value={`${period.month}-${period.year}`}
                        >
                          {MONTH_NAMES[period.month - 1]} {period.year}
                          {period.is_locked && (
                            <Badge variant="outline" className="ml-2">
                              Locked
                            </Badge>
                          )}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                {selectedPeriodData && (
                  <div className="p-4 bg-muted rounded-lg">
                    <div className="flex items-center justify-between">
                      <div>
                        <h4 className="font-semibold">
                          {MONTH_NAMES[selectedPeriodData.month - 1]} {selectedPeriodData.year}
                        </h4>
                        <p className="text-sm text-muted-foreground">
                          {selectedPeriodData.is_locked 
                            ? "This period is locked and cannot be modified"
                            : "This period is open for payroll generation"}
                        </p>
                      </div>
                      <Badge variant={selectedPeriodData.is_locked ? "destructive" : "default"}>
                        {selectedPeriodData.is_locked ? "Locked" : "Open"}
                      </Badge>
                    </div>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Employee Selection */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Users className="h-5 w-5" />
                Select Employees
              </CardTitle>
              <CardDescription>
                Choose employees to include in this payroll run
              </CardDescription>
            </CardHeader>
            <CardContent>
              {loading ? (
                <div className="flex items-center justify-center py-8">
                  <Loader2 className="h-8 w-8 animate-spin" />
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="flex items-center space-x-2 p-4 border rounded-lg">
                    <Checkbox
                      id="select-all"
                      checked={selectAll}
                      onCheckedChange={handleSelectAll}
                      disabled={generating}
                    />
                    <Label htmlFor="select-all" className="text-sm font-medium">
                      Select All Employees ({employees.length})
                    </Label>
                  </div>

                  <div className="max-h-[400px] overflow-y-auto border rounded-lg">
                    {employees.map((employee) => (
                      <div
                        key={employee.id}
                        className="flex items-center space-x-2 p-4 border-b last:border-b-0 hover:bg-muted/50"
                      >
                        <Checkbox
                          id={`employee-${employee.id}`}
                          checked={selectedEmployees.includes(employee.id)}
                          onCheckedChange={(checked) => {
                            if (checked) {
                              setSelectedEmployees([...selectedEmployees, employee.id]);
                            } else {
                              setSelectedEmployees(
                                selectedEmployees.filter(id => id !== employee.id)
                              );
                            }
                          }}
                          disabled={generating}
                        />
                        <div className="flex-1">
                          <Label 
                            htmlFor={`employee-${employee.id}`}
                            className="font-medium cursor-pointer"
                          >
                            {employee.full_name}
                          </Label>
                          <div className="text-sm text-muted-foreground">
                            {employee.emp_id}
                          </div>
                        </div>
                        <Badge variant="outline">
                          {employee.branch?.name}
                        </Badge>
                      </div>
                    ))}
                  </div>

                  <div className="text-sm text-muted-foreground">
                    {selectedEmployees.length} employee(s) selected
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Action Buttons */}
          <div className="flex justify-end gap-4">
            <Button
              variant="outline"
              onClick={() => router.push("/HR/payroll-management")}
              disabled={generating}
            >
              Cancel
            </Button>
            <Button
              onClick={handleGenerate}
              disabled={!selectedPeriod || selectedEmployees.length === 0 || generating}
              className="min-w-[150px]"
            >
              {generating ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Generating...
                </>
              ) : (
                <>
                  <CheckCircle className="mr-2 h-4 w-4" />
                  Generate Payroll
                </>
              )}
            </Button>
          </div>

          {/* Important Notes */}
          <Card className="bg-amber-50 border-amber-200">
            <CardContent className="pt-6">
              <div className="flex items-start gap-3">
                <AlertCircle className="h-5 w-5 text-amber-600 mt-0.5" />
                <div>
                  <h4 className="font-semibold text-amber-800">Important Notes</h4>
                  <ul className="mt-2 text-sm text-amber-700 space-y-1">
                    <li>• Make sure attendance data is complete for the selected period</li>
                    <li>• Verify employee salary structures are up to date</li>
                    <li>• Once generated, payslips will be in "GENERATED" status</li>
                    <li>• Review payslips before marking them as paid</li>
                    <li>• Lock the period after payment to prevent changes</li>
                  </ul>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
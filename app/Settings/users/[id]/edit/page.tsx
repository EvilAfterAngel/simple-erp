"use client";

import { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ArrowLeft, Loader2 } from "lucide-react";
import { User, UserUpdatePayload, userUpdatePayloadSchema } from "../../types/UserTypes";
import { getUserById, updateUser } from "../../actions/userActions";
import { getAllBranches } from "@/app/pos/branch/actions/Branchactions";
import { getDepartments } from "@/app/Settings/department/actions/DepartmentActions";
import { getRoles } from "@/app/Settings/RolePermissions/actions/RolePermissionsActions";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import Link from "next/link";

export default function EditUserPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const userId = params.id ? parseInt(params.id, 10) : null;

  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // State for dropdown options
  const [branchOptions, setBranchOptions] = useState<{ value: number; label: string }[]>([]);
  const [departmentOptions, setDepartmentOptions] = useState<{ value: number; label: string }[]>([]);
  const [groupOptions, setGroupOptions] = useState<{ value: number; label: string }[]>([]);

  // React Hook Form setup
  const form = useForm<UserUpdatePayload>({
    resolver: zodResolver(userUpdatePayloadSchema),
    defaultValues: {
      first_name: "", last_name: "", branch: undefined, department: undefined,
      is_active: true, is_staff: false, is_superuser: false, groups: [],
      date_of_birth: "", gender: "", phone_number: "", address: "",
      nationality: "", national_id_number: "", hire_date: "", employment_type: "",
      basic_salary: 0, emergency_contact_name: "", emergency_contact_relation: "",
      emergency_contact_phone: "", education: "", work_experience: "", skills: "",
      father_name: "", mother_name: "",
    },
  });

  // Effect to fetch user data and populate form
  useEffect(() => {
    const fetchInitialData = async () => {
      if (!userId) {
        setError("Invalid user ID");
        setIsLoading(false);
        return;
      }
      setIsLoading(true);
      setError(null);
      try {
        // Fetch user data and all necessary dropdown options concurrently
        const [userData, branchesData, departmentsResponse, rolesResponse] = await Promise.all([
          getUserById(userId),
          getAllBranches(),
          getDepartments(),
          getRoles()
        ]);

        // Map fetched data to options format for Select components
        setBranchOptions(branchesData.map(b => ({ value: b.id, label: b.name })));
        setDepartmentOptions(departmentsResponse.results.map(d => ({ value: d.id, label: d.department_name })));
        setGroupOptions(rolesResponse.results.map(r => ({ value: r.id, label: r.name })));

        // Reset the form with the fetched user data
        form.reset({
          first_name: userData.first_name,
          last_name: userData.last_name,
          branch: userData.branch?.id ?? undefined,
          department: userData.department?.id ?? undefined,
          is_active: userData.is_active,
          is_staff: userData.is_staff,
          is_superuser: userData.is_superuser,
          groups: userData.groups.map(g => g.id),
          date_of_birth: userData.date_of_birth,
          gender: userData.gender,
          phone_number: userData.phone_number,
          address: userData.address,
          nationality: userData.nationality,
          national_id_number: userData.national_id_number,
          hire_date: userData.hire_date,
          employment_type: userData.employment_type,
          basic_salary: userData.basic_salary,
          emergency_contact_name: userData.emergency_contact_name,
          emergency_contact_relation: userData.emergency_contact_relation,
          emergency_contact_phone: userData.emergency_contact_phone,
          education: userData.education,
          work_experience: userData.work_experience,
          skills: userData.skills,
          father_name: userData.father_name,
          mother_name: userData.mother_name,
        });
        setUser(userData);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to load initial data");
        console.error("Error in fetchInitialData:", err);
      } finally {
        setIsLoading(false);
      }
    };
    fetchInitialData();
  }, [userId, form]);

  // Handler for form submission
  const onSubmit = async (values: UserUpdatePayload) => {
    if (!userId) return;
    const payload: UserUpdatePayload = {
        ...values,
        gender: values.gender === "none" ? undefined : values.gender,
        branch: values.branch === undefined ? undefined : values.branch,
        department: values.department === undefined ? undefined : values.department,

        groups: values.groups || [],
        first_name: values.first_name || '',
        last_name: values.last_name || '',
        phone_number: values.phone_number === "" ? null : values.phone_number,
        address: values.address === "" ? null : values.address,
        nationality: values.nationality === "" ? null : values.nationality,
        national_id_number: values.national_id_number === "" ? null : values.national_id_number,
        employment_type: values.employment_type === "" ? null : values.employment_type,
        emergency_contact_name: values.emergency_contact_name === "" ? null : values.emergency_contact_name,
        emergency_contact_relation: values.emergency_contact_relation === "" ? null : values.emergency_contact_relation,
        emergency_contact_phone: values.emergency_contact_phone === "" ? null : values.emergency_contact_phone,
        education: values.education === "" ? null : values.education,
        work_experience: values.work_experience === "" ? null : values.work_experience,
        skills: values.skills === "" ? null : values.skills,
        father_name: values.father_name === "" ? null : values.father_name,
        mother_name: values.mother_name === "" ? null : values.mother_name,
    };

    try {
      const updatedUser = await updateUser(userId, payload);
      toast.success("User updated successfully", { description: `${updatedUser.full_name} has been updated.`});
      router.push(`/Settings/users/${userId}`);
    } catch (err) {
      console.error("Error updating user:", err);
      toast.error("Failed to update user", { description: err instanceof Error ? err.message : 'Please try again.' });
    }
  };

  // Show loading state while fetching data
if (isLoading) {
  // Use Loader2 for a more visual loading indicator
  return (
    <div className="container mx-auto px-4 py-8 text-center flex justify-center items-center">
      <Loader2 className="mr-2 h-8 w-8 animate-spin" />
      Loading user details...
    </div>
  );
}

  // Show error message if fetching failed
  if (error) {
    return (
      // This is also good, uses container for centering and padding
      <div className="container mx-auto px-4 py-8 text-center text-destructive">
        Error: {error}
        <div className="mt-4">
          <Button onClick={() => router.back()}>Go Back</Button>
        </div>
      </div>
    );
  }

  // Show user not found if fetch was successful but no user data was returned
  if (!user) {
    return <div className="container mx-auto px-4 py-8 text-center">User not found.</div>;
  }

  // Render the form and user details if everything is loaded and valid
  return (
    // This main container is essential for responsiveness.
    // 'container' centers content and applies max-width.
    // 'mx-auto' horizontally centers the container.
    // 'px-4' provides horizontal padding on all screen sizes.
    // 'py-8' provides vertical padding.
    <div className="container mx-auto px-4 py-8">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between mb-6 gap-4 sm:gap-0">
        <div className="flex items-center">
          <Button variant="outline" size="icon" onClick={() => router.back()} className="mr-4">
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <h1 className="text-2xl font-bold">Edit User</h1>
        </div>
        <Link href={`/Settings/users/${userId}`}>
          <Button variant="outline">Cancel</Button>
        </Link>
      </div>

      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
          
          {/* --- SECTION 1: Personal & Employment --- */}
          <Card>
            <CardHeader><CardTitle>User Informations</CardTitle></CardHeader>
            <CardContent className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
              <FormField name="first_name" control={form.control} render={({ field }) => ( <FormItem><FormLabel>First Name</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem> )} />
              <FormField name="last_name" control={form.control} render={({ field }) => ( <FormItem><FormLabel>Last Name</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem> )} />
              <FormField name="phone_number" control={form.control} render={({ field }) => ( <FormItem><FormLabel>Phone Number</FormLabel><FormControl><Input {...field} value={field.value ?? ""} /></FormControl><FormMessage /></FormItem> )} />
              <FormField name="address" control={form.control} render={({ field }) => ( <FormItem><FormLabel>Address</FormLabel><FormControl><Input {...field} value={field.value ?? ""} /></FormControl><FormMessage /></FormItem> )} />
              <FormField name="date_of_birth" control={form.control} render={({ field }) => ( <FormItem><FormLabel>Date of Birth</FormLabel><FormControl><Input type="date" {...field} value={field.value ?? ""} /></FormControl><FormMessage /></FormItem> )} />
              <FormField name="gender" control={form.control} render={({ field }) => (
                <FormItem>
                  <FormLabel>Gender</FormLabel>
                  <Select onValueChange={field.onChange} value={field.value ?? ""}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Select gender" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value="none">None</SelectItem>
                      <SelectItem value="M">Male</SelectItem>
                      <SelectItem value="F">Female</SelectItem>
                      <SelectItem value="O">Other</SelectItem>
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )} />
              <FormField name="branch" control={form.control} render={({ field }) => (
                <FormItem>
                  <FormLabel>Branch</FormLabel>
                  <Select onValueChange={v => field.onChange(v === "_clear_" ? undefined : parseInt(v, 10))} value={field.value?.toString() ?? ""}>
                    <FormControl><SelectTrigger><SelectValue placeholder="Select a branch" /></SelectTrigger></FormControl>
                    <SelectContent>
                      <SelectItem value="_clear_">None</SelectItem>
                      {branchOptions.map(o => (<SelectItem key={o.value} value={o.value.toString()}>{o.label}</SelectItem>))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )} />
              <FormField name="department" control={form.control} render={({ field }) => (
                <FormItem>
                  <FormLabel>Department</FormLabel>
                  <Select onValueChange={v => field.onChange(v === "_clear_" ? undefined : parseInt(v, 10))} value={field.value?.toString() ?? ""}>
                    <FormControl><SelectTrigger><SelectValue placeholder="Select a department" /></SelectTrigger></FormControl>
                    <SelectContent>
                      <SelectItem value="_clear_">None</SelectItem>
                      {departmentOptions.map(o => (<SelectItem key={o.value} value={o.value.toString()}>{o.label}</SelectItem>))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )} />
              <FormField name="hire_date" control={form.control} render={({ field }) => ( <FormItem><FormLabel>Hire Date</FormLabel><FormControl><Input type="date" {...field} value={field.value ?? ""} /></FormControl><FormMessage /></FormItem> )} />
              <FormField name="basic_salary" control={form.control} render={({ field }) => ( <FormItem><FormLabel>Basic Salary</FormLabel><FormControl><Input type="number" step="0.01" {...field} /></FormControl><FormMessage /></FormItem> )} />
              <FormField name="employment_type" control={form.control} render={({ field }) => ( <FormItem><FormLabel>Employment Type</FormLabel><FormControl><Input {...field} value={field.value ?? ""} /></FormControl><FormMessage /></FormItem> )} />
              <FormField name="nationality" control={form.control} render={({ field }) => ( <FormItem><FormLabel>Nationality</FormLabel><FormControl><Input {...field} value={field.value ?? ""} /></FormControl><FormMessage /></FormItem> )} />
            </CardContent>
          </Card>

          {/* --- SECTION 2: Emergency Contact & Background --- */}
          <Card>
            <CardHeader><CardTitle>Emergency Contact & Background</CardTitle></CardHeader>
            <CardContent className="space-y-6">
                <div className="grid grid-cols-1 gap-6 sm:grid-cols-3">
                    {/* This grid is also responsive */}
                    <FormField name="emergency_contact_name" control={form.control} render={({ field }) => ( <FormItem><FormLabel>Emergency Contact Name</FormLabel><FormControl><Input {...field} value={field.value ?? ""} /></FormControl><FormMessage /></FormItem> )} />
                    <FormField name="emergency_contact_relation" control={form.control} render={({ field }) => ( <FormItem><FormLabel>Relation</FormLabel><FormControl><Input {...field} value={field.value ?? ""} /></FormControl><FormMessage /></FormItem> )} />
                    <FormField name="emergency_contact_phone" control={form.control} render={({ field }) => ( <FormItem><FormLabel>Phone</FormLabel><FormControl><Input {...field} value={field.value ?? ""} /></FormControl><FormMessage /></FormItem> )} />
                </div>
                </CardContent>
          </Card>
          <Card>
            <CardHeader><CardTitle>Work Experience</CardTitle></CardHeader>
            <CardContent className="space-y-6">
                {/* Textarea elements naturally take full width of their container */}
                <FormField name="education" control={form.control} render={({ field }) => ( <FormItem><FormLabel>Education</FormLabel><FormControl><Textarea placeholder="Education history..." {...field} value={field.value ?? ""} /></FormControl><FormMessage /></FormItem> )} />
                <FormField name="work_experience" control={form.control} render={({ field }) => ( <FormItem><FormLabel>Work Experience</FormLabel><FormControl><Textarea placeholder="Previous jobs..." {...field} value={field.value ?? ""} /></FormControl><FormMessage /></FormItem> )} />
                <FormField name="skills" control={form.control} render={({ field }) => ( <FormItem><FormLabel>Skills</FormLabel><FormControl><Textarea placeholder="Technical and soft skills..." {...field} value={field.value ?? ""} /></FormControl><FormMessage /></FormItem> )} />
            </CardContent>
          </Card>

          {/* --- SECTION 3: Roles & Permissions --- */}
          <Card>
            <CardHeader><CardTitle>Roles & Permissions</CardTitle></CardHeader>
            <CardContent className="grid grid-cols-1 gap-6 sm:grid-cols-2">
              {/* Responsive grid for checkboxes/roles */}
              <div className="space-y-4">
                <FormField name="is_active" control={form.control} render={({ field }) => ( <FormItem className="flex flex-row items-start space-x-3 space-y-0 rounded-md border p-4"><FormControl><Checkbox checked={field.value} onCheckedChange={field.onChange} /></FormControl><div className="space-y-1 leading-none"><FormLabel>Is Active</FormLabel><FormDescription>Uncheck this to deactivate the account.</FormDescription></div></FormItem> )} />
                <FormField name="is_staff" control={form.control} render={({ field }) => ( <FormItem className="flex flex-row items-start space-x-3 space-y-0 rounded-md border p-4"><FormControl><Checkbox checked={field.value} onCheckedChange={field.onChange} /></FormControl><div className="space-y-1 leading-none"><FormLabel>Is Staff</FormLabel><FormDescription>Can access the Django admin panel.</FormDescription></div></FormItem> )} />
                <FormField name="is_superuser" control={form.control} render={({ field }) => ( <FormItem className="flex flex-row items-start space-x-3 space-y-0 rounded-md border p-4"><FormControl><Checkbox checked={field.value} onCheckedChange={field.onChange} /></FormControl><div className="space-y-1 leading-none"><FormLabel>Is Superuser</FormLabel><FormDescription>Has all permissions without assignment.</FormDescription></div></FormItem> )} />
              </div>
              <FormField name="groups" control={form.control} render={() => ( <FormItem className="rounded-md border p-4">
                <div className="mb-4"><FormLabel className="text-base">Roles</FormLabel><FormDescription>Assign roles to this user.</FormDescription></div>
                <div className="space-y-2">
                  {groupOptions.map((option) => (
                    <FormField
                      key={option.value}
                      control={form.control}
                      name="groups"
                      render={({ field }) => (
                        <FormItem key={option.value} className="flex flex-row items-center space-x-3">
                          <FormControl>
                            <Checkbox
                              checked={field.value?.includes(option.value)}
                              onCheckedChange={(checked) => {
                                return checked
                                  ? field.onChange([...(field.value ?? []), option.value])
                                  : field.onChange(field.value?.filter((v) => v !== option.value));
                              }}
                            />
                          </FormControl>
                          <FormLabel className="font-normal">{option.label}</FormLabel>
                        </FormItem>
                      )}
                    />
                  ))}
                </div>
                <FormMessage />
              </FormItem>)} />
            </CardContent>
          </Card>

          {/* --- NEW SECTION FOR PASSWORD RESET (Admin only functionality) --- */}
          <Card>
            <CardHeader>
              <CardTitle>Password Reset</CardTitle>
              <CardDescription>
                {user.is_superuser ? "As superuser, you can reset any user's password." : "Only admins can reset passwords."}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <FormField
                name="password"
                control={form.control}
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>New Password</FormLabel>
                    <FormControl>
                      <Input type="password" placeholder="Enter new password (leave blank to not change)" {...field} value={field.value ?? ""} />
                    </FormControl>
                    <FormDescription>
                      Enter a new password for the user. Leave blank to keep the current password.
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </CardContent>
          </Card>

          {/* Submit and Cancel Buttons */}
          <div className="flex flex-col sm:flex-row sm:justify-end gap-4">
            {/* Added flex-col for mobile, so buttons stack */}
            <Button type="button" variant="outline" onClick={() => router.back()}>Cancel</Button>
            <Button type="submit" disabled={form.formState.isSubmitting}>
              {form.formState.isSubmitting ? "Saving..." : "Save Changes"}
            </Button>
          </div>
        </form>
      </Form>
    </div>
  );
}
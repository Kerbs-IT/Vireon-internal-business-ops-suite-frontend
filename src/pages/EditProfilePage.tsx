import { useEffect, useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { format } from "date-fns";
import { ChevronDownIcon, KeyRound } from "lucide-react";
import api from "@/lib/api";
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import { toast } from "@/components/ui/toast";
import ChangePasswordDialog from "@/components/DialogForm/ChangePasswordDialog";
import type { User } from "@/context/AuthContext";
import { useNavigate } from "react-router-dom";


const ADMIN_ROLE_ID = 1;



interface EditProfilePageProps {
  user: User;
  departmentItems?: { value: number; label: string }[]; // admin only
  onSuccess?: (user: User) => void;
}

const baseSchema = z.object({
  first_name: z.string().trim().min(1, "First name is required"),
  middle_name: z.string().trim(),
  last_name: z.string().trim().min(1, "Last name is required"),
  email: z.string().email("Enter a valid email"),
  department_id: z.number().nullable(),
  position: z.string(),
  date_hired: z.date().nullable(),
});

const adminSchema = baseSchema.superRefine((v, ctx) => {
  if (!v.position.trim()) {
    ctx.addIssue({
      code: "custom",
      path: ["position"],
      message: "Position is required",
    });
  }
  if (!v.date_hired) {
    ctx.addIssue({
      code: "custom",
      path: ["date_hired"],
      message: "Pick a date",
    });
  }
});

type ProfileValues = z.infer<typeof baseSchema>;

const toValues = (user: User): ProfileValues => ({
  first_name: user.first_name ?? "",
  middle_name: user.middle_name ?? "",
  last_name: user.last_name ?? "",
  email: user.email ?? "",
  department_id: user.department_id ?? null,
  position: user.position ?? "",
  // parse as local date to avoid timezone shifts
  date_hired: user.date_hired
    ? new Date(`${user.date_hired.slice(0, 10)}T00:00:00`)
    : null,
});

function FieldError({ message }: { message?: string }) {
  if (!message) return null;
  return <p className="text-sm font-medium text-destructive mt-1">{message}</p>;
}

function ReadOnly({ label, value }: { label: string; value?: string | null }) {
  return (
    <div>
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="text-sm font-medium capitalize">{value || "—"}</p>
    </div>
  );
}

const inputClass = "p-3 rounded border border-slate-300";

export default function EditProfilePage({
  user,
  departmentItems = [],
  onSuccess,
}: EditProfilePageProps) {
  const isAdmin = user.role_id === ADMIN_ROLE_ID;
  const [submitting, setSubmitting] = useState(false);
  const [passwordOpen, setPasswordOpen] = useState(false);

  const {
    control,
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors },
  } = useForm<ProfileValues>({
    resolver: zodResolver(isAdmin ? adminSchema : baseSchema),
    defaultValues: toValues(user),
  });
    
    const navigate = useNavigate();

  useEffect(() => {
    reset(toValues(user));
  }, [user, reset]);

  async function onSubmit(values: ProfileValues) {
    setSubmitting(true);
    try {
      const { department_id, position, date_hired, ...personal } = values;
      const payload = isAdmin
        ? {
            ...personal,
            department_id,
            position,
            date_hired: date_hired ? format(date_hired, "yyyy-MM-dd") : null,
          }
        : personal;

      const res = await api.put("/profile", payload);
      toast.add({ type: "success", description: res.data.message });
      onSuccess?.(res.data.data);
    } catch (error: any) {
      if (error.response?.status === 422) {
        Object.entries(error.response.data.errors).forEach(([field, msgs]) => {
          setError(field as keyof ProfileValues, {
            message: (msgs as string[])[0],
          });
        });
      }
      toast.add({
        type: "error",
        description:
          error.response?.data?.message ?? "Unable to update profile.",
      });
    } finally {
      setSubmitting(false);
    }
  }
    
   

  return (
    <>
          <div className="mx-auto w-full max-w-2xl p-6">
              <button className="bg-red-500 text-white py-1 text-md px-3 mb-1 rounded-md" onClick={ () => (navigate(-1))}>Back</button>
        <div className="rounded-lg bg-white p-6">
          <h1 className="text-xl font-semibold">Edit Profile</h1>
          <p className="mb-6 text-sm text-muted-foreground">
            Update your account information
          </p>

          <form onSubmit={handleSubmit(onSubmit)}>
            <FieldGroup>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <Field>
                  <FieldLabel htmlFor="profile-first-name">
                    First Name
                  </FieldLabel>
                  <input
                    id="profile-first-name"
                    className={inputClass}
                    {...register("first_name")}
                  />
                  <FieldError message={errors.first_name?.message} />
                </Field>
                <Field>
                  <FieldLabel htmlFor="profile-middle-name">
                    Middle Name (optional)
                  </FieldLabel>
                  <input
                    id="profile-middle-name"
                    className={inputClass}
                    {...register("middle_name")}
                  />
                  <FieldError message={errors.middle_name?.message} />
                </Field>
              </div>

              <Field>
                <FieldLabel htmlFor="profile-last-name">Last Name</FieldLabel>
                <input
                  id="profile-last-name"
                  className={inputClass}
                  {...register("last_name")}
                />
                <FieldError message={errors.last_name?.message} />
              </Field>

              <Field>
                <FieldLabel htmlFor="profile-email">Email</FieldLabel>
                <input
                  id="profile-email"
                  type="email"
                  className={inputClass}
                  {...register("email")}
                />
                <FieldError message={errors.email?.message} />
              </Field>

              {isAdmin && (
                <>
                  <Field>
                    <FieldLabel htmlFor="profile-department">
                      Department
                    </FieldLabel>
                    <Controller
                      name="department_id"
                      control={control}
                      render={({ field }) => (
                        <Select
                          value={field.value}
                          onValueChange={field.onChange}
                          items={departmentItems}
                        >
                          <SelectTrigger
                            id="profile-department"
                            className="p-5"
                          >
                            <SelectValue placeholder="No department" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectGroup>
                              {departmentItems.map((item) => (
                                <SelectItem key={item.value} value={item.value}>
                                  {item.label}
                                </SelectItem>
                              ))}
                            </SelectGroup>
                          </SelectContent>
                        </Select>
                      )}
                    />
                    <FieldError message={errors.department_id?.message} />
                  </Field>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <Field>
                      <FieldLabel htmlFor="profile-position">
                        Position
                      </FieldLabel>
                      <input
                        id="profile-position"
                        className={inputClass}
                        {...register("position")}
                      />
                      <FieldError message={errors.position?.message} />
                    </Field>
                    <Field>
                      <FieldLabel>Date Hired</FieldLabel>
                      <Controller
                        name="date_hired"
                        control={control}
                        render={({ field }) => (
                          <Popover>
                            <PopoverTrigger
                              render={
                                <Button
                                  type="button"
                                  variant="outline"
                                  className="p-5 justify-between font-normal"
                                >
                                  {field.value
                                    ? format(field.value, "PPP")
                                    : "Pick a date"}
                                  <ChevronDownIcon data-icon="inline-end" />
                                </Button>
                              }
                            />
                            <PopoverContent
                              className="w-auto p-0"
                              align="start"
                            >
                              <Calendar
                                mode="single"
                                selected={field.value ?? undefined}
                                onSelect={(d) => field.onChange(d ?? null)}
                                defaultMonth={field.value ?? undefined}
                                disabled={{ after: new Date() }}
                              />
                            </PopoverContent>
                          </Popover>
                        )}
                      />
                      <FieldError message={errors.date_hired?.message} />
                    </Field>
                  </div>
                </>
              )}

              <div className="grid grid-cols-2 gap-3 rounded-lg bg-slate-50 p-3">
                <ReadOnly label="Role" value={user.role?.name} />
                <ReadOnly label="Status" value={user.status} />
                {!isAdmin && (
                  <>
                    <ReadOnly
                      label="Department"
                      value={user.department?.name}
                    />
                    <ReadOnly label="Position" value={user.position} />
                    <ReadOnly
                      label="Date Hired"
                      value={user.date_hired?.slice(0, 10)}
                    />
                  </>
                )}
              </div>
            </FieldGroup>

            <div className="mt-6 flex items-center justify-between">
              <button
                type="button"
                onClick={() => setPasswordOpen(true)}
                className="flex items-center gap-1 text-xs p-1 text-red-500 rounded hover:bg-slate-100"
              >
                <KeyRound className="h-4 w-4" />
                Change password
              </button>
              <div className="flex gap-1">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => reset(toValues(user))}
                >
                  Reset
                </Button>
                <Button
                  type="submit"
                  disabled={submitting}
                  className="bg-linear-to-r from-orange-600 to-orange-400 border-0"
                >
                  {submitting ? "Saving..." : "Save Changes"}
                </Button>
              </div>
            </div>
          </form>
        </div>
      </div>

      <ChangePasswordDialog
        open={passwordOpen}
        onOpenChange={setPasswordOpen}
      />
    </>
  );
}

import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import api from "@/lib/api";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "../ui/dialog";
import { Field, FieldGroup, FieldLabel } from "../ui/field";
import { Button } from "../ui/button";
import { toast } from "../ui/toast";

const schema = z
  .object({
    current_password: z.string().min(1, "Enter your current password"),
    password: z.string().min(8, "At least 8 characters"),
    password_confirmation: z.string().min(1, "Confirm your new password"),
  })
  .refine((v) => v.password === v.password_confirmation, {
    path: ["password_confirmation"],
    message: "Passwords do not match",
  });

type Values = z.infer<typeof schema>;

const fields = [
  {
    name: "current_password",
    label: "Current Password",
    autoComplete: "current-password",
  },
  { name: "password", label: "New Password", autoComplete: "new-password" },
  {
    name: "password_confirmation",
    label: "Confirm New Password",
    autoComplete: "new-password",
  },
] as const;

const empty: Values = {
  current_password: "",
  password: "",
  password_confirmation: "",
};

export default function ChangePasswordDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const [submitting, setSubmitting] = useState(false);
  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors },
  } = useForm<Values>({ resolver: zodResolver(schema), defaultValues: empty });

  // never keep typed passwords after the dialog closes
  useEffect(() => {
    if (!open) reset(empty);
  }, [open, reset]);

  async function onSubmit(values: Values) {
    setSubmitting(true);
    try {
      const res = await api.put("/profile/password", values);
      toast.add({ type: "success", description: res.data.message });
      onOpenChange(false);
    } catch (error: any) {
      if (error.response?.status === 422) {
        Object.entries(error.response.data.errors).forEach(([field, msgs]) => {
          setError(field as keyof Values, { message: (msgs as string[])[0] });
        });
      }
      toast.add({
        type: "error",
        description:
          error.response?.data?.message ?? "Unable to change password.",
      });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Change Password</DialogTitle>
          <DialogDescription>
            Enter your current password, then a new one.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)}>
          <FieldGroup>
            {fields.map((f) => (
              <Field key={f.name}>
                <FieldLabel htmlFor={f.name}>{f.label}</FieldLabel>
                <input
                  id={f.name}
                  type="password"
                  autoComplete={f.autoComplete}
                  className="p-3 rounded border border-slate-300"
                  {...register(f.name)}
                />
                {errors[f.name] && (
                  <p className="text-sm font-medium text-destructive mt-1">
                    {errors[f.name]?.message}
                  </p>
                )}
              </Field>
            ))}
          </FieldGroup>
          <DialogFooter className="mt-4">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={submitting}
              className="bg-linear-to-r from-orange-600 to-orange-400 border-0"
            >
              {submitting ? "Updating..." : "Update Password"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

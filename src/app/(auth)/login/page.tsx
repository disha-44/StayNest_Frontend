"use client";

import * as React from "react";
import { Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { Controller, useForm, useWatch } from "react-hook-form";
import { ArrowRight, KeyRound, ShieldCheck } from "lucide-react";
import { CardSkeleton } from "@/components/feedback/skeleton";
import { useToast } from "@/components/feedback/toast";
import { FormField } from "@/components/forms/form-field";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { loginFormSchema, type LoginFormValues } from "@/lib/validations/common";
import { authService, type DemoSessionAccountDto } from "@/modules/auth";

const PORTAL_ROUTES: Record<LoginFormValues["portal"], string> = {
  owner: "/admin",
  resident: "/portal",
  staff: "/staff",
};

const PORTAL_OPTIONS: {
  value: LoginFormValues["portal"];
  title: string;
  subtitle: string;
}[] = [
  { value: "owner", title: "Owner / Admin ERP", subtitle: "/admin · Multi-property operations" },
  { value: "resident", title: "Resident Portal", subtitle: "/portal · Rent, menu & requests" },
  { value: "staff", title: "Staff Portal", subtitle: "/staff · Shift tasks & gate logs" },
];

const SAFE_DUMMY_ORIGIN = "https://staynest.local";

function resolveSafeInternalNextPath(rawNext: string | null): string | null {
  if (!rawNext) return null;
  const trimmed = rawNext.trim();
  if (!trimmed || !trimmed.startsWith("/") || trimmed.startsWith("//")) {
    return null;
  }
  if (/[\u0000-\u001F\u007F\\]/.test(trimmed)) {
    return null;
  }
  try {
    const parsed = new URL(trimmed, SAFE_DUMMY_ORIGIN);
    if (parsed.origin !== SAFE_DUMMY_ORIGIN) {
      return null;
    }
    if (!parsed.pathname.startsWith("/") || parsed.pathname.startsWith("//")) {
      return null;
    }
    return `${parsed.pathname}${parsed.search}${parsed.hash}`;
  } catch {
    return null;
  }
}

function LoginFormContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { notify } = useToast();
  const safeNext = React.useMemo(
    () => resolveSafeInternalNextPath(searchParams.get("next")),
    [searchParams],
  );

  const [demoAccounts, setDemoAccounts] = React.useState<DemoSessionAccountDto[]>([]);
  const [selectedOwnerAccountId, setSelectedOwnerAccountId] = React.useState<string>(
    "mem_sunrise_owner_01",
  );
  const [selectedResidentId, setSelectedResidentId] = React.useState<string>("res_1001");
  const [selectedStaffAccountId, setSelectedStaffAccountId] = React.useState<string>(
    "mem_sunrise_staff_01",
  );

  React.useEffect(() => {
    let active = true;
    void authService.listDemoAccounts().then((res) => {
      if (!active || !res.success) return;
      setDemoAccounts(res.data);
      const firstOwner = res.data.find((a) => a.portalTarget === "owner");
      const firstResident = res.data.find((a) => a.portalTarget === "resident");
      const firstStaff = res.data.find((a) => a.portalTarget === "staff");
      if (firstOwner) setSelectedOwnerAccountId(firstOwner.accountId);
      if (firstResident?.residentId) setSelectedResidentId(firstResident.residentId);
      if (firstStaff) setSelectedStaffAccountId(firstStaff.accountId);
    });
    return () => {
      active = false;
    };
  }, []);

  const ownerAccounts = React.useMemo(
    () => demoAccounts.filter((a) => a.portalTarget === "owner"),
    [demoAccounts],
  );
  const residentAccounts = React.useMemo(
    () => demoAccounts.filter((a) => a.portalTarget === "resident"),
    [demoAccounts],
  );
  const staffAccounts = React.useMemo(
    () => demoAccounts.filter((a) => a.portalTarget === "staff"),
    [demoAccounts],
  );

  const {
    register,
    control,
    setValue,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginFormSchema),
    defaultValues: {
      identifier: "vikram@sunriseliving.example",
      password: "demo-password",
      portal: "owner",
      rememberDevice: true,
    },
  });

  const watchedPortal = useWatch({ control, name: "portal" });

  React.useEffect(() => {
    if (watchedPortal === "owner") {
      const matched = ownerAccounts.find((a) => a.accountId === selectedOwnerAccountId);
      if (matched) setValue("identifier", matched.email, { shouldValidate: true });
    } else if (watchedPortal === "resident") {
      const matched = residentAccounts.find((a) => a.residentId === selectedResidentId);
      if (matched) setValue("identifier", matched.email, { shouldValidate: true });
    } else if (watchedPortal === "staff") {
      const matched = staffAccounts.find((a) => a.accountId === selectedStaffAccountId);
      if (matched) setValue("identifier", matched.email, { shouldValidate: true });
    }
  }, [
    watchedPortal,
    ownerAccounts,
    residentAccounts,
    staffAccounts,
    selectedOwnerAccountId,
    selectedResidentId,
    selectedStaffAccountId,
    setValue,
  ]);

  const handleOwnerSelect = (accountId: string) => {
    setSelectedOwnerAccountId(accountId);
    const matched = ownerAccounts.find((a) => a.accountId === accountId);
    if (matched) {
      setValue("identifier", matched.email, { shouldValidate: true });
    }
  };

  const handleResidentSelect = (resId: string) => {
    setSelectedResidentId(resId);
    const matched = residentAccounts.find((a) => a.residentId === resId);
    if (matched) {
      setValue("identifier", matched.email, { shouldValidate: true });
    }
  };

  const handleStaffSelect = (accountId: string) => {
    setSelectedStaffAccountId(accountId);
    const matched = staffAccounts.find((a) => a.accountId === accountId);
    if (matched) {
      setValue("identifier", matched.email, { shouldValidate: true });
    }
  };

  const onSubmit = async (values: LoginFormValues) => {
    await new Promise((resolve) => setTimeout(resolve, 250));
    const targetAccountId =
      values.portal === "owner"
        ? selectedOwnerAccountId
        : values.portal === "resident"
          ? selectedResidentId
          : selectedStaffAccountId;

    const switchRes = await authService.switchDemoAccount(targetAccountId);
    if (!switchRes.success) {
      notify({
        title: "Unable to sign in",
        description: switchRes.error.message,
        variant: "error",
      });
      return;
    }

    const destination = safeNext ?? PORTAL_ROUTES[values.portal];
    notify({
      title: safeNext
        ? "Demo session active"
        : `Entering ${values.portal} portal`,
      description: safeNext
        ? `Signed in as ${switchRes.data.displayName} · Returning to your requested page (Demo mode).`
        : `Signed in as ${switchRes.data.displayName}${switchRes.data.orgName ? ` (${switchRes.data.orgName})` : ""} · Demo mock session active.`,
      variant: "success",
    });
    router.push(destination);
  };

  return (
    <Card className="p-2 sm:p-3">
      <CardHeader>
        <div className="flex items-center justify-between gap-2">
          <Badge variant="lilac">
            <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
            Phase 01 Demo Entry
          </Badge>
          <KeyRound className="h-5 w-5 text-primary" aria-hidden="true" />
        </div>
        <CardTitle className="mt-2 text-2xl font-extrabold">
          Sign in to StayNest
        </CardTitle>
        <CardDescription>
          Choose a role workspace below to preview the dedicated portal layouts.
        </CardDescription>
      </CardHeader>

      <CardContent>
        <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-5">
          <FormField
            id="portal"
            label="Target portal"
            required
            error={errors.portal?.message}
          >
            <Controller
              control={control}
              name="portal"
              render={({ field }) => (
                <RadioGroup
                  value={field.value}
                  onValueChange={field.onChange}
                  className="grid gap-2"
                >
                  {PORTAL_OPTIONS.map((option) => (
                    <label
                      key={option.value}
                      className="flex min-h-[52px] cursor-pointer items-center gap-3 rounded-[12px] border border-border bg-card px-3.5 py-2.5 transition-colors hover:bg-muted/50 has-[button[data-state=checked]]:border-primary has-[button[data-state=checked]]:bg-secondary/50"
                    >
                      <RadioGroupItem value={option.value} id={`portal-${option.value}`} />
                      <span className="flex flex-col">
                        <span className="text-sm font-semibold text-foreground">
                          {option.title}
                        </span>
                        <span className="text-xs text-muted-foreground">
                          {option.subtitle}
                        </span>
                      </span>
                    </label>
                  ))}
                </RadioGroup>
              )}
            />
          </FormField>

          {watchedPortal === "owner" && ownerAccounts.length > 0 && (
            <FormField
              id="demo-owner-account"
              label="Demo organization account"
              hint="Switches active organization membership, role, and permitted property scope."
            >
              <Select value={selectedOwnerAccountId} onValueChange={handleOwnerSelect}>
                <SelectTrigger id="demo-owner-account">
                  <SelectValue placeholder="Choose demo organization account" />
                </SelectTrigger>
                <SelectContent>
                  {ownerAccounts.map((acc) => (
                    <SelectItem key={acc.accountId} value={acc.accountId}>
                      {acc.displayName} · {acc.orgName} ({acc.roleLabel} · {acc.propertySummary})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </FormField>
          )}

          {watchedPortal === "resident" && residentAccounts.length > 0 && (
            <FormField
              id="demo-resident-account"
              label="Demo resident account"
              hint="Explicitly selects one illustrative demo resident session."
            >
              <Select value={selectedResidentId} onValueChange={handleResidentSelect}>
                <SelectTrigger id="demo-resident-account">
                  <SelectValue placeholder="Choose demo resident" />
                </SelectTrigger>
                <SelectContent>
                  {residentAccounts.map((acc) => (
                    <SelectItem key={acc.accountId} value={acc.residentId ?? acc.accountId}>
                      {acc.displayName} · {acc.propertySummary}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </FormField>
          )}

          {watchedPortal === "staff" && staffAccounts.length > 0 && (
            <FormField
              id="demo-staff-account"
              label="Demo staff account"
              hint="Selects an operational staff membership bound to its assigned property."
            >
              <Select value={selectedStaffAccountId} onValueChange={handleStaffSelect}>
                <SelectTrigger id="demo-staff-account">
                  <SelectValue placeholder="Choose demo staff account" />
                </SelectTrigger>
                <SelectContent>
                  {staffAccounts.map((acc) => (
                    <SelectItem key={acc.accountId} value={acc.accountId}>
                      {acc.displayName} · {acc.orgName} ({acc.roleLabel})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </FormField>
          )}

          <FormField
            id="identifier"
            label="Email or mobile number"
            required
            error={errors.identifier?.message}
          >
            <Input
              id="identifier"
              type="text"
              autoComplete="username"
              hasError={Boolean(errors.identifier)}
              {...register("identifier")}
            />
          </FormField>

          <FormField
            id="password"
            label="Password"
            required
            hint="Mock validation only in Phase 01."
            error={errors.password?.message}
          >
            <Input
              id="password"
              type="password"
              autoComplete="current-password"
              hasError={Boolean(errors.password)}
              {...register("password")}
            />
          </FormField>

          <div className="flex items-center justify-between rounded-[12px] border border-border bg-muted/40 px-3.5 py-3">
            <label htmlFor="rememberDevice" className="text-sm font-medium text-foreground">
              Keep demo role selected
            </label>
            <Controller
              control={control}
              name="rememberDevice"
              render={({ field }) => (
                <Switch
                  id="rememberDevice"
                  checked={field.value}
                  onCheckedChange={field.onChange}
                />
              )}
            />
          </div>

          <Button type="submit" size="lg" className="w-full" isLoading={isSubmitting}>
            Continue to workspace
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<CardSkeleton />}>
      <LoginFormContent />
    </Suspense>
  );
}

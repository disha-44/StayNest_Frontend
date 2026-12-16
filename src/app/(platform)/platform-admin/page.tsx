import { ShieldCheck } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default function PlatformAdminPage() {
  return (
    <div className="space-y-6">
      <div className="space-y-1.5">
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="lilac">
            <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
            Platform Control Plane
          </Badge>
          <Badge variant="neutral">Access Policy Verified</Badge>
        </div>
        <h1 className="font-heading text-2xl font-bold tracking-tight text-[#191B32] sm:text-3xl">
          StayNest Platform Administration
        </h1>
        <p className="text-sm text-[#5B6074]">
          Access to this workspace is restricted strictly to verified{" "}
          <span className="font-semibold text-[#191B32]">PLATFORM_SUPER_ADMIN</span>{" "}
          accounts holding the{" "}
          <code className="rounded bg-[#EEECFF] px-1.5 py-0.5 text-xs text-[#4138C2]">
            platform.manage
          </code>{" "}
          permission.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Tenant Workspace Isolation Policy</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2 text-sm text-[#5B6074]">
          <p>
            Platform administrator accounts remain isolated from tenant operational
            portals (<span className="font-medium text-[#191B32]">/admin</span>,{" "}
            <span className="font-medium text-[#191B32]">/staff</span>, and{" "}
            <span className="font-medium text-[#191B32]">/portal</span>).
          </p>
          <p>
            Full multi-organization platform management workflows are deferred to a
            later SaaS milestone after Phase C repository tenant hardening.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}

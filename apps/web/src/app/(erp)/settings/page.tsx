"use client";

import { Settings, ShieldCheck, Database, Cpu } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ROLES, PERMISSIONS } from "@dairyflow/shared";

export default function SettingsPage() {
  const roleList = Object.values(ROLES);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="flex items-center gap-2 text-2xl font-semibold tracking-tight">
          <Settings className="h-5 w-5 text-primary" />
          Plant &amp; Security Settings
        </h1>
        <p className="text-xs text-muted-foreground">
          Central plant configuration, RBAC permission matrix, hardware simulator status, and backup policies
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-sm">
              <ShieldCheck className="h-4 w-4 text-primary" />
              RBAC Roles ({roleList.length})
            </CardTitle>
          </CardHeader>
          <CardContent className="flex flex-wrap gap-1.5">
            {roleList.map((r) => (
              <Badge key={r} variant="neutral">
                {r}
              </Badge>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-sm">
              <Database className="h-4 w-4 text-primary" />
              Permissions ({PERMISSIONS.length})
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-xs text-muted-foreground">
              Least-privilege module:action permissions enforced on every Next.js API route and AI assistant query.
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-sm">
              <Cpu className="h-4 w-4 text-primary" />
              Hardware &amp; Backup
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-1 text-xs text-muted-foreground">
            <p>Bluetooth Milk Analyzer: Modular Adapter + Simulator</p>
            <p>IoT Tank Temp: Threshold Alert &gt; 6.0°C</p>
            <p>PostgreSQL Backup: Daily `pg_dump` → S3</p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

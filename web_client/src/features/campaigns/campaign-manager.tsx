"use client";

import * as React from "react";
import { Megaphone } from "lucide-react";
import { CampaignStatusBadge } from "@/components/status-badge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { ProgressBar } from "@/components/ui/progress";
import {
  BLOOD_GROUP_LABELS,
  BLOOD_GROUPS,
  type BloodGroup,
  type Campaign,
  type CampaignStatus,
  type CreateCampaignInput,
} from "@/domain/types";
import { campaignRepository } from "@/lib/api/repositories";

const EMPTY_CAMPAIGN: CreateCampaignInput = {
  title: "",
  summary: "",
  targetBloodGroups: ["O_NEG", "O_POS"],
  targetUnits: 100,
  city: "",
  state: "",
  startDate: "2026-12-05",
  endDate: "2027-01-15",
  status: "PLANNED",
  channels: ["SMS", "Mobile Push"],
};

export function CampaignManager() {
  const [campaigns, setCampaigns] = React.useState<Campaign[]>([]);
  const [statusFilter, setStatusFilter] = React.useState<string>("ALL");
  const [form, setForm] = React.useState<CreateCampaignInput>(EMPTY_CAMPAIGN);
  const [channelsText, setChannelsText] = React.useState(
    "SMS, Mobile Push, Community Camps",
  );
  const [saving, setSaving] = React.useState(false);

  const loadCampaigns = React.useCallback(async () => {
    const res = await campaignRepository.listCampaigns({
      status:
        statusFilter === "ALL" ? undefined : (statusFilter as CampaignStatus),
    });
    setCampaigns(res.items);
  }, [statusFilter]);

  React.useEffect(() => {
    let active = true;
    campaignRepository
      .listCampaigns({
        status:
          statusFilter === "ALL" ? undefined : (statusFilter as CampaignStatus),
      })
      .then((res) => {
        if (active) setCampaigns(res.items);
      });
    return () => {
      active = false;
    };
  }, [statusFilter]);

  function toggleTargetGroup(group: BloodGroup) {
    setForm((prev) => {
      const exists = prev.targetBloodGroups.includes(group);
      const next = exists
        ? prev.targetBloodGroups.filter((g) => g !== group)
        : [...prev.targetBloodGroups, group];
      return {
        ...prev,
        targetBloodGroups: next.length > 0 ? next : [group],
      };
    });
  }

  async function handleCreateCampaign(e: React.FormEvent) {
    e.preventDefault();
    if (!form.title.trim() || !form.city.trim()) return;
    setSaving(true);
    try {
      const channels = channelsText
        .split(",")
        .map((c) => c.trim())
        .filter(Boolean);
      await campaignRepository.createCampaign({
        ...form,
        targetUnits: Math.max(1, Number(form.targetUnits) || 1),
        channels: channels.length > 0 ? channels : ["Platform"],
      });
      setForm(EMPTY_CAMPAIGN);
      await loadCampaigns();
    } finally {
      setSaving(false);
    }
  }

  async function handleStatusChange(id: string, status: CampaignStatus) {
    await campaignRepository.updateCampaign(id, { status });
    await loadCampaigns();
  }

  async function handleIncrementUnits(campaign: Campaign, delta: number) {
    await campaignRepository.updateCampaign(campaign.id, {
      achievedUnits: Math.max(0, campaign.achievedUnits + delta),
    });
    await loadCampaigns();
  }

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
      <div className="lg:col-span-2 space-y-4">
        <div className="flex items-center justify-between rounded-sm border border-border bg-surface p-3">
          <div className="text-xs font-mono text-muted-foreground">
            {campaigns.length} CAMPAIGNS
          </div>
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger
              className="w-40"
              aria-label="Filter campaigns by status"
            >
              <SelectValue placeholder="All Statuses" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">All Statuses</SelectItem>
              <SelectItem value="PLANNED">Planned</SelectItem>
              <SelectItem value="ACTIVE">Active</SelectItem>
              <SelectItem value="PAUSED">Paused</SelectItem>
              <SelectItem value="COMPLETED">Completed</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-3">
          {campaigns.map((cmp) => (
            <Card key={cmp.id}>
              <CardContent className="p-5 space-y-3">
                <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2.5">
                      <span className="font-semibold text-sm">
                        {cmp.title}
                      </span>
                      <CampaignStatusBadge status={cmp.status} />
                    </div>
                    <p className="text-xs text-muted-foreground">
                      {cmp.summary}
                    </p>
                    <p className="text-xs font-mono text-muted-foreground">
                      {cmp.city}, {cmp.state} · {cmp.startDate} to {cmp.endDate}
                    </p>
                  </div>

                  <Select
                    value={cmp.status}
                    onValueChange={(value) =>
                      handleStatusChange(cmp.id, value as CampaignStatus)
                    }
                  >
                    <SelectTrigger
                      className="h-8 w-32 text-xs shrink-0"
                      aria-label={`Change status for ${cmp.title}`}
                    >
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="PLANNED">Planned</SelectItem>
                      <SelectItem value="ACTIVE">Active</SelectItem>
                      <SelectItem value="PAUSED">Paused</SelectItem>
                      <SelectItem value="COMPLETED">Completed</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  {cmp.targetBloodGroups.map((bg) => (
                    <Badge key={bg} variant="critical">
                      {BLOOD_GROUP_LABELS[bg]}
                    </Badge>
                  ))}
                  {cmp.channels.map((ch) => (
                    <Badge key={ch} variant="outline">
                      {ch}
                    </Badge>
                  ))}
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs font-mono text-muted-foreground">
                    <span>
                      PROGRESS: {cmp.achievedUnits} / {cmp.targetUnits} UNITS
                    </span>
                    <div className="flex items-center gap-1.5">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleIncrementUnits(cmp, 5)}
                      >
                        +5 Units
                      </Button>
                    </div>
                  </div>
                  <ProgressBar
                    value={cmp.achievedUnits}
                    max={cmp.targetUnits}
                    tone={
                      cmp.achievedUnits >= cmp.targetUnits ? "ok" : "primary"
                    }
                  />
                </div>
              </CardContent>
            </Card>
          ))}

          {campaigns.length === 0 ? (
            <Card>
              <CardContent className="p-0">
                <Empty className="py-10">
                  <EmptyHeader>
                    <EmptyMedia variant="icon">
                      <Megaphone className="size-4" />
                    </EmptyMedia>
                    <EmptyTitle>No campaigns found</EmptyTitle>
                    <EmptyDescription>
                      No campaigns match the current filter.
                    </EmptyDescription>
                  </EmptyHeader>
                </Empty>
              </CardContent>
            </Card>
          ) : null}
        </div>
      </div>

      <form onSubmit={handleCreateCampaign}>
        <Card>
          <CardHeader>
            <CardTitle>Launch Campaign</CardTitle>
            <CardDescription>
              Coordinate targeted blood drives and community awareness
              campaigns.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="space-y-1.5">
              <Label htmlFor="cmp-title">Campaign Title</Label>
              <Input
                id="cmp-title"
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                required
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="cmp-summary">Summary</Label>
              <Textarea
                id="cmp-summary"
                value={form.summary}
                onChange={(e) => setForm({ ...form, summary: e.target.value })}
                required
              />
            </div>

            <div className="space-y-1.5">
              <Label>Target Blood Groups</Label>
              <div className="flex flex-wrap gap-1.5">
                {BLOOD_GROUPS.map((g) => {
                  const selected = form.targetBloodGroups.includes(g);
                  return (
                    <Button
                      key={g}
                      type="button"
                      size="sm"
                      variant={selected ? "default" : "outline"}
                      onClick={() => toggleTargetGroup(g)}
                    >
                      {BLOOD_GROUP_LABELS[g]}
                    </Button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="cmp-city">City</Label>
                <Input
                  id="cmp-city"
                  value={form.city}
                  onChange={(e) => setForm({ ...form, city: e.target.value })}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="cmp-state">State</Label>
                <Input
                  id="cmp-state"
                  value={form.state}
                  onChange={(e) => setForm({ ...form, state: e.target.value })}
                  required
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="cmp-start">Start Date</Label>
                <Input
                  id="cmp-start"
                  type="date"
                  value={form.startDate}
                  onChange={(e) =>
                    setForm({ ...form, startDate: e.target.value })
                  }
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="cmp-end">End Date</Label>
                <Input
                  id="cmp-end"
                  type="date"
                  value={form.endDate}
                  onChange={(e) =>
                    setForm({ ...form, endDate: e.target.value })
                  }
                  required
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="cmp-target">Target Units</Label>
              <Input
                id="cmp-target"
                type="number"
                min={1}
                value={form.targetUnits}
                onChange={(e) =>
                  setForm({ ...form, targetUnits: Number(e.target.value) })
                }
                required
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="cmp-channels">Outreach Channels</Label>
              <Input
                id="cmp-channels"
                value={channelsText}
                onChange={(e) => setChannelsText(e.target.value)}
                placeholder="SMS, Mobile Push, Campus Booths"
              />
            </div>
          </CardContent>
          <CardFooter>
            <Button type="submit" disabled={saving}>
              {saving ? "Creating..." : "Create Campaign"}
            </Button>
          </CardFooter>
        </Card>
      </form>
    </div>
  );
}

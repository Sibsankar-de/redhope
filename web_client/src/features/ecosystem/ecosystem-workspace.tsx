"use client";

import * as React from "react";
import { Card, CardContent } from "@/components/ui/card";
import type {
  CollaborationStatus,
  CreateCollaborationInput,
  CreatePartnerInput,
  EcosystemPartner,
  ExternalDataSource,
  InterOrgCollaboration,
  PartnershipStatus,
  RegionalOutreachZone,
} from "@/domain/types";
import { ecosystemRepository } from "@/lib/api/repositories";
import { IntegrationsAndOutreachPanels } from "./integrations-and-outreach-panels";
import { InterOrgCollaborationPanel } from "./inter-org-collaboration-panel";
import { PartnerNetworkPanel } from "./partner-network-panel";

export function EcosystemWorkspace() {
  const [partners, setPartners] = React.useState<EcosystemPartner[]>([]);
  const [collaborations, setCollaborations] = React.useState<
    InterOrgCollaboration[]
  >([]);
  const [sources, setSources] = React.useState<ExternalDataSource[]>([]);
  const [zones, setZones] = React.useState<RegionalOutreachZone[]>([]);
  const [loading, setLoading] = React.useState(true);

  const loadAll = React.useCallback(async () => {
    const [p, c, s, z] = await Promise.all([
      ecosystemRepository.listPartners(),
      ecosystemRepository.listCollaborations(),
      ecosystemRepository.listExternalSources(),
      ecosystemRepository.listRegionalZones(),
    ]);
    setPartners(p);
    setCollaborations(c);
    setSources(s);
    setZones(z);
    setLoading(false);
  }, []);

  React.useEffect(() => {
    let active = true;
    Promise.all([
      ecosystemRepository.listPartners(),
      ecosystemRepository.listCollaborations(),
      ecosystemRepository.listExternalSources(),
      ecosystemRepository.listRegionalZones(),
    ]).then(([p, c, s, z]) => {
      if (!active) return;
      setPartners(p);
      setCollaborations(c);
      setSources(s);
      setZones(z);
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, []);

  async function handleCreatePartner(input: CreatePartnerInput) {
    await ecosystemRepository.createPartner(input);
    await loadAll();
  }

  async function handlePartnerStatus(id: string, status: PartnershipStatus) {
    await ecosystemRepository.updatePartnerStatus(id, status);
    await loadAll();
  }

  async function handleCreateCollaboration(input: CreateCollaborationInput) {
    await ecosystemRepository.createCollaboration(input);
    await loadAll();
  }

  async function handleCollaborationStatus(
    id: string,
    status: CollaborationStatus,
  ) {
    await ecosystemRepository.updateCollaborationStatus(id, status);
    await loadAll();
  }

  async function handleSyncSource(id: string) {
    await ecosystemRepository.syncExternalSource(id);
    await loadAll();
  }

  async function handleToggleSource(id: string, isEnabled: boolean) {
    await ecosystemRepository.toggleExternalSource(id, isEnabled);
    await loadAll();
  }

  if (loading) {
    return (
      <Card>
        <CardContent className="text-xs text-muted-foreground">
          Loading ecosystem partners, integrations, and regional outreach...
        </CardContent>
      </Card>
    );
  }

  const activePartnersCount = partners.filter(
    (p) => p.status === "ACTIVE",
  ).length;
  const openTransfersCount = collaborations.filter(
    (c) => c.status === "OPEN" || c.status === "IN_TRANSIT",
  ).length;
  const connectedSourcesCount = sources.filter(
    (s) => s.status === "CONNECTED",
  ).length;
  const ruralZonesCount = zones.filter(
    (z) => z.coverageTier === "RURAL_UNDERSERVED",
  ).length;

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardContent className="p-4">
            <div className="text-xs text-muted-foreground">Active Partners</div>
            <div className="font-mono text-2xl font-bold tabular-nums mt-1">
              {activePartnersCount}
            </div>
            <div className="text-[11px] text-muted-foreground mt-1">
              {partners.length} total network organizations
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="text-xs text-muted-foreground">
              Active Mutual-Aid Transfers
            </div>
            <div className="font-mono text-2xl font-bold tabular-nums mt-1">
              {openTransfersCount}
            </div>
            <div className="text-[11px] text-muted-foreground mt-1">
              {collaborations.length} total inter-org requests
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="text-xs text-muted-foreground">
              Connected External Feeds
            </div>
            <div className="font-mono text-2xl font-bold tabular-nums mt-1">
              {connectedSourcesCount}/{sources.length}
            </div>
            <div className="text-[11px] text-muted-foreground mt-1">
              Government &amp; LIMS availability sources
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="text-xs text-muted-foreground">
              Rural Outreach Belts
            </div>
            <div className="font-mono text-2xl font-bold tabular-nums mt-1">
              {ruralZonesCount}
            </div>
            <div className="text-[11px] text-muted-foreground mt-1">
              Underserved regions actively tracked
            </div>
          </CardContent>
        </Card>
      </div>

      <InterOrgCollaborationPanel
        partners={partners}
        collaborations={collaborations}
        onCreateCollaboration={handleCreateCollaboration}
        onUpdateStatus={handleCollaborationStatus}
      />

      <PartnerNetworkPanel
        partners={partners}
        onCreatePartner={handleCreatePartner}
        onUpdateStatus={handlePartnerStatus}
      />

      <IntegrationsAndOutreachPanels
        sources={sources}
        zones={zones}
        onSyncSource={handleSyncSource}
        onToggleSource={handleToggleSource}
      />
    </div>
  );
}

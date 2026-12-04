import type { AuthenticatedUser } from '../../../../common/auth/auth.types.js';
import type {
  OrgPermission,
  ResolvedOrganizationAccess,
} from '../../../organizations/organization-access.service.js';
import type { LocatedAgentContext } from '../../agent/agent.types.js';

/**
 * The organization agent acts for one staff member inside exactly one
 * organization, resolved server-side. Tools scope every query to
 * `access.organization.id` and are offered only with the needed permission.
 */
export interface OrgAgentContext extends LocatedAgentContext {
  readonly actor: AuthenticatedUser;
  readonly access: ResolvedOrganizationAccess;
}

export function hasOrgPermission(permission: OrgPermission) {
  return (ctx: OrgAgentContext): boolean =>
    ctx.access.permissions.includes(permission);
}

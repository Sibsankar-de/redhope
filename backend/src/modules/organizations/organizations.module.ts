import { Global, Module } from '@nestjs/common';
import { OrganizationAccessService } from './organization-access.service.js';
import { OrganizationStaffController } from './organization-staff.controller.js';
import { OrganizationStaffService } from './organization-staff.service.js';
import { OrganizationsController } from './organizations.controller.js';
import { OrganizationsService } from './organizations.service.js';

@Global()
@Module({
  controllers: [OrganizationsController, OrganizationStaffController],
  providers: [
    OrganizationAccessService,
    OrganizationsService,
    OrganizationStaffService,
  ],
  exports: [OrganizationAccessService],
})
export class OrganizationsModule {}

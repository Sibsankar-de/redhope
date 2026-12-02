import { describe, expect, it } from 'vitest';
import { BloodGroup, RequestUrgency } from '../../../generated/prisma/client.js';
import {
  classifyOrgIntent,
  classifyUserIntent,
  extractBloodGroup,
  extractRequestFields,
} from './nlp-extractor.js';

describe('nlp-extractor', () => {
  it('extracts blood groups across formats', () => {
    expect(extractBloodGroup('Need O+ blood urgently')).toBe(BloodGroup.O_POS);
    expect(extractBloodGroup('Looking for AB negative donor')).toBe(
      BloodGroup.AB_NEG,
    );
    expect(extractBloodGroup('a_pos required')).toBe(BloodGroup.A_POS);
    expect(extractBloodGroup('hello world')).toBeUndefined();
  });

  it('extracts structured blood request details from natural language', () => {
    const extracted = extractRequestFields(
      'Emergency for Ramesh Kumar, need 3 units of B+ blood at Apollo Hospital in Kolkata, call +919876543210',
    );

    expect(extracted.patientName).toBe('Ramesh Kumar');
    expect(extracted.bloodGroup).toBe(BloodGroup.B_POS);
    expect(extracted.unitsRequired).toBe(3);
    expect(extracted.urgency).toBe(RequestUrgency.CRITICAL);
    expect(extracted.hospitalName).toBe('Apollo Hospital');
    expect(extracted.city).toBe('Kolkata');
    expect(extracted.contactPhone).toBe('+919876543210');
  });

  it('classifies user and organization intents accurately', () => {
    expect(classifyUserIntent('Find O+ blood near Pune')).toBe('BLOOD_SEARCH');
    expect(classifyUserIntent('Show upcoming donation camps')).toBe(
      'CAMP_DISCOVERY',
    );
    expect(classifyUserIntent('Create emergency request for A- blood')).toBe(
      'CREATE_REQUEST',
    );
    expect(classifyUserIntent('Who is eligible to donate?')).toBe('FAQ');

    expect(classifyOrgIntent('Which blood groups are in shortage?')).toBe(
      'ORG_SHORTAGE_INSIGHTS',
    );
    expect(classifyOrgIntent('Show expiring or stale stock')).toBe(
      'ORG_EXPIRY_INSIGHTS',
    );
    expect(classifyOrgIntent('Summarize our open blood requests')).toBe(
      'ORG_REQUEST_SUMMARY',
    );
    expect(classifyOrgIntent('How did our donation camps perform?')).toBe(
      'ORG_CAMP_SUMMARY',
    );
  });
});

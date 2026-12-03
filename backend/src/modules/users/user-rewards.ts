export interface UserStatsInput {
  donationsCount: number;
  unitsDonated: number;
  requestsCreated: number;
  requestsFulfilled: number;
  donorResponsesCount: number;
  campsRegistered: number;
  campaignsJoined: number;
  volunteerHours: number;
  feedbackCount: number;
}

export interface RewardPointsItem {
  label: string;
  count: number;
  points: number;
}

export interface UserRewardsSummary {
  totalPoints: number;
  tier: string;
  nextTier: string | null;
  nextTierPoints: number | null;
  pointsToNextTier: number;
  breakdown: RewardPointsItem[];
}

export const POINT_WEIGHTS = {
  DONATION_UNIT: 100,
  DONOR_RESPONSE: 40,
  CAMP_REGISTRATION: 25,
  CAMPAIGN_JOINED: 20,
  VOLUNTEER_HOUR: 15,
  REQUEST_CREATED: 10,
  COMMUNITY_FEEDBACK: 10,
} as const;

const REWARD_TIERS = [
  { minPoints: 0, name: 'Starter' },
  { minPoints: 100, name: 'Bronze Helper' },
  { minPoints: 300, name: 'Silver Lifesaver' },
  { minPoints: 700, name: 'Gold Guardian' },
  { minPoints: 1500, name: 'Platinum Hero' },
] as const;

export function calculateUserRewards(stats: UserStatsInput): UserRewardsSummary {
  const breakdown: RewardPointsItem[] = [
    {
      label: 'Blood units donated',
      count: stats.unitsDonated,
      points: stats.unitsDonated * POINT_WEIGHTS.DONATION_UNIT,
    },
    {
      label: 'Emergency responses',
      count: stats.donorResponsesCount,
      points: stats.donorResponsesCount * POINT_WEIGHTS.DONOR_RESPONSE,
    },
    {
      label: 'Camp registrations',
      count: stats.campsRegistered,
      points: stats.campsRegistered * POINT_WEIGHTS.CAMP_REGISTRATION,
    },
    {
      label: 'Campaigns joined',
      count: stats.campaignsJoined,
      points: stats.campaignsJoined * POINT_WEIGHTS.CAMPAIGN_JOINED,
    },
    {
      label: 'Volunteer hours',
      count: stats.volunteerHours,
      points: stats.volunteerHours * POINT_WEIGHTS.VOLUNTEER_HOUR,
    },
    {
      label: 'Requests created',
      count: stats.requestsCreated,
      points: stats.requestsCreated * POINT_WEIGHTS.REQUEST_CREATED,
    },
    {
      label: 'Community feedback',
      count: stats.feedbackCount,
      points: stats.feedbackCount * POINT_WEIGHTS.COMMUNITY_FEEDBACK,
    },
  ];

  const totalPoints = breakdown.reduce((sum, item) => sum + item.points, 0);

  let currentTierIndex = 0;
  for (let i = 0; i < REWARD_TIERS.length; i++) {
    if (totalPoints >= REWARD_TIERS[i].minPoints) {
      currentTierIndex = i;
    }
  }

  const currentTier = REWARD_TIERS[currentTierIndex];
  const nextTierObj =
    currentTierIndex < REWARD_TIERS.length - 1
      ? REWARD_TIERS[currentTierIndex + 1]
      : null;

  return {
    totalPoints,
    tier: currentTier.name,
    nextTier: nextTierObj ? nextTierObj.name : null,
    nextTierPoints: nextTierObj ? nextTierObj.minPoints : null,
    pointsToNextTier: nextTierObj
      ? Math.max(0, nextTierObj.minPoints - totalPoints)
      : 0,
    breakdown: breakdown.filter((item) => item.count > 0 || item.points > 0),
  };
}

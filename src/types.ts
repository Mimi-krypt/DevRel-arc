export interface Community {
  id: string;
  name: string;
  description: string;
  memberCount?: number;
  createdAt?: string;
  url?: string;
}

export interface ScanResult {
  community: Community;
  contractAddresses: string[];
  source: "api" | "scrape";
  foundAt: string;
}

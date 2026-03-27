
export interface CreatorLead {
  id: string; // Using username as unique ID
  username: string;
  profileUrl: string;
  followerCount: string;
  category: string;
  location: string;
  verificationNote: string;
  platform: Platform;
}

export type Category = 
  | 'Food & Cooking' 
  | 'Traveling' 
  | 'Lifestyle' 
  | 'Fashion & Beauty' 
  | 'Technology' 
  | 'Entertainment' 
  | 'Education' 
  | 'Fitness & Health'
  | 'Sports'
  | 'Music'
  | 'Dance'
  | 'Comedy'
  | 'Gaming'
  | 'Business & Entrepreneurship'
  | 'Motivation & Self-Improvement'
  | 'Reviews & Unboxing'
  | 'Art & Creativity'
  | 'Photography & Videography'
  | 'DIY & Crafts'
  | 'Parenting & Family'
  | 'Pets & Animals'
  | 'Science & Knowledge'
  | 'News & Commentary';

export type Platform = 'TikTok' | 'YouTube' | 'Instagram';

export interface SearchState {
  results: CreatorLead[];
  history: CreatorLead[]; // All unique results found
  sources: { title: string; uri: string }[];
  isSearching: boolean;
  selectedCategories: Category[];
  limit: number;
  selectedCountry: string;
  selectedPlatforms: Platform[];
  customKeyword: string;
}

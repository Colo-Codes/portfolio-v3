export interface SiteStat {
  value: string;
  label: string;
}

export const heroStats: SiteStat[] = [
  {
    value: '5+',
    label: 'Years building software',
  },
  {
    value: '3',
    label: 'Side projects shipped',
  },
  {
    value: '15+',
    label: 'Years in engineering & tech',
  },
];

export const aboutStats: SiteStat[] = [
  ...heroStats,
  {
    value: '12K+',
    label: 'km from Argentina to Australia',
  },
];

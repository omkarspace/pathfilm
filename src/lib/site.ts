export const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, '') || 'https://pathfilm.app';

export const SITE_NAME = 'Pathfilm';

export const GITHUB_URL = 'https://github.com/omkarspace/pathfilm';

export const SITE_TITLE = 'Pathfilm — Turn your trips into a short film';

export const SITE_DESCRIPTION =
  'Turn your Google Maps Timeline, GPX tracks, KML, GeoJSON, or favorite cities into a clean animated travel video. 100% private in your browser with no uploads or account required.';

export interface FaqItem {
  question: string;
  answer: string;
}

export const FAQ_ITEMS: FaqItem[] = [
  {
    question: 'How do I turn my Google Maps Timeline into a video?',
    answer:
      'Export your Timeline JSON file from Google Maps settings on Android or iPhone, then drop it onto Pathfilm. Your routes animate immediately in the browser, where you can choose a map mood, trim dates, and export in 9:16, 1:1, or 16:9.',
  },
  {
    question: 'Is my location data uploaded to a server?',
    answer:
      'No. Pathfilm parses files, renders frames, and exports videos entirely inside your web browser. Your location history never leaves your device and no account is required.',
  },
  {
    question: 'Which file formats does Pathfilm support?',
    answer:
      'Pathfilm supports Google Maps Timeline JSON, GPX, KML, GeoJSON, and CSV files up to 150 MB. You can also build a trip manually by searching and picking cities.',
  },
  {
    question: 'Can I make a travel recap video without a Google Timeline file?',
    answer:
      'Yes. Click Pick cities manually to create a multi-stop journey by car, train, plane, or bike, or explore one of the built-in sample routes immediately.',
  },
  {
    question: 'What video formats and aspect ratios can I export?',
    answer:
      'You can export 720p or 1080p videos in 9:16 (Reels, Shorts, TikTok), 1:1 (Square feed), and 16:9 (YouTube and wide screens), plus a high-resolution PNG summary poster.',
  },
  {
    question: 'Does Pathfilm require API keys for maps?',
    answer:
      'No. Pathfilm includes keyless map styles out of the box, including NASA Blue Marble satellite imagery, Night City Lights, Esri topographic and light/dark gray basemaps, National Geographic style, and offline vector maps.',
  },
];

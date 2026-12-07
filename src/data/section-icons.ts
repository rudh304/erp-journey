/**
 * A Lucide icon for every numbered section, chosen by its topic. Shown beside the section title.
 * tests/story.test.ts checks that every section has exactly one entry.
 */
export const SECTION_ICONS: Record<string, string> = {
  /* chapter 1 */
  '1.1': 'Map', '1.2': 'Network', '1.3': 'Globe', '1.4': 'Building2', '1.5': 'Layers',
  '1.6': 'Gauge', '1.7': 'Pyramid', '1.8': 'Unlink', '1.9': 'CircleHelp', '1.10': 'BrickWall',
  '1.11': 'Blocks', '1.12': 'BadgeCheck', '1.13': 'Database', '1.14': 'ScanSearch', '1.15': 'Store',
  '1.16': 'BookOpen', '1.17': 'LayoutGrid', '1.18': 'Workflow', '1.19': 'Shuffle', '1.20': 'SlidersHorizontal',
  '1.21': 'PackageCheck', '1.22': 'GitBranch', '1.23': 'Activity', '1.24': 'Repeat', '1.25': 'Hammer',
  '1.26': 'Users', '1.27': 'Handshake', '1.28': 'Award', '1.29': 'TriangleAlert', '1.30': 'Puzzle',
  '1.31': 'Compass', '1.32': 'Cpu', '1.33': 'Briefcase', '1.34': 'ListChecks',
  /* chapter 2 */
  '2.1': 'Map', '2.2': 'Shapes', '2.3': 'Columns3', '2.4': 'Coins', '2.5': 'Truck',
  '2.6': 'Link', '2.7': 'ArrowLeftRight', '2.8': 'Package', '2.9': 'Factory', '2.10': 'ClipboardList',
  '2.11': 'ListOrdered', '2.12': 'Eye', '2.13': 'Flag', '2.14': 'Medal', '2.15': 'CalendarDays',
  '2.16': 'ListTree', '2.17': 'Archive', '2.18': 'Calculator', '2.19': 'Cog', '2.20': 'Gauge',
  '2.21': 'Network', '2.22': 'Waypoints', '2.23': 'Globe', '2.24': 'History', '2.25': 'Wrench',
  /* chapter 3 */
  '3.1': 'Library', '3.2': 'Code', '3.3': 'Footprints', '3.4': 'RefreshCcw', '3.5': 'ListTodo',
  '3.6': 'Layers', '3.7': 'Milestone', '3.8': 'Orbit', '3.9': 'PackageOpen', '3.10': 'Split',
  '3.11': 'CircleArrowUp', '3.12': 'RefreshCw', '3.13': 'Crosshair', '3.14': 'PencilRuler', '3.15': 'ShoppingCart',
  '3.16': 'Rocket', '3.17': 'Power', '3.18': 'ArrowRightLeft', '3.19': 'TrendingUp', '3.20': 'Scale',
  '3.21': 'UserCheck', '3.22': 'Fingerprint', '3.23': 'ClipboardList', '3.24': 'Star', '3.25': 'CalendarCheck',
  '3.26': 'ShieldCheck', '3.27': 'LifeBuoy', '3.28': 'FolderKanban', '3.29': 'Building2', '3.30': 'NotebookPen',
  '3.31': 'Users', '3.32': 'Triangle', '3.33': 'Gauge', '3.34': 'Handshake', '3.35': 'Sprout',
  '3.36': 'Merge', '3.37': 'Megaphone', '3.38': 'HardDriveDownload', '3.39': 'Banknote', '3.40': 'Hourglass',
  '3.41': 'UserCog', '3.42': 'EyeOff', '3.43': 'Swords', '3.44': 'FlagTriangleRight',
  /* chapter 4 */
  '4.1': 'Library', '4.2': 'UserCheck', '4.3': 'ListOrdered', '4.4': 'ScrollText', '4.5': 'Gavel',
  '4.6': 'Handshake', '4.7': 'BadgeCheck', '4.8': 'TriangleAlert', '4.9': 'ShoppingCart', '4.10': 'Briefcase',
  '4.11': 'Award', '4.12': 'SlidersHorizontal', '4.13': 'Building2', '4.14': 'ChartColumn', '4.15': 'ChartPie',
  '4.16': 'Layers', '4.17': 'Ruler', '4.18': 'Database', '4.19': 'Factory', '4.20': 'AppWindow',
  '4.21': 'CodeXml', '4.22': 'Scale', '4.23': 'History', '4.24': 'Telescope', '4.25': 'Globe',
  '4.26': 'Earth', '4.27': 'ShieldAlert', '4.28': 'Landmark', '4.29': 'KeyRound', '4.30': 'Link',
  '4.31': 'Blocks', '4.32': 'FlagTriangleRight',
  /* chapter 5 */
  '5.1': 'Library', '5.2': 'LayoutGrid', '5.3': 'DraftingCompass', '5.4': 'Split', '5.5': 'Workflow',
  '5.6': 'Server', '5.7': 'Combine', '5.8': 'ShoppingCart', '5.9': 'Layers', '5.10': 'Cloud',
  '5.11': 'FilePen', '5.12': 'Package', '5.13': 'CalendarDays', '5.14': 'GraduationCap', '5.15': 'CircleHelp',
  '5.16': 'Lightbulb', '5.17': 'Blocks', '5.18': 'Network', '5.19': 'Layers3', '5.20': 'Target',
  '5.21': 'Database', '5.22': 'DatabaseZap', '5.23': 'ServerCog', '5.24': 'Plug', '5.25': 'Shuffle',
  '5.26': 'AppWindow', '5.27': 'Monitor', '5.28': 'Router', '5.29': 'Handshake', '5.30': 'ChartColumn',
  '5.31': 'FlagTriangleRight',
  /* chapter 6 */
  '6.1': 'Library', '6.2': 'Waypoints', '6.3': 'Link2', '6.4': 'Target', '6.5': 'Scale',
  '6.6': 'Gauge', '6.7': 'ArrowLeftRight', '6.8': 'RefreshCw', '6.9': 'GitMerge', '6.10': 'School',
  '6.11': 'Store', '6.12': 'Timer', '6.13': 'FlagTriangleRight',
};

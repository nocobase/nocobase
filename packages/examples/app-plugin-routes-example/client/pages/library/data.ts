/** The route ID of the document library, whose sidebar draws its own content (`sidebar.contentLoader`). */
export const LIBRARY_ROUTE_ID = '@nocobase/app-plugin-routes-example:library';

export interface LibraryFolder {
  readonly id: string;
  /** The locale key of the folder's name. */
  readonly title: string;
  readonly children?: readonly LibraryFolder[];
}

/** Fixed sample folders, so the example needs no table of its own; a real module reads them from its data. */
export const LIBRARY_FOLDERS: readonly LibraryFolder[] = [
  {
    id: 'projects',
    title: 'libraryFolderProjects',
    children: [
      { id: 'website', title: 'libraryFolderWebsite' },
      { id: 'mobile', title: 'libraryFolderMobile' },
    ],
  },
  { id: 'contracts', title: 'libraryFolderContracts' },
  { id: 'archive', title: 'libraryFolderArchive' },
];

export interface LibraryLabel {
  readonly id: string;
  readonly title: string;
  /** Semantic chart color tokens for the dot and the icon-mode tag, so both follow the application's theme. */
  readonly colorClass: string;
  readonly textClass: string;
}

export const LIBRARY_LABELS: readonly LibraryLabel[] = [
  {
    id: 'urgent',
    title: 'libraryLabelUrgent',
    colorClass: 'bg-chart-1',
    textClass: 'text-chart-1',
  },
  {
    id: 'review',
    title: 'libraryLabelReview',
    colorClass: 'bg-chart-2',
    textClass: 'text-chart-2',
  },
  {
    id: 'finance',
    title: 'libraryLabelFinance',
    colorClass: 'bg-chart-3',
    textClass: 'text-chart-3',
  },
];

export interface LibraryDocument {
  readonly id: number;
  readonly folder: string;
  readonly labels: readonly string[];
}

export const LIBRARY_DOCUMENTS: readonly LibraryDocument[] = [
  { id: 1, folder: 'website', labels: ['urgent', 'review'] },
  { id: 2, folder: 'website', labels: [] },
  { id: 3, folder: 'mobile', labels: ['review'] },
  { id: 4, folder: 'contracts', labels: ['finance', 'urgent'] },
  { id: 5, folder: 'contracts', labels: ['finance'] },
  { id: 6, folder: 'archive', labels: [] },
];

/** A folder and the folders below it. */
function folderIds(folder: LibraryFolder): readonly string[] {
  return [folder.id, ...(folder.children ?? []).flatMap(folderIds)];
}

export function findFolder(
  id: string | undefined,
  folders: readonly LibraryFolder[] = LIBRARY_FOLDERS,
): LibraryFolder | undefined {
  for (const folder of folders) {
    if (folder.id === id) return folder;
    const nested = findFolder(id, folder.children ?? []);
    if (nested) return nested;
  }
  return undefined;
}

export function documentsInFolder(
  folder: LibraryFolder,
): readonly LibraryDocument[] {
  const ids = new Set(folderIds(folder));
  return LIBRARY_DOCUMENTS.filter((document) => ids.has(document.folder));
}

export function documentsWithLabel(label: string): readonly LibraryDocument[] {
  return LIBRARY_DOCUMENTS.filter((document) =>
    document.labels.includes(label),
  );
}

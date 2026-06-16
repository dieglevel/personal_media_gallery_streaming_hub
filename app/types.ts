export interface ShareItem {
  type: 'folder' | 'file';
  name: string;
  path: string;
  size?: number;
  preview?: string;
}

export interface ShareImageResponse {
  path: string;
  page: number;
  pageSize: number;
  total: number;
  items: ShareItem[];
}
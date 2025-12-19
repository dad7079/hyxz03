
export interface ContentSection {
  id: string;
  title: string;
  original: string;
  translation: string;
  notes: string;
}

export interface Volume {
  id: string;
  volumeNumber: number;
  title: string;
  sections: ContentSection[];
  appendices: ContentSection[];
  // 新增：如果该卷没有下级章节，则直接使用以下字段
  original?: string;
  translation?: string;
  notes?: string;
}

export interface Book {
  title: string;
  edition: string;
  volumes: Volume[];
}

export type ViewMode = 'reader' | 'admin' | 'login';
export type ContentTab = 'original' | 'translation' | 'notes';

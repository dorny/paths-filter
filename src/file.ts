export interface File {
  filename: string
  status: ChangeStatus
  ranges?: {added: [number, number][]; removed: [number, number][]}
}

export enum ChangeStatus {
  Added = 'added',
  Copied = 'copied',
  Deleted = 'deleted',
  Modified = 'modified',
  Renamed = 'renamed',
  Unmerged = 'unmerged'
}

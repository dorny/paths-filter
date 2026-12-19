import {patchCoordinates} from '@mattbusel/throng-review/coordinates'
import type {File} from '../file'

type Range = [number, number]

function append(ranges: Range[], line: number): void {
  const last = ranges[ranges.length - 1]
  if (last && last[1] + 1 === line) last[1] = line
  else ranges.push([line, line])
}

export function changedRanges(file: {patch?: string | null; additions: number; deletions: number}): File['ranges'] {
  if (!file.patch) return undefined
  const added: Range[] = []
  const removed: Range[] = []
  let additions = 0
  let deletions = 0
  for (const row of patchCoordinates(file.patch)) {
    if (row.type === 'added') {
      append(added, row.newLine)
      additions++
    } else if (row.type === 'removed') {
      append(removed, row.oldLine)
      deletions++
    }
  }
  if (additions !== file.additions || deletions !== file.deletions) return undefined
  return {added, removed}
}

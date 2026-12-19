import assert from 'node:assert/strict'
import {test} from 'node:test'
import {changedRanges} from '../lib/list-format/changed-ranges.js'

test('coalesces only consecutive changed rows on each side', () => {
  const patch = '@@ -1,3 +1,4 @@\n--- counter\n+++ counter\n+next\n context\n keep\n@@ -9 +10 @@\n-old\n\\ No newline at end of file\n+new'
  assert.deepEqual(changedRanges({patch, additions: 3, deletions: 2}), {
    added: [[1, 2], [10, 10]],
    removed: [[1, 1], [9, 9]]
  })
})

test('missing and truncated patches provide no trustworthy ranges', () => {
  assert.equal(changedRanges({additions: 0, deletions: 0}), undefined)
  assert.equal(changedRanges({patch: '@@ -0,0 +1,2 @@\n+one', additions: 2, deletions: 0}), undefined)
  assert.equal(changedRanges({patch: '@@ -1 +0,0 @@\n-old', additions: 0, deletions: 2}), undefined)
})

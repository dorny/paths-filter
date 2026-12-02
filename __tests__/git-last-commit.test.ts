import {execFileSync} from 'child_process'
import {mkdirSync, mkdtempSync, rmSync, writeFileSync} from 'fs'
import {tmpdir} from 'os'
import {join} from 'path'
import {pathToFileURL} from 'url'
import {ChangeStatus} from '../src/file'
import {getChangesInLastCommit} from '../src/git'

describe('getChangesInLastCommit', () => {
  let temp: string
  let origin: string

  function git(cwd: string, ...args: string[]): string {
    const config = [
      '-c',
      'user.name=Fixture',
      '-c',
      'user.email=fixture@example.test',
      '-c',
      'commit.gpgsign=false',
      '-c',
      'core.hooksPath=missing-test-hooks'
    ]
    return execFileSync('git', [...config, ...args], {cwd, encoding: 'utf8', stdio: 'pipe'}).trim()
  }

  beforeAll(() => {
    temp = mkdtempSync(join(tmpdir(), 'paths-filter-last-commit-'))
    origin = join(temp, 'origin')
    mkdirSync(origin)
    git(origin, 'init', '-b', 'main')
    writeFileSync(join(origin, 'README.md'), 'unchanged\n')
    writeFileSync(join(origin, 'source.ts'), 'const change = 1\n')
    git(origin, 'add', '.')
    git(origin, 'commit', '-m', 'Initial commit')
    git(origin, 'branch', 'root-only')
    writeFileSync(join(origin, 'source.ts'), 'const change = 2\n')
    git(origin, 'commit', '-am', 'Change source')
    git(origin, 'checkout', '-b', 'feature')
    writeFileSync(join(origin, 'feature.ts'), 'const feature = true\n')
    git(origin, 'add', '.')
    git(origin, 'commit', '-m', 'Add feature')
    git(origin, 'checkout', '-b', 'merged', 'main')
    git(origin, 'merge', '--no-ff', 'feature', '-m', 'Merge feature')
  })

  afterAll(() => {
    rmSync(temp, {recursive: true, force: true})
  })

  async function changes(branch: string, shallow: boolean, options: {dropOrigin?: boolean; extraFile?: string} = {}) {
    const checkout = mkdtempSync(join(temp, 'checkout-'))
    const depth = shallow ? ['--depth=1'] : []
    git(temp, 'clone', ...depth, '--branch', branch, pathToFileURL(origin).href, checkout)
    if (options.dropOrigin) {
      git(checkout, 'remote', 'remove', 'origin')
    }
    if (options.extraFile) {
      writeFileSync(join(checkout, options.extraFile), 'untracked build artifact\n')
    }
    const startingDirectory = process.cwd()
    try {
      process.chdir(checkout)
      return await getChangesInLastCommit()
    } finally {
      process.chdir(startingDirectory)
    }
  }

  test('loads the parent when the checkout has depth one', async () => {
    await expect(changes('main', true)).resolves.toEqual([{filename: 'source.ts', status: ChangeStatus.Modified}])
  })

  test('lists added files at a true root commit without fetching', async () => {
    await expect(changes('root-only', true, {dropOrigin: true})).resolves.toEqual([
      {filename: 'README.md', status: ChangeStatus.Added},
      {filename: 'source.ts', status: ChangeStatus.Added}
    ])
  })

  test.each([true, false])('uses the first parent of a merge commit with shallow=%s', async shallow => {
    await expect(changes('merged', shallow)).resolves.toEqual([{filename: 'feature.ts', status: ChangeStatus.Added}])
  })

  test('ignores untracked files named after a commit', async () => {
    const parentHash = git(origin, 'rev-parse', 'main^')
    await expect(changes('main', true, {extraFile: parentHash})).resolves.toEqual([
      {filename: 'source.ts', status: ChangeStatus.Modified}
    ])
  })

  test('reports unavailable history when the checkout cannot fetch the parent', async () => {
    await expect(changes('main', true, {dropOrigin: true})).rejects.toThrow(
      'Set actions/checkout fetch-depth to at least 2.'
    )
  })
})

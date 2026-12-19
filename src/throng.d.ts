// The action uses classic Node resolution. Point TypeScript at the declarations
// for the exported ESM subpath without changing how ncc resolves the module.
declare module '@mattbusel/throng-review/coordinates' {
  export {patchCoordinates} from '@mattbusel/throng-review/coordinates.mjs'
}

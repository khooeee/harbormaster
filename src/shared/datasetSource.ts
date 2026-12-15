/** What a run was pointed at: a registry dataset, or a local path. */
export interface DatasetSource {
  name: string | null;
  /** Registry version, package tag, or content digest. */
  version: string | null;
  path: string | null;
}

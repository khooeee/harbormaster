/** One published version of a registry dataset. */
export interface DatasetVersion {
  /** What goes after `@` in `harbor run -d`: a Hub revision number, or a legacy registry version. */
  ref: string;
  /** Hub tags that point at this version. Always empty for the legacy registry. */
  tags: string[];
  /** Null for the legacy registry, which does not record it. */
  publishedAt: string | null;
  /** The digest a run records as `sha256:<hash>`. Null for the legacy registry. */
  contentHash: string | null;
}

/** A public dataset on Harbor Hub, at its latest version. */
export interface RegistryDataset {
  /** `org/name`, as `harbor run -d` accepts it. */
  name: string;
  description: string;
  taskCount: number;
  publishedAt: string;
}

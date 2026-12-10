import { TableDirectorySkeleton } from "@/components/portals/skeletons";

export default function Loading() {
  return <TableDirectorySkeleton titleWidth="w-44" columns={6} rows={8} hasFilters actionButtons={2} />;
}

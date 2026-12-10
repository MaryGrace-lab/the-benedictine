import { TableDirectorySkeleton } from "@/components/portals/skeletons";

export default function Loading() {
  return <TableDirectorySkeleton titleWidth="w-48" columns={4} rows={6} hasFilters actionButtons={1} />;
}

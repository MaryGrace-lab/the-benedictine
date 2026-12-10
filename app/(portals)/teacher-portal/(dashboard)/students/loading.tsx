import { TableDirectorySkeleton } from "@/components/portals/skeletons";

export default function Loading() {
  return <TableDirectorySkeleton titleWidth="w-40" columns={4} rows={8} hasFilters actionButtons={0} />;
}

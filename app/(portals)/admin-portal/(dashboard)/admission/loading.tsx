import { TableDirectorySkeleton } from "@/components/portals/skeletons";

export default function Loading() {
  return (
    <TableDirectorySkeleton
      titleWidth="w-56"
      columns={7}
      rows={8}
      hasFilters
      hasStats
      actionButtons={1}
    />
  );
}

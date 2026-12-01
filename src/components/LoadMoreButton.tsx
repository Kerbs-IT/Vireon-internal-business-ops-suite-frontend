import { Button } from "@/components/ui/button";

interface Props {
  hasMore: boolean;
  loading: boolean;
  onClick: () => void;
}

export default function LoadMoreButton({ hasMore, loading, onClick }: Props) {
  if (!hasMore) return null;
  return (
    <div className="flex justify-center py-3">
      <Button
        type="button"
        variant="outline"
        disabled={loading}
        onClick={onClick}
        className="hover:cursor-pointer"
      >
        {loading ? "Loading..." : "Load more"}
      </Button>
    </div>
  );
}

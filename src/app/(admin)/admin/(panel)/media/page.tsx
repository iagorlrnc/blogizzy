import { MediaLibrary } from "@/components/admin/MediaLibrary";

export const metadata = { title: "Mídia" };

export default function MediaPage() {
  return (
    <>
      <h1 className="mb-6 text-3xl">Mídia</h1>
      <MediaLibrary />
    </>
  );
}

import dynamic from "next/dynamic";

// The editor mounts a WebGL canvas + WebGL-specific globals, so load
// it only on the client to avoid SSR work and shrink the server payload.
const Editor = dynamic(() => import("@/components/Editor"), {
  ssr: false,
  loading: () => (
    <div className="h-full w-full flex items-center justify-center text-neutral-500 text-sm">
      Loading Sharp3D…
    </div>
  ),
});

export default function HomePage() {
  return (
    <main className="h-screen w-screen">
      <Editor />
    </main>
  );
}

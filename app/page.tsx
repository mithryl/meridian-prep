import Interview from "@/components/Interview";
import { liveEnabled } from "@/lib/mode";

export const dynamic = "force-dynamic";

export default function Home() {
  return <Interview live={liveEnabled()} />;
}

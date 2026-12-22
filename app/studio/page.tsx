import type { Metadata } from "next";
import Studio from "./studio";

export const metadata: Metadata = {
  title: "3D Studio · C&C Makers (Create & Connect)",
  description:
    "Preview custom keychains, magnets, coasters, NFC cards, stands and plaques in 3D. Try your colours and logo, then request a quote.",
};

export default function StudioPage() {
  return <Studio />;
}

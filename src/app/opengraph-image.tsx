import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { SITE_NAME } from "@/lib/seo";

export const alt = SITE_NAME;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const dynamic = "force-static";

export default async function OpengraphImage() {
  const logo = await readFile(
    join(process.cwd(), "src/assets/logo-compartilhamento.png"),
    "base64"
  );
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "#001d47",
        }}
      >
        <img src={`data:image/png;base64,${logo}`} height={510} alt="" />
      </div>
    ),
    size
  );
}

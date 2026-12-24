import { BLOG_URL } from "@/lib/blog/urls";

export function GET() {
  return new Response(
    `User-agent: *\nAllow: /\nDisallow: /api/\nSitemap: ${BLOG_URL}/sitemap.xml\n`,
    { headers: { "Content-Type": "text/plain; charset=utf-8" } }
  );
}

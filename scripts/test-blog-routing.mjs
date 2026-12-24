// Execute depois de "npm run build", com "npm start" em outro terminal.
// Por padrão consulta localhost:3000, sem tocar no ambiente publicado.
import assert from "node:assert/strict";
import http from "node:http";

const port = Number(process.env.BLOG_TEST_PORT || 3000);
const main = "adsantamariars.com.br";
const blog = `blog.${main}`;
const blogOrigin = `https://${blog}`;

// Simula o cabeçalho Host interno do Cloud Run e o domínio original do Firebase.
const forwarded = process.env.BLOG_TEST_FORWARDED === "1";
const chain = process.env.BLOG_TEST_HOST_CHAIN === "1";

function request(host, path, method = "GET") {
  return new Promise((resolve, reject) => {
    const req = http.request(
      { hostname: "127.0.0.1", port, path, method, headers: forwarded
          ? { Host: "backend.example.run.app", "X-Forwarded-Host": chain ? `ignored.example, ${host}` : host }
          : { Host: host } },
      (res) => {
        let body = "";
        res.setEncoding("utf8");
        res.on("data", (chunk) => { body += chunk; });
        res.on("end", () => resolve({ status: res.statusCode, headers: res.headers, body }));
      }
    );
    req.on("error", reject);
    req.setTimeout(20000, () => req.destroy(new Error("Tempo limite excedido")));
    req.end();
  });
}

async function redirect(host, path, to) {
  const res = await request(host, path);
  assert.equal(res.status, 308, path);
  assert.equal(res.headers.location, to, path);
}

const homepage = await request(main, "/");
assert.equal(homepage.status, 200);
assert.ok(!homepage.body.includes("<title>Blog |"));

const blogHome = await request(blog, "/");
assert.equal(blogHome.status, 200);
assert.ok(blogHome.body.includes("Palavra para o dia a dia"));
assert.match(blogHome.body, /rel="canonical" href="https:\/\/blog\.adsantamariars\.com\.br\/?"/);
assert.ok(blogHome.body.includes(`href="https://${main}/institucional"`));

await redirect(main, "/blog", blogOrigin);
await redirect(main, "/blog/artigo?ref=teste", `${blogOrigin}/artigo?ref=teste`);
await redirect(`www.${main}`, "/blog/categoria/devocionais", `${blogOrigin}/categoria/devocionais`);
await redirect(main, "/blog/enviar", `${blogOrigin}/enviar`);

const category = await request(blog, "/categoria/devocionais");
assert.equal(category.status, 200);
assert.ok(category.body.includes(`${blogOrigin}/categoria/devocionais`));

const submit = await request(blog, "/enviar");
assert.equal(submit.status, 200);
assert.ok(submit.body.includes("Escreva para o blog"));

// Se houver um slug conhecido no ambiente local, testa artigo, metadados e compartilhamento.
if (process.env.BLOG_TEST_SLUG) {
  const slug = process.env.BLOG_TEST_SLUG;
  const post = await request(blog, `/${slug}`);
  assert.equal(post.status, 200);
  assert.ok(post.body.includes(`rel="canonical" href="${blogOrigin}/${slug}"`));
}

const blogSitemap = await request(blog, "/sitemap.xml");
assert.equal(blogSitemap.status, 200);
assert.ok(blogSitemap.body.includes(`<loc>${blogOrigin}/</loc>`));
assert.ok(!blogSitemap.body.includes(`<loc>https://${main}`));
const siteSitemap = await request(main, "/sitemap.xml");
assert.equal(siteSitemap.status, 200);
assert.ok(siteSitemap.body.includes(`<loc>https://${main}</loc>`));
assert.ok(!siteSitemap.body.includes(`<loc>${blogOrigin}`));

const robots = await request(blog, "/robots.txt");
assert.equal(robots.status, 200);
assert.ok(robots.body.includes(`Sitemap: ${blogOrigin}/sitemap.xml`));
assert.equal((await request(blog, "/icon.png")).status, 200);
assert.equal((await request(main, "/admin/blog")).status, 200);
assert.equal((await request(blog, "/slug-inexistente-teste")).status, 404);

console.log(`Modo: ${forwarded ? "X-Forwarded-Host" : "Host"}${chain ? " (cadeia)" : ""}`);
console.log("OK: roteamento, redirecionamentos, metadados, sitemap, robots e painel.");

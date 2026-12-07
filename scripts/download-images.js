// Görsel arama sonuçlarından JSON'u ayıkla ve dosyaları indir
const fs = require("fs");
const path = require("path");

const jobs = [
  { file: "/tmp/img-interior.json", dest: "/home/z/my-project/usta-berber/public/img", prefix: "interior" },
  { file: "/tmp/img-haircut.json", dest: "/home/z/my-project/usta-berber/public/img", prefix: "cut" },
  { file: "/tmp/img-barber.json", dest: "/home/z/my-project/usta-berber/public/img", prefix: "barber" },
  { file: "/tmp/img-beard.json", dest: "/home/z/my-project/usta-berber/public/img", prefix: "beard" },
];

async function download(url, dest) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
  const buf = Buffer.from(await res.arrayBuffer());
  fs.writeFileSync(dest, buf);
  return buf.length;
}

(async () => {
  const manifest = {};
  for (const job of jobs) {
    const raw = fs.readFileSync(job.file, "utf8");
    const jsonStart = raw.indexOf("{");
    const data = JSON.parse(raw.slice(jsonStart));
    if (!data.success) { console.log(job.file, "BAŞARISIZ"); continue; }
    fs.mkdirSync(job.dest, { recursive: true });
    const list = [];
    for (let i = 0; i < data.results.length; i++) {
      const r = data.results[i];
      const ext = (r.original_url.match(/\.(png|jpg|jpeg|webp)/i) || [".jpg"])[0];
      const name = `${job.prefix}-${i + 1}${ext}`;
      const dest = path.join(job.dest, name);
      try {
        const size = await download(r.original_url, dest);
        list.push({ name, size, url: r.original_url, w: r.original_width, h: r.original_height });
        console.log(`OK ${name} ${(size / 1024).toFixed(0)}KB ${r.original_width}x${r.original_height}`);
      } catch (e) {
        console.log(`FAIL ${name}: ${e.message}`);
      }
    }
    manifest[job.prefix] = list;
  }
  fs.writeFileSync("/home/z/my-project/usta-berber/scripts/images-manifest.json", JSON.stringify(manifest, null, 2));
  console.log("Manifest yazıldı.");
})();

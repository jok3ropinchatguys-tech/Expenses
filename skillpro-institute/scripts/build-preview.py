"""Rebuild the static GitHub Pages preview in ../skillpro (run from skillpro-institute/).
Usage: python3 scripts/build-preview.py   (needs `npm run build` done with the preview env vars; see README)"""
import os, re, shutil, subprocess, time, urllib.request
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
OUT = os.path.join(ROOT, "..", "skillpro")
BASE = "/Expenses/skillpro"
env = {**os.environ, "NEXT_PUBLIC_STATIC_PREVIEW": "1", "NEXT_PUBLIC_BASE_PATH": BASE,
       "NEXT_PUBLIC_SITE_URL": "https://jok3ropinchatguys-tech.github.io" + BASE}
subprocess.run(["npm", "run", "build"], cwd=ROOT, env=env, check=True, capture_output=True)
srv = subprocess.Popen(["npx", "next", "start", "-p", "3200"], cwd=ROOT, env=env, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
time.sleep(5)
try:
    get = lambda p: urllib.request.urlopen("http://localhost:3200" + p).read()
    shutil.rmtree(OUT, ignore_errors=True)
    courses = sorted(set(re.findall(rb"%s/courses/([a-z0-9-]+)" % BASE.encode(), get(BASE + "/courses"))))
    pages = ["", "courses", "faq", "about", "contact", "course-finder", "batches", "learning-paths", "dashboard", "demo-class", "terms", "privacy-policy", "thank-you",
             "categories/accounting-taxation-payroll", "categories/office-productivity", "categories/combined-diploma-programs"]
    pages += ["courses/" + c.decode() for c in courses]
    for p in pages:
        d = os.path.join(OUT, p); os.makedirs(d, exist_ok=True)
        open(os.path.join(d, "index.html"), "wb").write(get(f"{BASE}/{p}"))
finally:
    srv.terminate()
shutil.copytree(os.path.join(ROOT, ".next", "static"), os.path.join(OUT, "next-assets", "static"))
shutil.copytree(os.path.join(ROOT, "public"), OUT, dirs_exist_ok=True)
open(os.path.join(OUT, ".nojekyll"), "w").close()
# GitHub Pages does not serve "_next/": rename to "next-assets/" everywhere.
pat = re.compile(rb"(?<![_A-Za-z0-9])_next/")
for r, _, fs in os.walk(OUT):
    for f in fs:
        if f.endswith((".html", ".js", ".css", ".map", ".json", ".txt")):
            p = os.path.join(r, f); d = open(p, "rb").read(); n = pat.sub(b"next-assets/", d)
            if n != d: open(p, "wb").write(n)
print(len(pages), "pages written to", os.path.normpath(OUT))
# Sanity check: every asset referenced from the pages must exist (catches a stale server / mixed builds).
missing = set()
for r, _, fs in os.walk(OUT):
    for f in fs:
        if f == "index.html":
            for ref in set(re.findall(rb'next-assets/static/[^"\\ )]+\.(?:js|css|woff2)', open(os.path.join(r, f), "rb").read())):
                if not os.path.exists(os.path.join(OUT, ref.decode())): missing.add(ref.decode())
if missing:
    raise SystemExit("MISSING ASSETS: " + ", ".join(sorted(missing)[:5]))
print("all referenced assets present")

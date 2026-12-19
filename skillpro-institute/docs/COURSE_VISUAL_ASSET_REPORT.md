# Course Visual Asset Report

All thumbnails are 16:9 (1280×720 WebP), `object-fit: cover`, lazy-loaded, with descriptive alt text (`src/lib/course-art.ts`). Combo courses show a collage of their parts' images. No cartoons or illustrations are used (the old SVG art is only a last-resort fallback).

| Course | Primary image | Type | Source | Licence status |
|---|---|---|---|---|
| GST | gst.webp | Real portal screenshot (File Returns, GSTR-3B) | gst.gov.in | Government page; **reuse rights not verified** |
| Income Tax | income-tax.webp (+ portal home in gallery) | Real portal screenshot (ITR forms) | incometax.gov.in | **Not verified** |
| Microsoft Office | microsoft-office.webp (+ Excel, PowerPoint in gallery) | Real product UI | microsoft.com product pages | **Not verified**; check Microsoft terms |
| Advanced Excel | advanced-excel-fastrack.webp | Real product UI | microsoft.com | **Not verified** |
| Python Full Stack | python-full-stack-development.webp (+ VS Code docs) | Photo of Python code / docs screenshot | Unsplash; code.visualstudio.com | Unsplash free; Microsoft page not verified |
| Java Full Stack | java-full-stack-development.webp | Photo of code on laptop | Unsplash | Free to use. **No Java IDE screenshot yet** |
| Tally Prime | tally-prime.webp | Placeholder photo (calculator, papers) | Unsplash | Free. **Not authentic: needs a real Tally Prime screenshot** |
| TDS | tds.webp | Tax forms photo | Unsplash | Free. **Needs TRACES / Form 26Q screenshots** (TRACES was under maintenance) |
| Payroll | payroll.webp | Indian rupee notes photo | Unsplash | Free. **Needs payroll software / PF / ESIC screenshots** (EPFO/ESIC sites unreachable) |
| Spoken English | spoken-english.webp | Classroom photo | Unsplash | Free. **Best replaced by the institute's own class photos** |
| Combos (Tally+GST, +IT, +TDS, Corporate Accounting, Executive Office Automation) | collage of part images | Derived | as above | as above |

## Still missing (please supply)
Screenshots from a licensed Tally Prime copy, TRACES/TDS return screens, payroll/PF/ESIC screens, a Java IDE (Eclipse/IntelliJ) screenshot, and real photos of the institute's classes. Drop them in `public/course-photos/<slug>.webp` (1280×720) and they are used automatically.

VAT remains a draft with no public page.

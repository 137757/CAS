# Reference pack (authentic sources only)

Open `gallery.html` in a browser. It presents official TI images with provenance and a documentation index. The nine first screenshots and physical photo were visually inspected through web retrieval. GIFs are official links but not visually verified. No AI-generated images or invented calculator diagrams are included. Direct downloads into this archive failed; the gallery loads remotely or uses local copies if fetched. Original images and manuals remain TI copyright; do not distribute them as project assets without appropriate permission.

Use these in order:
1. Student SmartView keypad + side screen: primary layout reference for the Methods workspace.
2. Teacher SmartView full handheld + side screen: supplementary desktop controls and historical layout reference.
3. Online CAS large-screen keypad and full handheld: CAS-specific key placement, labels and proportions; not desktop chrome.
4. Desktop Calculator menu screenshot: real top-level menu ordering (check target build); document workspace and toolbox screenshots for surrounding chrome.
5. Official desktop, handheld and CAS manuals for complete functionality, plus physical reference captures from legally accessible hardware/software.

`python3 references/fetch_references.py --images` downloads the original linked images into `references/local/` on a machine with internet. Add `--manuals` for the three official PDF links. Only download for lawful local research. The script checks response signatures and records SHA-256 plus failures; some URLs may redirect or fail, in which case use official landing pages. No dependency beyond Python 3. The gallery can work without the script while online. The source index distinguishes observed images and unverified direct links.

Important: Student Software officially has keypad only, Teacher Software has the full-handheld selector. Study CAS uses a keypad-only left panel and the large document workspace. A live small display requires Handheld view in the original desktop software. Online CAS documents focus behavior separately; confirm desktop behavior before translating it. The PDF manuals have version 6.4 (CAS and desktop) and 6.3 (handheld); version 6.3 online guide is supplementary. This is not an assertion that all software builds match those versions exactly.

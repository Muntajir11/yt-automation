# Apply the Shorts playbook to /make-video

Run this from E:\YOUTUBE AUTOMATION PIPELINE in a Claude Code session you started yourself
(a session started by another session cannot change the .claude folder).

1. Copy skill-updates/shorts-playbook/shorts.md (or shorts.md next to this file) to
   .claude/skills/make-video/references/shorts.md.
2. SKILL.md: in the step table and wherever Shorts are mentioned, add "read references/shorts.md"
   for the idea, script, packaging and QC steps of any Short. Add one line near the top:
   "For Shorts, references/shorts.md overrides the long-form defaults where they differ."
3. references/ideas.md: add the crowding check (Rule 1) as a hard gate before ideas are shown,
   and add "rival Shorts in last 30 days" and "best rival (title, views, age)" to each idea card.
   Add Rule 2 (channel promise) to the idea filters.
4. references/story.md (or the script guidance used for Shorts): require one named hook pattern
   from Rule 3 in the script header, the rotation rule, Rule 4 timing and Rule 5 structure.
5. references/packaging.md: add Rule 4's cover rule (cover is not frame 1) and Rule 6.
6. references/qc.md and agents/film-critic.md: for Shorts, fail if frame 1 is a title card or
   still image, if the spoken hook starts after 0.3 s, if the Short runs past 40 s without a
   written reason, or if there are more than 2 hashtags.
7. agents/idea-critic.md: fail a Short idea if the crowding count is 5 or more, if it is off the
   channel promise, or if it repeats the hook pattern of 3 of the last 4 Shorts.
8. Upload step: always set Made for Kids = No (selfDeclaredMadeForKids false is already in
   src/modules/youtube/uploader.ts; check the dashboard path does the same).
9. Add studio/episode-N/RESULTS.md to the Shorts checklist (Rule 8).
10. Delete the skill-updates/ folder from the working tree once the skill has the changes.
11. Commit locally as Muntajir11 <muntajirwork11@gmail.com> with no Claude co-author lines.
    Don't push unless I say so. Then show me the diff summary.

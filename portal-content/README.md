# Coaching portal content

The portal lives at closeculture.io/portal/. Only clients with the `portal-client` tag in GoHighLevel can sign in, at closeculture.io/login/?p=cp.

## Updating the core course scripts

1. Save your new version of the doc as `scripts.docx`. Keep each lesson under its "Video N:" heading, as it is now.
2. On GitHub, open `portal-content/core-course/`, click Add file, then Upload files, and drop in `scripts.docx` to replace the old one.
3. The site rebuilds by itself. Lesson text updates from the doc. Titles, order and times stay as locked in `course.json`.
4. Check the "Script check" box on closeculture.io/portal/admin/. It lists anything that needs a look, plus what was hidden.

What gets hidden from clients automatically:
- Any paragraph with a [Justin to confirm ...] note.
- Each story spot, from the [JUSTIN STORY ...] line through its "Reply: ..." line.

The build never rewrites your wording. If it spots an em dash, the word "rubric", an emoji, a time that doesn't match the locked list, or a missing video, it lists it on the admin page and leaves the text alone.

## Adding a video

Open `core-course/course.json`, find the lesson, and paste the share link into its `"video"` field. YouTube, Vimeo, Loom and direct .mp4 links all work.

## Running your clients from the admin page

Open closeculture.io/portal/admin/ and click a client's email. On their page you can:
- Set their next call: date, time, meeting link and a short note. It shows on their dashboard.
- Add action items. They tick them off on their side.
- Post to their coaching room: call recaps, Fathom recording links, coaching docs or notes.
- Write reviews on calls they send you.
- Read their check-ins, weekly numbers and course progress.

A client shows up on the admin page after their first sign-in.

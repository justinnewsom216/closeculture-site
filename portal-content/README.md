# Coaching portal content

The portal lives at closeculture.io/portal/. Clients sign in at closeculture.io/login/?p=cp with a one-time email link.

## Who sees what

Access comes from tags on the client's contact in GoHighLevel.

- `portal-client`: can sign in to the portal. Remove it to end someone's access. They're signed out the next time they open the portal.
- `portal-rep`: sees rep courses (the B2C Sales Process Core Course).
- `portal-founder`: sees founder courses.
- No track tag means rep. Both tags means both.

Track changes take effect within about 10 minutes, with no need to sign in again.

Every client's coaching room, check-ins, numbers, call reviews and action items are private to that client and you, whatever their track.

## Adding videos (the only thing left for the core course)

Go to closeculture.io/portal/admin/videos/. Every lesson has a box. Paste the video's share link and press Save. It shows up for clients right away. Clear the box and save to take a video down.

YouTube (unlisted), Vimeo, Loom and direct .mp4 links all play inside the lesson. Nothing gets redeployed, so adding videos uses none of your Netlify credits.

## Posting something for one client

Open closeculture.io/portal/admin/, click the client, and use "Post to their coaching room":
- Video: paste a Loom, Vimeo or YouTube link and it plays right in their room.
- Call recap, Recording, Coaching doc or Note: text plus an optional link.

Rule of thumb: if it's for one client, post it in their room. If more than one client needs it, make it a lesson in a course.

The portal locks the pages. An unlisted video link still plays for anyone who has the link itself. For tighter control, use Vimeo and limit playback to closeculture.io.

## Netlify credits

The free Netlify plan gives 300 credits a month. Each live deploy uses about 15. Uploading a new scripts doc or adding a course is a deploy. Adding videos, posting to rooms and everything clients do are not.

## Updating the core course scripts

1. Save the new doc as `scripts.docx`. Keep each lesson under its "Video N:" heading.
2. On GitHub, open `portal-content/core-course/`, click Add file, then Upload files, and drop in `scripts.docx`.
3. The site rebuilds. Lesson text is replaced with the new doc exactly. Titles, order and times stay as locked in `course.json`.
4. Check "Script check" on the admin page. It lists anything that needs a look and what was hidden.

Hidden from clients automatically: any paragraph with a [Justin to confirm ...] note, and each story spot from its [JUSTIN STORY ...] line through its "Reply: ..." line.

The build never rewrites your wording. It lists em dashes, "rubric", emoji, exclamation points, words from your writing rules, times that don't match, and missing videos, and leaves the text alone.

## Adding a new course (for example, founder courses)

1. Copy the `_new-course-template` folder and rename it, for example `founder-system`.
2. Put the scripts doc in it, written the same way as the core course doc ("Video 1:", "Video 2:" and so on).
3. Fill in `course.json`: title, a short slug for the web address, `tracks` (`founder`, `rep` or both), and the lesson titles and times.
4. Upload the folder on GitHub. The course shows up for clients on that track.

## Running your clients from the admin page

Open closeculture.io/portal/admin/ and click a client. On their page you can:
- Set their next call: date, time, meeting link and a short note.
- Add action items. They tick them off on their side.
- Post videos, recaps, recordings, docs and notes to their coaching room.
- Write reviews on calls they send you.
- See their track, check-ins, weekly numbers and course progress.

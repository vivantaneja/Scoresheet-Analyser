---
name: Inkshot
description: Turn a handwritten basketball scoresheet into an editable box score.
colors:
  ink: "#18382f"
  bg: "#fbfaf5"
  paper: "#fffefa"
  sub: "hsl(163 9% 35%)"
  line: "hsl(163 10% 85%)"
  edge: "hsl(163 10% 73%)"
  well: "#f8f8f2"
  soft: "hsl(163 17% 93%)"
  accent: "#dc542e"
  accent-ink: "hsl(13 74% 37%)"
  primary-hover: "hsl(163 36% 24%)"
  selection: "hsl(13 72% 95%)"
  focus: "#3065bb"
  danger: "#a12b1a"
  team-a: "hsl(163 48% 30%)"
  team-b: "hsl(13 68% 46%)"
  review-warning: "#99400b"
  review-success: "hsl(163 70% 24%)"
typography:
  headline:
    fontFamily: "Bricolage, Atkinson, sans-serif"
    fontSize: "2.55rem"
    fontWeight: 550
    lineHeight: 1.2
    letterSpacing: "-0.034em"
  body:
    fontFamily: "Atkinson, Arial, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.5
  control:
    fontFamily: "Atkinson, Arial, sans-serif"
    fontSize: "1rem"
    fontWeight: 650
    lineHeight: 1.3
    letterSpacing: "-0.015em"
rounded:
  control: "7px"
  panel: "10px"
  warning: "9px"
components:
  button-primary:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.paper}"
    rounded: "{rounded.control}"
    typography: "{typography.control}"
    padding: "10px 17px"
  button-primary-hover:
    backgroundColor: "{colors.primary-hover}"
  button-secondary:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    rounded: "{rounded.control}"
    typography: "{typography.control}"
    padding: "10px 17px"
  review-input:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    rounded: "{rounded.control}"
    padding: "6px 8px"
  score-view:
    backgroundColor: "{colors.soft}"
    rounded: "{rounded.panel}"
    padding: "3px"
  score-warning:
    backgroundColor: "{colors.selection}"
    textColor: "{colors.review-warning}"
    rounded: "{rounded.warning}"
    padding: "10px 12px"
---
# Inkshot

## Overview

Inkshot takes its name from the scorer’s pen and the shot that earned the points.

## Colors

Use the shared roles in `assets/app.css`. Ink and paper swap contrast in dark mode. Keep the primary action on `--primary` with `--on-primary` for its label. Use `--accent-ink` for coloured text and `--accent` for details such as the active tab underline. Label the green and orange series with team names and scores. The blue `--focus` ring follows the chosen theme.

## Typography

The local font names `Bricolage` and `Atkinson` refer to Bricolage Grotesque and Atkinson Hyperlegible. Use the shared page heading at 2rem on screens up to 700px wide. The welcome headline has its own responsive scale in `assets/welcome.css`. Keep tabular numbers in the score tables and slashed zeros in code.

## Layout

Centre the main column within 1100px. Narrow the upload form to 560px. At 930px and below, stack the score banner above the period scores. At 615px and below, give the roster fields their own labels and split each player across two rows. Use the small viewport height for mobile layouts that depend on screen height.

## Components

- **Buttons** keep labels on one line. The shared `.btn` has a 44px minimum height. Wrap the row when space runs out. Use `.primary` for the next action and the paper button for alternatives such as Export CSV.
- **Review fields** keep a visible blue outline on focus. The score view switch uses labelled radio inputs. Show the selected option on paper over the soft green track.
- **Score checks** start a warning with “Check before saving.” Give the team name and the conflicting values. Use the amber warning ink from `assets/review.css` and leave the message visible until the discrepancy is resolved.
- **Sample animation** fades the overlapping scoresheet and scoreboard elements as a group. Keep the completed sheet visible for reduced motion or when three consecutive frame intervals exceed the 24 FPS budget.

## Welcome

Use the quiet layout of Oftly and the centred narrative of Weft. The home page has a wordmark, a link to the current game, a short description and a direct path to upload. The sample starts with the handwritten FIBA Oceania scan and an option to upload a different one.

Use Poolbeg Pilots and Smithfield Swifts on the landing page. The sample upload and review use River City Raptors and Shadow Creek Ballers as written on the scan. Keep the scan unchanged and use the same 61–45 score and period splits throughout.

The photograph of an outdoor court frames a working example. Start with a handwritten extract of the sample scoresheet. Let the visitor reveal the digital score, select quarters, switch to a chart and open the editable game. Both views read from the same tab-scoped sample. Never present a sample as a user’s own game. Keep the main actions above the photograph.

## Logo

The mark pairs the three scoring signs the analyser reads. A free throw is a dot, a two is a slash and a three is circled. Opening the circle at the top turns it into a hoop. The slash meets the hoop to form a check mark for review.

Use the 64-unit drawing in `assets/mark.svg` for both the home link and the favicon. At 16 pixels, a one-pixel gap separates the ball from the slash and hoop. The wordmark uses Bricolage Grotesque at weight 680.

## Visual language

Set the wordmark and headings in Bricolage Grotesque and the controls and body in Atkinson Hyperlegible. Draw handwriting in blue ink with single-stroke SVG paths. Scrolling writes the date, competition, team names and scores, then circles the higher total. Scrolling up retraces the strokes in reverse. At the top, the paper clears for another pass. Keep every value readable without motion. Use Caveat as the fallback for unsupported handwriting. Keep page headings medium weight. Use deep green ink #18382f on warm off-white #fbfaf5. The accent #dc542e comes from the painted key on the court. Use green and orange with names and values to identify the teams. Use a blue focus ring. Use a one-click light and dark switch and remember the choice. Respect reduced motion and retain keyboard access to the sample.

## Upload and review

Keep upload in one narrow column with the two paper formats, image picker, photo guide and confirmation. Show the selected photo and explain replacement of the previous game before uploading. Always mention Groq.

Give the review tables the full width. Pair the scoreboard with editable scores and a read-only cumulative view. Warn in words when the numbers disagree. Use named teams and an amber highlight. Keep the two teams side by side on desktop and stack them on small screens. Show the roster as two labelled rows per player on a phone.

## Privacy

Keep the policy in one readable column. On wide screens provide a linked index alongside it.
